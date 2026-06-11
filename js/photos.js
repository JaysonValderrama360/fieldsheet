import { state } from './state.js';
import { showToast } from './utils.js';

const photoInput = document.getElementById('photoInput');
const photoGrid = document.getElementById('photoGrid');
const addPhotoBtn = document.getElementById('addPhotoBtn');
const photoViewer = document.getElementById('photoViewer');
const viewerImage = document.getElementById('viewerImage');
const closePhotoViewer = document.getElementById('closePhotoViewer');

let draggedIndex = null;

export function initPhotoHandlers() {
    addPhotoBtn.addEventListener('click', () => {
        if (state.currentPhotos.length >= 5) {
            showToast('Maximum 5 photos allowed');
            return;
        }
        photoInput.click();
    });
    
    photoInput.addEventListener('change', handlePhotoSelect);
    
    closePhotoViewer.addEventListener('click', () => {
        photoViewer.classList.remove('active');
    });
    
    photoViewer.addEventListener('click', (e) => {
        if (e.target === photoViewer) {
            photoViewer.classList.remove('active');
        }
    });
}

function handlePhotoSelect(e) {
    const files = Array.from(e.target.files);
    const remainingSlots = 5 - state.currentPhotos.length;
    const filesToProcess = files.slice(0, remainingSlots);
    
    filesToProcess.forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
            compressImage(event.target.result, 1200, 0.8, (compressed) => {
                const photo = {
                    id: `photo-${Date.now()}-${Math.random()}`,
                    url: compressed,
                    thumbnail: compressed,
                    timestamp: new Date().toISOString()
                };
                state.currentPhotos.push(photo);
                renderPhotoGrid();
            });
        };
        reader.readAsDataURL(file);
    });
    
    photoInput.value = '';
}

function compressImage(dataUrl, maxWidth, quality, callback) {
    const img = new Image();
    img.onload = () => {
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        callback(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
}

export function renderPhotoGrid() {
    const existingPhotos = photoGrid.querySelectorAll('.photo-item');
    existingPhotos.forEach(el => el.remove());
    
    state.currentPhotos.forEach((photo, index) => {
        const photoEl = document.createElement('div');
        photoEl.className = 'photo-item';
        photoEl.draggable = true;
        photoEl.dataset.index = index;
        photoEl.innerHTML = `
            <img src="${photo.thumbnail}" alt="Photo ${index + 1}">
            <button class="photo-delete" data-index="${index}">×</button>
        `;
        
        photoEl.querySelector('img').addEventListener('click', () => {
            viewerImage.src = photo.url;
            photoViewer.classList.add('active');
        });
        
        photoEl.querySelector('.photo-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            state.currentPhotos.splice(index, 1);
            renderPhotoGrid();
        });
        
        photoEl.addEventListener('dragstart', handleDragStart);
        photoEl.addEventListener('dragover', handleDragOver);
        photoEl.addEventListener('drop', handleDrop);
        photoEl.addEventListener('dragend', handleDragEnd);
        
        photoGrid.insertBefore(photoEl, addPhotoBtn);
    });
    
    addPhotoBtn.style.display = state.currentPhotos.length >= 5 ? 'none' : 'flex';
}

function handleDragStart(e) {
    draggedIndex = parseInt(e.target.dataset.index);
    e.target.classList.add('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    const target = e.target.closest('.photo-item');
    if (target && target !== e.target) {
        target.classList.add('drag-over');
    }
}

function handleDrop(e) {
    e.preventDefault();
    const target = e.target.closest('.photo-item');
    if (target && draggedIndex !== null) {
        const targetIndex = parseInt(target.dataset.index);
        const [removed] = state.currentPhotos.splice(draggedIndex, 1);
        state.currentPhotos.splice(targetIndex, 0, removed);
        renderPhotoGrid();
    }
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.photo-item').forEach(el => {
        el.classList.remove('drag-over');
    });
}

export function clearCurrentPhotos() {
    state.currentPhotos = [];
}