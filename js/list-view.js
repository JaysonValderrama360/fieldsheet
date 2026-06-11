import { state } from './state.js';
import { openPinModal } from './modal.js';

const listModal = document.getElementById('listModal');
const listContainer = document.getElementById('listContainer');
const closeListModal = document.getElementById('closeListModal');

export function initListHandlers() {
    closeListModal.addEventListener('click', () => {
        listModal.classList.remove('active');
    });
    
    listModal.addEventListener('click', (e) => {
        if (e.target === listModal) listModal.classList.remove('active');
    });
}

export function renderListView() {
    if (state.pins.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <h3>No photo points yet</h3>
                <p>Click the 📍 button and tap on the PDF to add your first photo point.</p>
            </div>
        `;
        return;
    }
    
    const sortedPins = [...state.pins].sort((a, b) => a.number - b.number);
    
    listContainer.innerHTML = sortedPins.map(pin => `
        <div class="list-item" data-id="${pin.id}" style="
            border-left: 4px solid var(--pin-${pin.metadata.category === 'rfi' ? 'resolved' : pin.metadata.category});
            opacity: ${pin.metadata.status === 'resolved' ? 0.6 : 1};
        ">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="
                        width: 24px;
                        height: 24px;
                        border-radius: 50%;
                        background: var(--pin-${pin.metadata.category === 'rfi' ? 'resolved' : pin.metadata.category});
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 11px;
                        font-weight: 700;
                        color: ${pin.metadata.category === 'safety' ? '#000' : '#fff'};
                    ">${pin.number}</span>
                    <span style="font-weight: 500;">${pin.metadata.category.toUpperCase()}</span>
                    <span style="font-size: 12px; color: var(--text-secondary);">Page ${pin.page}</span>
                </div>
                <span class="status-badge status-${pin.metadata.status}">${pin.metadata.status.toUpperCase()}</span>
            </div>
            <p style="color: var(--text-secondary); font-size: 14px; line-height: 1.4; margin-bottom: 8px;">
                ${pin.content.text || 'No notes'}
            </p>
            <div style="display: flex; gap: 8px; align-items: center;">
                ${pin.content.photos.length > 0 ? `
                    <span style="font-size: 12px; color: var(--text-secondary);">📷 ${pin.content.photos.length}</span>
                ` : ''}
                <span style="font-size: 12px; color: var(--text-secondary);">
                    ${new Date(pin.createdAt).toLocaleDateString()}
                </span>
            </div>
        </div>
    `).join('');
    
    listContainer.querySelectorAll('.list-item').forEach(item => {
        item.addEventListener('click', () => {
            const pinId = item.dataset.id;
            listModal.classList.remove('active');
            openPinModal(pinId);
        });
    });
}

export function showListModal() {
    renderListView();
    listModal.classList.add('active');
}