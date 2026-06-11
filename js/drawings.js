import { state } from './state.js';
import { showToast } from './utils.js';

let isDrawing = false;
let currentCanvas = null;
let currentCtx = null;
let currentPage = null;

export function initDrawingsHandlers(drawBtn) {
    drawBtn.addEventListener('click', () => {
        if (state.activeTool === 'draw') {
            // Turn off draw mode
            state.activeTool = null;
            state.isDrawing = false;
            drawBtn.classList.remove('active');
            disableDrawingMode();
        } else {
            // Turn on draw mode
            state.activeTool = 'draw';
            state.isDrawing = true;
            drawBtn.classList.add('active');
            enableDrawingMode();
            showToast('Draw on the PDF with your mouse/touch');
        }
    });
}

function enableDrawingMode() {
    document.querySelectorAll('.pdf-page-wrapper').forEach(wrapper => {
        let canvas = wrapper.querySelector('.drawing-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'drawing-canvas draw-mode';
            canvas.width = wrapper.offsetWidth;
            canvas.height = wrapper.offsetHeight;
            wrapper.appendChild(canvas);
        } else {
            canvas.classList.add('draw-mode');
        }
        
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('touchstart', startDrawing, { passive: false });
    });
}

function disableDrawingMode() {
    document.querySelectorAll('.drawing-canvas').forEach(canvas => {
        canvas.classList.remove('draw-mode');
        canvas.removeEventListener('mousedown', startDrawing);
        canvas.removeEventListener('touchstart', startDrawing);
    });
}

function startDrawing(e) {
    if (state.activeTool !== 'draw') return;
    
    isDrawing = true;
    currentCanvas = e.target;
    currentCtx = currentCanvas.getContext('2d');
    currentPage = parseInt(currentCanvas.closest('.pdf-page-wrapper').dataset.page);
    
    const rect = currentCanvas.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    
    currentCtx.beginPath();
    currentCtx.moveTo(x, y);
    currentCtx.strokeStyle = '#ef4444';
    currentCtx.lineWidth = 3;
    currentCtx.lineCap = 'round';
    currentCtx.lineJoin = 'round';
    
    state.currentStroke = [{ x, y }];
    
    currentCanvas.addEventListener('mousemove', draw);
    currentCanvas.addEventListener('touchmove', draw, { passive: false });
    currentCanvas.addEventListener('mouseup', stopDrawing);
    currentCanvas.addEventListener('touchend', stopDrawing);
    currentCanvas.addEventListener('mouseleave', stopDrawing);
    
    e.preventDefault();
}

function draw(e) {
    if (!isDrawing) return;
    
    const rect = currentCanvas.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    
    currentCtx.lineTo(x, y);
    currentCtx.stroke();
    
    state.currentStroke.push({ x, y });
    e.preventDefault();
}

function stopDrawing() {
    if (!isDrawing) return;
    
    isDrawing = false;
    
    if (state.currentStroke.length > 1) {
        // Save the stroke
        const drawing = {
            id: `draw-${Date.now()}`,
            page: currentPage,
            points: [...state.currentStroke],
            color: '#ef4444',
            strokeWidth: 3
        };
        state.drawings.push(drawing);
    }
    
    state.currentStroke = [];
    
    currentCanvas.removeEventListener('mousemove', draw);
    currentCanvas.removeEventListener('touchmove', draw);
    currentCanvas.removeEventListener('mouseup', stopDrawing);
    currentCanvas.removeEventListener('touchend', stopDrawing);
    currentCanvas.removeEventListener('mouseleave', stopDrawing);
}

export function renderDrawings() {
    // Clear all drawing canvases
    document.querySelectorAll('.drawing-canvas').forEach(canvas => {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
    
    // Redraw all saved drawings
    state.drawings.forEach(drawing => {
        const pageWrapper = document.querySelector(`.pdf-page-wrapper[data-page="${drawing.page}"]`);
        if (!pageWrapper) return;
        
        let canvas = pageWrapper.querySelector('.drawing-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'drawing-canvas';
            canvas.width = pageWrapper.offsetWidth;
            canvas.height = pageWrapper.offsetHeight;
            pageWrapper.appendChild(canvas);
        }
        
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = drawing.color;
        ctx.lineWidth = drawing.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        drawing.points.forEach((point, index) => {
            if (index === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
        });
        ctx.stroke();
    });
}

export function clearDrawings() {
    state.drawings = [];
    renderDrawings();
}

export function clearAllAnnotations() {
    state.drawings = [];
    state.shapes = [];
    state.notes = [];
    state.labels = [];
    state.selectedShapeId = null;
    state.selectedNoteId = null;
    state.selectedLabelId = null;
    renderDrawings();
}