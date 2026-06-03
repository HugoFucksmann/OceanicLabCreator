import { create } from 'zustand';

/**
 * Store for the Image Editor state.
 * Replaces the legacy ChatEditContext.
 */
export const useEditorStore = create((set, get) => ({
    // --- State ---
    activeImage: null, // The current image being edited (LocalLibraryItem)
    sessionHistory: [], // History of generated images in this session
    activeTool: null, // Currently active tool (chip): 'resize', 'adjust', 'background', etc.
    isProcessing: false, // Global processing state for the editor

    // Canvas State (managed here or locally in components depending on complexity)
    canvasScale: 1,
    canvasPosition: { x: 0, y: 0 },

    // Input State
    prompt: '',
    inputImages: [], // Additional reference images

    // --- Actions ---

    setActiveImage: (image) => set({ activeImage: image }),

    setSessionHistory: (history) => set({ sessionHistory: history }),

    addToHistory: (item) => set((state) => ({
        sessionHistory: [item, ...state.sessionHistory]
    })),

    setActiveTool: (toolId) => set({ activeTool: toolId }),

    setIsProcessing: (isProcessing) => set({ isProcessing }),

    setPrompt: (prompt) => set({ prompt }),

    addInputImage: (image) => set((state) => ({
        inputImages: [...state.inputImages, image]
    })),

    removeInputImage: (id) => set((state) => ({
        inputImages: state.inputImages.filter(img => img.id !== id)
    })),

    // Reset editor state
    resetEditor: () => set({
        activeImage: null,
        activeTool: null,
        isProcessing: false,
        prompt: '',
        inputImages: []
    }),
}));
