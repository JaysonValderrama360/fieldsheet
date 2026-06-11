import { state } from './state.js';
import { showToast } from './utils.js';

const notesModal = document.createElement('div');
notesModal.id = 'notesModal';
notesModal.className = 'modal-overlay';
notesModal.innerHTML = `
    <div class="modal">
        <div class="modal-header">
            <div style="display: flex; align-items: center; gap: 12px;">
                <h2 id="notesModalTitle">Add Note</h2>
            </div>
            <button class="btn-icon" id="closeNotesModal">✕</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>Category</label>
                <div class="category-select">
                    <button class="category-btn selected" data-category="deficiency">🔴 Deficiency</button>
                    <button class="category-btn" data-category="safety">🟡 Safety</button>
                    <button class="category-btn" data-category="general">🔵 General</button>
                    <button class="category-btn" data-category="rfi">🟢 RFI</button>
                </div>
            </div>
            <div class="form-group">
                <label>Notes</label>
                <textarea id="noteTextField" placeholder="Add your notes here..."></textarea>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancelNoteBtn">Cancel</button>
            <button class="btn btn-danger" id="deleteNoteBtn" style="display: none;">Delete</button>
            <button class="btn btn-primary" id="saveNoteBtn">Save</button>
        </div>
    </div>
`;
document.body.appendChild(notesModal);

const noteModalTitle = document.getElementById('notesModalTitle');
const noteTextField = document.getElementById('noteTextField');
const closeNotesModal = document.getElementById('closeNotesModal');
const cancelNoteBtn = document.getElementById('cancelNoteBtn');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const deleteNoteBtn = document.getElementById('deleteNoteBtn');
const noteCategoryBtns = notesModal.querySelectorAll('.category-btn');

let notePosition = null;

export function initNotesHandlers() {
    closeNotesModal.addEventListener('click', closeNoteModal);
    cancelNoteBtn.addEventListener('click', closeNoteModal);
    
    notesModal.addEventListener('click', (e) => {
        if (e.target === notesModal) closeNoteModal();
    });
    
    noteCategoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            noteCategoryBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    saveNoteBtn.addEventListener('click', () => {
        const selectedCategory = notesModal.querySelector('.category-btn.selected').dataset.category;
        
        if (state.selectedNoteId) {
            const note = state.notes.find(n => n.id === state.selectedNoteId);
            if (note) {
                note.content.text = noteTextField.value;
                note.metadata.category = selectedCategory;
                note.updatedAt = new Date().toISOString();
            }
        } else {
            const newNote = {
                id: `note-${Date.now()}`,
                projectId: 'project-1',
                sheetId: state.pdfFileName,
                page: notePosition.page,
                position: { x: notePosition.x, y: notePosition.y },
                content: { text: noteTextField.value },
                metadata: {
                    category: selectedCategory,
                    status: 'open'
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                number: state.nextNoteNumber++
            };
            state.notes.push(newNote);
        }
        
        renderNotes();
        closeNoteModal();
    });
    
    deleteNoteBtn.addEventListener('click', () => {
        if (state.selectedNoteId && confirm('Delete this note?')) {
            state.notes = state.notes.filter(n => n.id !== state.selectedNoteId);
            renderNotes();
            closeNoteModal();
            showToast('Note deleted');
        }
    });
    
    // Keyboard delete
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' && state.selectedNoteId && !notesModal.classList.contains('active')) {
            if (confirm('Delete selected note?')) {
                state.notes = state.notes.filter(n => n.id !== state.selectedNoteId);
                state.selectedNoteId = null;
                renderNotes();
                showToast('Note deleted');
            }
        }
    });
}

export function openNoteModal(noteId = null, x = null, y = null, page = null) {
    state.selectedNoteId = noteId;
    
    if (noteId) {
        const note = state.notes.find(n => n.id === noteId);
        if (!note) return;
        
        noteModalTitle.textContent = `Note #${note.number}`;
        noteTextField.value = note.content.text;
        
        noteCategoryBtns.forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.category === note.metadata.category);
        });
        
        deleteNoteBtn.style.display = 'block';
    } else {
        noteModalTitle.textContent = 'Add Note';
        noteTextField.value = '';
        noteCategoryBtns.forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.category === 'deficiency');
        });
        deleteNoteBtn.style.display = 'none';
        notePosition = { x, y, page };
    }
    
    notesModal.classList.add('active');
}

function closeNoteModal() {
    notesModal.classList.remove('active');
    state.selectedNoteId = null;
    notePosition = null;
}

export function renderNotes() {
    document.querySelectorAll('.note-layer').forEach(layer => {
        layer.innerHTML = '';
    });
    
    state.notes.forEach(note => {
        const noteLayer = document.getElementById(`pinLayer-${note.page}`);
        if (!noteLayer) return;
        
        // Create note layer if doesn't exist
        let layer = noteLayer.parentElement.querySelector('.note-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'note-layer';
            noteLayer.parentElement.appendChild(layer);
        }
        
        const noteEl = document.createElement('div');
        noteEl.className = `note-marker category-${note.metadata.category}`;
        noteEl.style.left = `${note.position.x * 100}%`;
        noteEl.style.top = `${note.position.y * 100}%`;
        noteEl.dataset.id = note.id;
        noteEl.textContent = note.number;
        
        if (state.selectedNoteId === note.id) {
            noteEl.classList.add('selected');
        }
        
        noteEl.addEventListener('click', (e) => {
            e.stopPropagation();
            state.selectedNoteId = note.id;
            state.selectedShapeId = null;
            state.selectedLabelId = null;
            renderNotes();
            import('./shapes.js').then(({ renderShapes }) => renderShapes());
            import('./labels.js').then(({ renderLabels }) => renderLabels());
            openNoteModal(note.id);
        });
        
        layer.appendChild(noteEl);
    });
}

export function clearNotes() {
    state.notes = [];
    state.nextNoteNumber = 1;
    renderNotes();
}