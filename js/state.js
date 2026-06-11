export const state = {
    // Original pin/photo state
    pins: [],
    nextPinNumber: 1,
    selectedPinId: null,
    isAddMode: false,
    currentCategory: 'deficiency',
    longPressTimer: null,
    currentPhotos: [],
    pdfDoc: null,
    currentPage: 1,
    totalPages: 1,
    pdfFileName: '',
    newPinPosition: null,
    pinScale: 1,
    
    // NEW: Notes (text-only annotations)
    notes: [],
    nextNoteNumber: 1,
    selectedNoteId: null,
    
    // NEW: Shapes (arrow, rectangle, circle)
    shapes: [],
    selectedShapeId: null,
    currentShapeType: null, // 'arrow', 'rectangle', 'circle'
    
    // NEW: Freehand drawings
    drawings: [],
    isDrawing: false,
    currentStroke: [],
    
    // NEW: Text labels
    labels: [],
    nextLabelId: 1,
    selectedLabelId: null,
    
    // NEW: Active tool tracking
    activeTool: null // 'pin', 'note', 'shape', 'draw', 'label'
};