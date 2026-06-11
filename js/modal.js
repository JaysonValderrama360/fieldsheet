import { state } from './state.js';
import { showToast } from './utils.js';
import { renderPins, disableAddMode } from './pins.js';
import { renderPhotoGrid, clearCurrentPhotos } from './photos.js';
import { updateStats } from './stats.js';

const pinModal = document.getElementById('pinModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const resolveBtn = document.getElementById('resolveBtn');
const modalTitle = document.getElementById('modalTitle');
const statusBadge = document.getElementById('statusBadge');
const notesField = document.getElementById('notesField');
const categoryBtns = document.querySelectorAll('.category-btn');

export function initModalHandlers(openPinModalCallback) {
    closeModal.addEventListener('click', closePinModal);
    cancelBtn.addEventListener('click', closePinModal);
    
    pinModal.addEventListener('click', (e) => {
        if (e.target === pinModal) closePinModal();
    });
    
    saveBtn.addEventListener('click', () => {
        if (state.selectedPinId) {
            const pin = state.pins.find(p => p.id === state.selectedPinId);
            if (pin) {
                pin.content.text = notesField.value;
                pin.metadata.category = state.currentCategory;
                pin.content.photos = [...state.currentPhotos];
                pin.updatedAt = new Date().toISOString();
            }
        } else {
            const newPin = {
                id: `pin-${Date.now()}`,
                projectId: 'project-1',
                sheetId: state.pdfFileName,
                page: state.newPinPosition.page,
                position: { 
                    x: state.newPinPosition.x, 
                    y: state.newPinPosition.y 
                },
                content: {
                    text: notesField.value,
                    photos: [...state.currentPhotos]
                },
                metadata: {
                    category: state.currentCategory,
                    status: 'open',
                    priority: 'normal'
                },
                createdBy: {
                    userId: 'user-1',
                    name: 'User'
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                number: state.nextPinNumber++
            };
            state.pins.push(newPin);
        }
        
        renderPins();
        updateStats();
        closePinModal();
    });
    
    deleteBtn.addEventListener('click', () => {
        if (state.selectedPinId && confirm('Delete this photo point?')) {
            state.pins = state.pins.filter(p => p.id !== state.selectedPinId);
            renderPins();
            updateStats();
            closePinModal();
            showToast('Photo point deleted');
        }
    });
    
    resolveBtn.addEventListener('click', () => {
        if (state.selectedPinId) {
            const pin = state.pins.find(p => p.id === state.selectedPinId);
            if (pin) {
                pin.metadata.status = 'resolved';
                pin.resolvedAt = new Date().toISOString();
                pin.updatedAt = new Date().toISOString();
                renderPins();
                updateStats();
                closePinModal();
                showToast('Marked as resolved');
            }
        }
    });
}

export function openPinModal(pinId = null, x = null, y = null, page = null) {
    state.selectedPinId = pinId;
    
    if (pinId) {
        const pin = state.pins.find(p => p.id === pinId);
        if (!pin) return;
        
        modalTitle.textContent = `Photo Point #${pin.number}`;
        statusBadge.textContent = pin.metadata.status.toUpperCase();
        statusBadge.className = `status-badge status-${pin.metadata.status}`;
        notesField.value = pin.content.text;
        state.currentCategory = pin.metadata.category;
        state.currentPhotos = [...pin.content.photos];
        
        categoryBtns.forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.category === pin.metadata.category);
        });
        
        deleteBtn.style.display = 'block';
        resolveBtn.style.display = pin.metadata.status === 'open' ? 'block' : 'none';
    } else {
        modalTitle.textContent = 'Add Photo Point';
        statusBadge.textContent = 'NEW';
        statusBadge.className = 'status-badge status-open';
        notesField.value = '';
        state.currentPhotos = [];
        state.currentCategory = 'deficiency';
        
        categoryBtns.forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.category === 'deficiency');
        });
        
        deleteBtn.style.display = 'none';
        resolveBtn.style.display = 'none';
        state.newPinPosition = { x, y, page };
    }
    
    renderPhotoGrid();
    pinModal.classList.add('active');
    
    if (state.isAddMode) {
        disableAddMode();
    }
}

function closePinModal() {
    pinModal.classList.remove('active');
    state.selectedPinId = null;
    state.newPinPosition = null;
    state.currentPhotos = [];
}