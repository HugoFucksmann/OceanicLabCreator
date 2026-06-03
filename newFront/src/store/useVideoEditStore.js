import { create } from 'zustand';

export const useVideoEditStore = create((set, get) => ({
  // Video State
  videoUrl: null,
  videoFile: null,
  sessionHistory: [], // Array of generated/uploaded videos

  // Player State
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,

  // Timeline/Trim State
  trimStart: 0,
  trimEnd: 0,
  cutSegment: null, // { start, end } for cut videos

  // Generation/Edit State
  selectedTool: 'text', // 'text', 'images', 'ingredients'
  referenceImages: [],
  isGenerating: false,

  // Generation Parameters
  generationParams: {
    prompt: '',
    resolution: '1080p', // '720p', '1080p', '4K'
    aspectRatio: '16:9', // '16:9', '9:16', '1:1'
    duration: '8', // '4', '8'
    videoCount: 1, // 1-4
    modelId: null,
  },

  // Result Management
  showResultModal: false,
  newResults: [], // New generated results to choose from

  // Actions - Video
  setVideo: (url, file) => set((state) => {
    // Revoke previous blob URL to prevent memory leak
    if (state.videoUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(state.videoUrl);
    }
    return { videoUrl: url, videoFile: file };
  }),

  setSessionHistory: (history) => set({ sessionHistory: history }),
  addToHistory: (item) => set((state) => ({
    sessionHistory: [item, ...state.sessionHistory]
  })),

  // Actions - Player
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration }),
  setVolume: (volume) => set({ volume }),

  // Actions - Timeline
  setTrimStart: (start) => set({ trimStart: start }),
  setTrimEnd: (end) => set({ trimEnd: end }),
  setTrimRange: (start, end) => set({ trimStart: start, trimEnd: end }),
  setCutSegment: (segment) => set({ cutSegment: segment }),

  // Actions - Tools
  setSelectedTool: (tool) => set({ selectedTool: tool }),

  setReferenceImages: (images) => set({ referenceImages: images }),
  addReferenceImage: (image) => set((state) => ({
    referenceImages: [...state.referenceImages, image]
  })),
  removeReferenceImage: (id) => set((state) => {
    // Find and revoke blob URL before removing
    const image = state.referenceImages.find(img => img.id === id);
    if (image?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(image.url);
    }
    return {
      referenceImages: state.referenceImages.filter(img => img.id !== id)
    };
  }),

  // Actions - Generation
  setGenerationParams: (params) => set((state) => ({
    generationParams: { ...state.generationParams, ...params }
  })),

  setIsGenerating: (isGenerating) => set({ isGenerating }),

  // Actions - Results
  setShowResultModal: (show) => set({ showResultModal: show }),
  setNewResults: (results) => set({ newResults: results }),

  // Reset
  resetState: () => set((state) => {
    // Cleanup all blob URLs before resetting
    if (state.videoUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(state.videoUrl);
    }
    state.referenceImages.forEach(img => {
      if (img.url?.startsWith('blob:')) {
        URL.revokeObjectURL(img.url);
      }
    });

    return {
      videoUrl: null,
      videoFile: null,
      sessionHistory: [], // Clear history on reset
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      trimStart: 0,
      trimEnd: 0,
      cutSegment: null,
      selectedTool: 'text',
      referenceImages: [],
      isGenerating: false,
      generationParams: {
        prompt: '',
        resolution: '1080p',
        aspectRatio: '16:9',
        duration: '8',
        videoCount: 1,
        modelId: null,
      },
      showResultModal: false,
      newResults: [],
    };
  })
}));

