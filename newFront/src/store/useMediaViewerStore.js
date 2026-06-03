import { create } from 'zustand';

export const useMediaViewerStore = create((set) => ({
  isOpen: false,
  items: [],
  currentIndex: 0,

  openViewer: (items, index) => set({
    isOpen: true,
    items: items || [],
    currentIndex: index || 0,
  }),

  closeViewer: () => set({
    isOpen: false,
    items: [],
    currentIndex: 0,
  }),

  nextItem: () => set((state) => ({
    currentIndex: (state.currentIndex + 1) % state.items.length,
  })),

  prevItem: () => set((state) => ({
    currentIndex: (state.currentIndex - 1 + state.items.length) % state.items.length,
  })),
}));
