import { state } from './state.js';
import { renderPins } from './pins.js';
import { updateStats } from './stats.js';
import { showToast } from './utils.js';
import { openPinModal } from './modal.js';

const uploadBox = document.getElementById('uploadBox');
const pdfInput = document.getElementById('pdfInput');
const uploadScreen = document.getElementById('uploadScreen');
const pdfContainer = document.getElementById('pdfContainer');
const pdfName = document.getElementById('pdfName');
const addPinBtn = document.getElementById('addPinBtn');
const addNoteBtn = document.getElementById('addNoteBtn');
const shapesBtn = document.getElementById('shapesBtn');
const drawBtn = document.getElementById('drawBtn');
const labelBtn = document.getElementById('labelBtn');
const changePdfBtn = document.getElementById('changePdfBtn');
const listViewBtn = document.getElementById('listViewBtn');
const statsBar = document.getElementById('statsBar');
const pdfControls = document.getElementById('pdfControls');
const prevPageBtn = document.getElementById('prevPage');
const nextPageBtn = document.getElementById('nextPage');
const pageInfo = document.getElementById('pageInfo');

export function initPdfHandlers() {
    uploadBox.addEventListener('click', () => pdfInput.click());
    
    pdfInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            loadPDF(e.target.files[0]);
        }
    });
    
    uploadBox.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadBox.classList.add('drag-over');
    });
    
    uploadBox.addEventListener('dragleave', () => {
        uploadBox.classList.remove('drag-over');
    });
    
    uploadBox.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadBox.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type === 'application/pdf') {
            loadPDF(files[0]);
        } else {
            showToast('Please drop a PDF file');
        }
    });
    
    changePdfBtn.addEventListener('click', () => {
        if (state.pins.length > 0) {
            if (!confirm('Changing PDF will clear all existing pins. Continue?')) {
                return;
            }
        }
        pdfInput.click();
    });
    
    prevPageBtn.addEventListener('click', () => {
        if (state.currentPage > 1) {
            state.currentPage--;
            scrollToPage(state.currentPage);
            updatePageInfo();
        }
    });
    
    nextPageBtn.addEventListener('click', () => {
        if (state.currentPage < state.totalPages) {
            state.currentPage++;
            scrollToPage(state.currentPage);
            updatePageInfo();
        }
    });
}

async function loadPDF(file) {
    state.pdfFileName = file.name;
    pdfName.textContent = file.name;
    pdfName.style.display = 'block';
    
    const arrayBuffer = await file.arrayBuffer();
    
    try {
        state.pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        state.totalPages = state.pdfDoc.numPages;
        state.currentPage = 1;
        
        uploadScreen.style.display = 'none';
        pdfContainer.classList.add('has-pdf');
        addPinBtn.style.display = 'flex';
        addNoteBtn.style.display = 'flex';
        shapesBtn.style.display = 'flex';
        drawBtn.style.display = 'flex';
        labelBtn.style.display = 'flex';
        changePdfBtn.style.display = 'flex';
        listViewBtn.style.display = 'flex';
        statsBar.classList.add('visible');
        
        if (state.totalPages > 1) {
            pdfControls.classList.add('visible');
        }
        
        // Clear all annotations
        state.pins = [];
        state.nextPinNumber = 1;
        state.notes = [];
        state.nextNoteNumber = 1;
        state.shapes = [];
        state.drawings = [];
        state.labels = [];
        state.nextLabelId = 1;
        updateStats();
        
        await renderAllPages();
        updatePageInfo();
        
        showToast(`Loaded ${state.pdfFileName}`);
    } catch (error) {
        console.error('Error loading PDF:', error);
        showToast('Error loading PDF. Please try another file.');
    }
}

async function renderAllPages() {
    pdfContainer.innerHTML = '';
    
    for (let pageNum = 1; pageNum <= state.totalPages; pageNum++) {
        const page = await state.pdfDoc.getPage(pageNum);
        
        const viewport = page.getViewport({ scale: 1 });
        const maxWidth = Math.min(window.innerWidth - 40, 1200);
        const scale = maxWidth / viewport.width;
        const scaledViewport = page.getViewport({ scale });
        
        const wrapper = document.createElement('div');
        wrapper.className = 'pdf-page-wrapper';
        wrapper.dataset.page = pageNum;
        wrapper.style.width = `${scaledViewport.width}px`;
        wrapper.style.height = `${scaledViewport.height}px`;
        
        const canvas = document.createElement('canvas');
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;
        const ctx = canvas.getContext('2d');
        
        await page.render({
            canvasContext: ctx,
            viewport: scaledViewport
        }).promise;
        
        const pinLayer = document.createElement('div');
        pinLayer.className = 'pin-layer';
        pinLayer.dataset.page = pageNum;
        pinLayer.id = `pinLayer-${pageNum}`;
        
        // Note layer
        const noteLayer = document.createElement('div');
        noteLayer.className = 'note-layer';
        noteLayer.dataset.page = pageNum;
        
        // Shape layer
        const shapeLayer = document.createElement('div');
        shapeLayer.className = 'shape-layer';
        shapeLayer.dataset.page = pageNum;
        
        // Drawing canvas
        const drawingCanvas = document.createElement('canvas');
        drawingCanvas.className = 'drawing-canvas';
        drawingCanvas.width = scaledViewport.width;
        drawingCanvas.height = scaledViewport.height;
        
        // Label layer
        const labelLayer = document.createElement('div');
        labelLayer.className = 'label-layer';
        labelLayer.dataset.page = pageNum;
        
        wrapper.addEventListener('click', (e) => {
            if (!state.isAddMode) return;
            
            const rect = wrapper.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top) / rect.height;
            
            openPinModal(null, x, y, pageNum);
        });
        
        wrapper.appendChild(canvas);
        wrapper.appendChild(pinLayer);
        wrapper.appendChild(noteLayer);
        wrapper.appendChild(shapeLayer);
        wrapper.appendChild(drawingCanvas);
        wrapper.appendChild(labelLayer);
        pdfContainer.appendChild(wrapper);
    }
    
    renderPins();
    
    // Render other annotations
    import('./notes.js').then(({ renderNotes }) => renderNotes());
    import('./shapes.js').then(({ renderShapes }) => renderShapes());
    import('./drawings.js').then(({ renderDrawings }) => renderDrawings());
    import('./labels.js').then(({ renderLabels }) => renderLabels());
}

function updatePageInfo() {
    pageInfo.textContent = `${state.currentPage} / ${state.totalPages}`;
    prevPageBtn.disabled = state.currentPage <= 1;
    nextPageBtn.disabled = state.currentPage >= state.totalPages;
    prevPageBtn.style.opacity = prevPageBtn.disabled ? 0.3 : 1;
    nextPageBtn.style.opacity = nextPageBtn.disabled ? 0.3 : 1;
}

function scrollToPage(pageNum) {
    const page = document.querySelector(`.pdf-page-wrapper[data-page="${pageNum}"]`);
    if (page) {
        page.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}