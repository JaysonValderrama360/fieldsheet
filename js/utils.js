const toast = document.getElementById('toast');

export function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

export function initKeyboardShortcuts(pinModal, listModal, photoViewer) {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (photoViewer.classList.contains('active')) {
                photoViewer.classList.remove('active');
            } else if (pinModal.classList.contains('active')) {
                closePinModal();
            } else if (listModal.classList.contains('active')) {
                listModal.classList.remove('active');
            }
        }
    });
}

export function preventDoubleTapZoom() {
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (e) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            e.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
}