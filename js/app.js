import { state } from './state.js';
import { initPdfHandlers } from './pdf.js';
import { initPhotoHandlers } from './photos.js';
import { initPinHandlers, setPinClickCallback } from './pins.js';
import { initModalHandlers, openPinModal } from './modal.js';
import { initListHandlers, showListModal } from './list-view.js';
import { initKeyboardShortcuts, preventDoubleTapZoom } from './utils.js';
import { initNotesHandlers, openNoteModal } from './notes.js';
import { initShapesHandlers, placeShape } from './shapes.js';
import { initDrawingsHandlers } from './drawings.js';
import { initLabelsHandlers } from './labels.js';

const pdfName = document.getElementById('pdfName');
const listViewBtn = document.getElementById('listViewBtn');
const pinModal = document.getElementById('pinModal');
const listModal = document.getElementById('listModal');
const photoViewer = document.getElementById('photoViewer');
const addPinBtn = document.getElementById('addPinBtn');
const addNoteBtn = document.getElementById('addNoteBtn');
const shapesBtn = document.getElementById('shapesBtn');
const drawBtn = document.getElementById('drawBtn');
const labelBtn = document.getElementById('labelBtn');

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

function init() {
    initPdfHandlers();
    initPhotoHandlers();
    initPinHandlers();
    initModalHandlers();
    initListHandlers();
    initKeyboardShortcuts(pinModal, listModal, photoViewer);
    preventDoubleTapZoom();
    
    // Set up pin click callback
    setPinClickCallback((pinId) => {
        openPinModal(pinId);
    });
    
    // List view button
    listViewBtn.addEventListener('click', () => {
        showListModal();
    });
    
    // NEW: Notes button handler
    if (addNoteBtn) {
        initNotesHandlers();
        addNoteBtn.addEventListener('click', () => {
            toggleTool('note', addNoteBtn);
        });
    }
    
    // NEW: Shapes button handler
    if (shapesBtn) {
        initShapesHandlers(shapesBtn);
    }
    
    // NEW: Draw button handler
    if (drawBtn) {
        initDrawingsHandlers(drawBtn);
    }
    
    // NEW: Label button handler
    if (labelBtn) {
        initLabelsHandlers(labelBtn);
    }
    
    // Handle PDF click for different tools
    document.addEventListener('click', (e) => {
        const wrapper = e.target.closest('.pdf-page-wrapper');
        if (!wrapper) return;
        
        // Don't process if clicking on existing elements
        if (e.target.closest('.pin') || 
            e.target.closest('.note-marker') || 
            e.target.closest('.shape') || 
            e.target.closest('.pdf-label') ||
            e.target.closest('.drawing-canvas')) {
            return;
        }
        
        const rect = wrapper.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const page = parseInt(wrapper.dataset.page);
        
        if (state.activeTool === 'note') {
            openNoteModal(null, x, y, page);
        } else if (state.activeTool === 'shape' && state.currentShapeType) {
            placeShape(x, y, page, state.currentShapeType);
        }
    });
}

function toggleTool(tool, btn) {
    // Clear other selections
    state.selectedShapeId = null;
    state.selectedNoteId = null;
    state.selectedLabelId = null;
    
    if (state.activeTool === tool) {
        // Turn off
        state.activeTool = null;
        btn.classList.remove('active');
        
        if (tool === 'note') {
            document.querySelectorAll('.note-layer').forEach(layer => {
                layer.classList.remove('note-mode');
            });
        }
    } else {
        // Turn off current tool
        document.querySelectorAll('.btn-icon').forEach(b => {
            if (b !== btn) b.classList.remove('active');
        });
        
        // Reset other tools
        state.activeTool = null;
        state.currentShapeType = null;
        state.isDrawing = false;
        
        // Turn on new tool
        state.activeTool = tool;
        btn.classList.add('active');
        
        if (tool === 'note') {
            import('./utils.js').then(({ showToast }) => {
                showToast('Tap on PDF to add a note');
            });
        }
    }
}

init();