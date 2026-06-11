import { state } from './state.js';
import { showToast } from './utils.js';

const shapesDropdown = document.createElement('div');
shapesDropdown.className = 'shapes-dropdown';
shapesDropdown.innerHTML = `
    <div class="shapes-dropdown-item" data-shape="arrow">
        <span>→</span> Arrow
    </div>
    <div class="shapes-dropdown-item" data-shape="rectangle">
        <span>▭</span> Rectangle
    </div>
    <div class="shapes-dropdown-item" data-shape="circle">
        <span>○</span> Circle
    </div>
`;

let isDragging = false;
let isResizing = false;
let dragStart = { x: 0, y: 0 };
let elementStart = { x: 0, y: 0, width: 0, height: 0 };
let currentShapeElement = null;

export function initShapesHandlers(shapesBtn) {
    // Position dropdown relative to button
    shapesBtn.style.position = 'relative';
    shapesBtn.appendChild(shapesDropdown);
    
    shapesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.activeTool === 'shape') {
            shapesDropdown.classList.toggle('active');
        }
    });
    
    // Close dropdown when clicking elsewhere
    document.addEventListener('click', (e) => {
        if (!shapesBtn.contains(e.target)) {
            shapesDropdown.classList.remove('active');
        }
    });
    
    // Shape selection
    shapesDropdown.querySelectorAll('.shapes-dropdown-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            const shapeType = item.dataset.shape;
            state.currentShapeType = shapeType;
            state.activeTool = 'shape';
            
            shapesDropdown.querySelectorAll('.shapes-dropdown-item').forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            shapesDropdown.classList.remove('active');
            
            // Update UI
            document.querySelectorAll('.btn-icon').forEach(b => b.classList.remove('active'));
            shapesBtn.classList.add('active');
            
            document.querySelectorAll('.shape-layer').forEach(layer => {
                layer.classList.add('shape-mode');
            });
            
            showToast(`Tap on PDF to place ${shapeType}`);
        });
    });
    
    // Global mouse/touch events for drag and resize
    document.addEventListener('mousedown', handleDragStart);
    document.addEventListener('touchstart', handleDragStart, { passive: false });
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('touchmove', handleDragMove, { passive: false });
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchend', handleDragEnd);
    
    // Delete selected shape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' && state.selectedShapeId) {
            state.shapes = state.shapes.filter(s => s.id !== state.selectedShapeId);
            state.selectedShapeId = null;
            renderShapes();
            showToast('Shape deleted');
        }
    });
    
    // Deselect on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.selectedShapeId) {
            state.selectedShapeId = null;
            renderShapes();
        }
    });
}

function handleDragStart(e) {
    const target = e.target.closest('.shape');
    if (!target) return;
    
    const shapeId = target.dataset.id;
    const shape = state.shapes.find(s => s.id === shapeId);
    if (!shape) return;
    
    // Check if clicking resize handle
    if (e.target.classList.contains('resize-handle-tl') ||
        e.target.classList.contains('resize-handle-tr') ||
        e.target.classList.contains('resize-handle-bl') ||
        e.target.classList.contains('resize-handle-br')) {
        isResizing = true;
        currentShapeElement = target;
        
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        dragStart = { x: clientX, y: clientY };
        elementStart = { 
            x: shape.position.x, 
            y: shape.position.y,
            width: shape.size?.width || 60,
            height: shape.size?.height || 40
        };
        
        e.preventDefault();
        return;
    }
    
    // Otherwise, start dragging
    isDragging = true;
    currentShapeElement = target;
    state.selectedShapeId = shapeId;
    state.selectedNoteId = null;
    state.selectedLabelId = null;
    renderShapes();
    import('./notes.js').then(({ renderNotes }) => renderNotes());
    import('./labels.js').then(({ renderLabels }) => renderLabels());
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    dragStart = { x: clientX, y: clientY };
    elementStart = { x: shape.position.x, y: shape.position.y };
    
    e.preventDefault();
}

