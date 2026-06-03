import { create } from 'zustand';

export const useImageEditStore = create((set, get) => ({
  // State
  sessionHistory: [],
  activeImage: null, // The currently selected image for editing
  activeTool: null, // 'resize', 'background', 'composition', 'adjust'
  inputImages: [], // Additional images for generation (e.g. for composition)
  isGenerating: false,
  generationParams: {
    prompt: '',
    negativePrompt: '',
    aspectRatio: '1:1',
    numberOfImages: 1,
    textRendering: 'standard',
  },

  // Advanced Tool States
  // Composition (Drawing)
  layers: [], // Array of { id, lines: [{ points, stroke, strokeWidth }] }
  activeLayerId: null,
  brushSize: 5,
  brushColor: '#000000',

  // Undo/Redo stacks
  layerHistory: [], // Stack of previous layer states
  layerFuture: [], // Stack for redo

  // Resize/Background (Frame)
  frameState: {
    isVisible: false,
    width: 512,
    height: 512,
    x: 0,
    y: 0,
  },
  imageTransform: {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
  },
  adjustments: {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    hue: 0,
    blur: 0,
    exposure: 0,
    temperature: 0,
    sharpness: 0,
  },

  // Background Removal
  backgroundState: {
    isProcessing: false,
    transparentUrl: null,
    originalUrl: null, // To revert if needed
    error: null,
  },

  canvasBackgroundColor: 'transparent',

  // Actions
  setSessionHistory: (history) => set({ sessionHistory: history }),
  addToHistory: (item) => set((state) => ({
    sessionHistory: [item, ...state.sessionHistory].slice(0, 20) // Limitar a 20 items
  })),

  setActiveImage: (image) => set({ activeImage: image }),

  setActiveTool: (toolId) => set({ activeTool: toolId }),

  setInputImages: (images) => set({ inputImages: images }),
  addInputImage: (image) => set((state) => ({ inputImages: [...state.inputImages, image] })),
  removeInputImage: (id) => set((state) => ({
    inputImages: state.inputImages.filter(img => img.id !== id)
  })),

  setGenerationParams: (params) => set((state) => ({
    generationParams: { ...state.generationParams, ...params }
  })),

  setIsGenerating: (isGenerating) => set({ isGenerating }),

  // Tool Actions
  setLayers: (layers) => set((state) => {
    // Save current state to history before updating
    if (state.layers.length > 0) {
      return {
        layers,
        layerHistory: [...state.layerHistory, state.layers].slice(-20), // Keep last 20 states
        layerFuture: [], // Clear future when new action is made
      };
    }
    return { layers };
  }),
  addLayer: (layer) => set((state) => ({
    layers: [...state.layers, layer],
    layerHistory: [...state.layerHistory, state.layers].slice(-20),
    layerFuture: [],
  })),
  updateLayer: (id, updates) => set((state) => ({
    layers: state.layers.map(l => l.id === id ? { ...l, ...updates } : l),
    layerHistory: [...state.layerHistory, state.layers].slice(-20),
    layerFuture: [],
  })),
  updateLayerNoHistory: (id, updates) => set((state) => ({
    layers: state.layers.map(l => l.id === id ? { ...l, ...updates } : l),
  })),
  setActiveLayerId: (id) => set({ activeLayerId: id }),
  setBrushSize: (size) => set({ brushSize: size }),
  setBrushColor: (color) => set({ brushColor: color }),

  // Undo/Redo
  undo: () => set((state) => {
    if (state.layerHistory.length === 0) return state;
    const previous = state.layerHistory[state.layerHistory.length - 1];
    const newHistory = state.layerHistory.slice(0, -1);
    return {
      layers: previous,
      layerHistory: newHistory,
      layerFuture: [state.layers, ...state.layerFuture].slice(0, 20),
    };
  }),
  redo: () => set((state) => {
    if (state.layerFuture.length === 0) return state;
    const next = state.layerFuture[0];
    const newFuture = state.layerFuture.slice(1);
    return {
      layers: next,
      layerHistory: [...state.layerHistory, state.layers].slice(-20),
      layerFuture: newFuture,
    };
  }),

  setFrameState: (state) => set((prev) => ({ frameState: { ...prev.frameState, ...state } })),
  setImageTransform: (transform) => set((prev) => ({ imageTransform: { ...prev.imageTransform, ...transform } })),
  setCanvasBackgroundColor: (color) => set({ canvasBackgroundColor: color }),

  setAdjustment: (key, value) => set((state) => ({
    adjustments: { ...state.adjustments, [key]: value }
  })),
  resetAdjustments: () => set({
    adjustments: { brightness: 0, contrast: 0, saturation: 0, hue: 0, blur: 0, exposure: 0, temperature: 0, sharpness: 0 }
  }),

  setBackgroundState: (newState) => set((state) => ({
    backgroundState: { ...state.backgroundState, ...newState }
  })),

  resetState: () => set({
    activeImage: null,
    activeTool: null,
    inputImages: [],
    isGenerating: false,
    generationParams: {
      prompt: '',
      negativePrompt: '',
      aspectRatio: '1:1',
      numberOfImages: 1,
      textRendering: 'standard',
    },
    layers: [],
    activeLayerId: null,
    layerHistory: [],
    layerFuture: [],
    frameState: { isVisible: false, width: 512, height: 512, x: 0, y: 0 },
    imageTransform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    adjustments: { brightness: 0, contrast: 0, saturation: 0, hue: 0, blur: 0, exposure: 0, temperature: 0, sharpness: 0 },
    backgroundState: { isProcessing: false, transparentUrl: null, originalUrl: null, error: null },
    canvasBackgroundColor: 'transparent', // Reset canvas background
  })
}));
