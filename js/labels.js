import { state } from './state.js';
import { showToast } from './utils.js';

let isDraggingLabel = false;
let dragStartLabel = { x: 0, y: 0 };
let elementStartLabel = { x: 0, y: 0 };
let currentLabelElement = null;

export function initLabelsHandlers(labelBtn) {
    labelBtn.addEventListener('click', () => {
        if (state.activeTool === 'label') {
            state.activeTool = null;
            labelBtn.classList.remove('active');
            disableLabelMode();
        } else {
            state.activeTool = 'label';
            labelBtn.classList.add('active');
            enableLabelMode();
            showToast('Tap on PDF to place a text label');
        }
    });
    
    // Global drag events for labels
    document.addEventListener('mousedown', handleLabelDragStart);
    document.addEventListener('touchstart', handleLabelDragStart, { passive: false });
    document.addEventListener('mousemove', handleLabelDragMove);
    document.addEventListener('touchmove', handleLabelDragMove, { passive: false });
    document.addEventListener('mouseup', handleLabelDragEnd);
    document.addEventListener('touchend', handleLabelDragEnd);
    
    // Delete selected label
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' && state.selectedLabelId && state.activeTool !== 'label') {
            state.labels = state.labels.filter(l => l.id !== state.selectedLabelId);
            state.selectedLabelId = null;
            renderLabels();
            showToast('Label deleted');
        }
    });
    
    // Deselect on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.selectedLabelId) {
            state.selectedLabelId = null;
            renderLabels();
        }
    });
}

function enableLabelMode() {
    document.querySelectorAll('.pdf-page-wrapper').forEach(wrapper => {
        let layer = wrapper.querySelector('.label-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'label-layer';
            wrapper.appendChild(layer);
        }
        layer.classList.add('label-mode');
        
        layer.addEventListener('click', (e) => {
            if (state.activeTool !== 'label') return;
            
            const rect = wrapper.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top) / rect.height;
            const page = parseInt(wrapper.dataset.page);
            
            showLabelInput(x, y, page, wrapper);
        });
    });
}

function disableLabelMode() {
    document.querySelectorAll('.label-layer').forEach(layer => {
        layer.classList.remove('label-mode');
    });
}

function showLabelInput(x, y, page, wrapper) {
    // Remove any existing inline input
    const existing = document.querySelector('.label-input-inline');
    if (existing) existing.remove();
    
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'label-input-inline';
    input.placeholder = 'Type label...';
    input.style.left = `${x * 100}%`;
    input.style.top = `${y * 100}%`;
    
    wrapper.appendChild(input);
    input.focus();
    
    const saveLabel = () => {
        const text = input.value.trim();
        if (text) {
            const newLabel = {
                id: `label-${Date.now()}`,
                page: page,
                position: { x, y },
                text: text,
                fontSize: 14,
                color: '#ffffff'
            };
            state.labels.push(newLabel);
            state.selectedLabelId = newLabel.id;
            state.selectedNoteId = null;
            state.selectedShapeId = null;
            renderLabels();
            import('./notes.js').then(({ renderNotes }) => renderNotes());
            import('./shapes.js').then(({ renderShapes }) => renderShapes());
        }
        input.remove();
    };
    
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            saveLabel();
        } else if (e.key === 'Escape') {
            input.remove();
        }
    });
    
    input.addEventListener('blur', saveLabel);
}

function handleLabelDragStart(e) {
    const target = e.target.closest('.pdf-label');
    if (!target) return;
    
    const labelId = target.dataset.id;
    const label = state.labels.find(l => l.id === labelId);
    if (!label) return;
    
    isDraggingLabel = true;
    currentLabelElement = target;
    state.selectedLabelId = labelId;
    state.selectedNoteId = null;
    state.selectedShapeId = null;
    renderLabels();
    import('./notes.js').then(({ renderNotes }) => renderNotes());
    import('./shapes.js').then(({ renderShapes }) => renderShapes());
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    dragStartLabel = { x: clientX, y: clientY };
    elementStartLabel = { x: label.position.x, y: label.position.y };
    
    e.preventDefault();
}

function handleLabelDragMove(e) {
    if (!isDraggingLabel || !currentLabelElement) return;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const labelId = currentLabelElement.dataset.id;
    const label = state.labels.find(l => l.id === labelId);
    if (!label) return;
    
    const pageWrapper = currentLabelElement.closest('.pdf-page-wrapper');
    if (!pageWrapper) return;
    
    const rect = pageWrapper.getBoundingClientRect();
    const deltaX = (clientX - dragStartLabel.x) / rect.width;
    const deltaY = (clientY - dragStartLabel.y) / rect.height;
    
    label.position.x = Math.max(0, Math.min(1, elementStartLabel.x + deltaX));
    label.position.y = Math.max(0, Math.min(1, elementStartLabel.y + deltaY));
    
    renderLabels();
    e.preventDefault();
}

function handleLabelDragEnd() {
    isDraggingLabel = false;
    currentLabelElement = null;
}

export function renderLabels() {
    document.querySelectorAll('.label-layer').forEach(layer => {
        // Keep the layer but remove labels
        Array.from(layer.children).forEach(child => child.remove());
    });
    
    state.labels.forEach(label => {
        const pageWrapper = document.querySelector(`.pdf-page-wrapper[data-page="${label.page}"]`);
        if (!pageWrapper) return;
        
        let layer = pageWrapper.querySelector('.label-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'label-layer';
            pageWrapper.appendChild(layer);
        }
        
        const labelEl = document.createElement('div');
        labelEl.className = 'pdf-label';
        labelEl.dataset.id = label.id;
        labelEl.style.left = `${label.position.x * 100}%`;
        labelEl.style.top = `${label.position.y * 100}%`;
        labelEl.style.fontSize = `${label.fontSize}px`;
        labelEl.textContent = label.text;
        
        if (state.selectedLabelId === label.id) {
            labelEl.classList.add('selected');
        }
        
        layer.appendChild(labelEl);
    });
}

export function clearLabels() {
    state.labels = [];
    state.selectedLabelId = null;
    renderLabels();
}

export function disableLabelMode() {
    state.activeTool = null;
    document.querySelectorAll('.label-layer').forEach(layer => {
        layer.classList.remove('label-mode');
    });
    // Remove any lingering input
    const existing = document.querySelector('.label-input-inline');
    if (existing) existing.remove();
}