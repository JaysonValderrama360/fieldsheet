import { state } from './state.js';

const categoryBtns = document.querySelectorAll('.category-btn');
const quickPreview = document.getElementById('quickPreview');
const previewImage = document.getElementById('previewImage');
const previewText = document.getElementById('previewText');
const addPinBtn = document.getElementById('addPinBtn');

export function initPinHandlers(onPinClick) {
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.currentCategory = btn.dataset.category;
        });
    });
    
    addPinBtn.addEventListener('click', () => {
        state.isAddMode = !state.isAddMode;
        addPinBtn.classList.toggle('active', state.isAddMode);
        
        document.querySelectorAll('.pin-layer').forEach(layer => {
            layer.classList.toggle('add-mode', state.isAddMode);
        });
        
        if (state.isAddMode) {
            import('./utils.js').then(({ showToast }) => {
                showToast('Tap anywhere on the PDF to add a pin');
            });
        }
    });
}

let pinClickCallback = null;

export function setPinClickCallback(callback) {
    pinClickCallback = callback;
}

export function renderPins() {
    document.querySelectorAll('.pin-layer').forEach(layer => {
        layer.innerHTML = '';
    });
    
    state.pins.forEach(pin => {
        const pinLayer = document.getElementById(`pinLayer-${pin.page}`);
        if (!pinLayer) return;
        
        const pinEl = document.createElement('div');
        pinEl.className = `pin category-${pin.metadata.category} status-${pin.metadata.status}`;
        pinEl.style.left = `${pin.position.x * 100}%`;
        pinEl.style.top = `${pin.position.y * 100}%`;
        pinEl.dataset.id = pin.id;
        
        pinEl.innerHTML = `<div class="pin-inner">${pin.number}</div>`;
        
        pinEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (pinClickCallback) {
                pinClickCallback(pin.id);
            }
        });
        
        pinEl.addEventListener('mousedown', (e) => startLongPress(e, pin));
        pinEl.addEventListener('touchstart', (e) => startLongPress(e, pin), { passive: true });
        pinEl.addEventListener('mouseup', cancelLongPress);
        pinEl.addEventListener('mouseleave', cancelLongPress);
        pinEl.addEventListener('touchend', cancelLongPress);
        
        pinLayer.appendChild(pinEl);
    });
}

function startLongPress(e, pin) {
    state.longPressTimer = setTimeout(() => {
        showQuickPreview(e, pin);
    }, 800);
}

function cancelLongPress() {
    if (state.longPressTimer) {
        clearTimeout(state.longPressTimer);
        state.longPressTimer = null;
    }
    setTimeout(() => {
        quickPreview.classList.remove('active');
    }, 200);
}

function showQuickPreview(e, pin) {
    const pinLayer = document.getElementById(`pinLayer-${pin.page}`);
    if (!pinLayer) return;
    
    const rect = pinLayer.getBoundingClientRect();
    const x = pin.position.x * rect.width;
    const y = pin.position.y * rect.height;
    
    if (pin.content.photos.length > 0) {
        previewImage.src = pin.content.photos[0].thumbnail;
        previewImage.style.display = 'block';
    } else {
        previewImage.style.display = 'none';
    }
    
    const text = pin.content.text || 'No notes';
    previewText.textContent = text.length > 100 ? text.substring(0, 100) + '...' : text;
    
    let left = x + 50;
    let top = y - 50;
    
    if (left + 280 > rect.width) left = x - 300;
    if (top + 200 > rect.height) top = y - 200;
    if (top < 0) top = 10;
    
    quickPreview.style.left = `${left}px`;
    quickPreview.style.top = `${top}px`;
    quickPreview.classList.add('active');
}

export function disableAddMode() {
    state.isAddMode = false;
    addPinBtn.classList.remove('active');
    document.querySelectorAll('.pin-layer').forEach(layer => {
        layer.classList.remove('add-mode');
    });
}