function handleDragMove(e) {
    if (!isDragging && !isResizing) return;
    if (!currentShapeElement) return;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const shapeId = currentShapeElement.dataset.id;
    const shape = state.shapes.find(s => s.id === shapeId);
    if (!shape) return;
    
    const pageWrapper = currentShapeElement.closest('.pdf-page-wrapper');
    if (!pageWrapper) return;
    
    const rect = pageWrapper.getBoundingClientRect();
    const deltaX = (clientX - dragStart.x) / rect.width;
    const deltaY = (clientY - dragStart.y) / rect.height;
    
    if (isDragging) {
        shape.position.x = Math.max(0, Math.min(1, elementStart.x + deltaX));
        shape.position.y = Math.max(0, Math.min(1, elementStart.y + deltaY));
    } else if (isResizing) {
        // Simple resize logic
        const newWidth = Math.max(20, elementStart.width + deltaX * rect.width);
        const newHeight = Math.max(20, elementStart.height + deltaY * rect.height);
        shape.size = { width: newWidth, height: newHeight };
    }
    
    renderShapes();
    e.preventDefault();
}

function handleDragEnd() {
    isDragging = false;
    isResizing = false;
    currentShapeElement = null;
}

export function placeShape(x, y, page, type) {
    const newShape = {
        id: `shape-${Date.now()}`,
        type: type,
        page: page,
        position: { x, y },
        size: type === 'arrow' ? { width: 60, height: 30 } : { width: 60, height: 40 },
        rotation: type === 'arrow' ? 0 : 0,
        color: '#ef4444'
    };
    
    state.shapes.push(newShape);
    state.selectedShapeId = newShape.id;
    state.selectedNoteId = null;
    state.selectedLabelId = null;
    
    renderShapes();
    import('./notes.js').then(({ renderNotes }) => renderNotes());
    import('./labels.js').then(({ renderLabels }) => renderLabels());
}

export function renderShapes() {
    document.querySelectorAll('.shape-layer').forEach(layer => layer.remove());
    
    state.shapes.forEach(shape => {
        const pageWrapper = document.querySelector(`.pdf-page-wrapper[data-page="${shape.page}"]`);
        if (!pageWrapper) return;
        
        let layer = pageWrapper.querySelector('.shape-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'shape-layer';
            if (state.activeTool === 'shape') layer.classList.add('shape-mode');
            pageWrapper.appendChild(layer);
        }
        
        const shapeEl = document.createElement('div');
        shapeEl.className = `shape shape-${shape.type}`;
        shapeEl.dataset.id = shape.id;
        shapeEl.style.left = `${shape.position.x * 100}%`;
        shapeEl.style.top = `${shape.position.y * 100}%`;
        shapeEl.style.width = `${shape.size.width}px`;
        shapeEl.style.height = `${shape.size.height}px`;
        
        if (state.selectedShapeId === shape.id) {
            shapeEl.classList.add('selected');
        }
        
        // Add resize handles
        if (state.selectedShapeId === shape.id) {
            ['tl', 'tr', 'bl', 'br'].forEach(pos => {
                const handle = document.createElement('div');
                handle.className = `resize-handle-${pos}`;
                shapeEl.appendChild(handle);
            });
        }
        
        // SVG content based on shape type
        let svgContent = '';
        if (shape.type === 'arrow') {
            svgContent = `
                <svg viewBox="0 0 60 30" preserveAspectRatio="none">
                    <path d="M0 15 L40 15 L40 5 L60 15 L40 25 L40 15" fill="${shape.color}"/>
                </svg>
            `;
        } else if (shape.type === 'rectangle') {
            svgContent = `
                <svg viewBox="0 0 60 40" preserveAspectRatio="none">
                    <rect x="2" y="2" width="56" height="36" stroke="${shape.color}" stroke-width="3" fill="none"/>
                </svg>
            `;
        } else if (shape.type === 'circle') {
            svgContent = `
                <svg viewBox="0 0 60 40" preserveAspectRatio="none">
                    <ellipse cx="30" cy="20" rx="28" ry="18" stroke="${shape.color}" stroke-width="3" fill="none"/>
                </svg>
            `;
        }
        
        shapeEl.innerHTML = svgContent + shapeEl.innerHTML;
        layer.appendChild(shapeEl);
    });
}

export function clearShapes() {
    state.shapes = [];
    state.selectedShapeId = null;
    renderShapes();
}

export function disableShapeMode() {
    state.activeTool = null;
    state.currentShapeType = null;
    document.querySelectorAll('.shape-layer').forEach(layer => {
        layer.classList.remove('shape-mode');
    });
}