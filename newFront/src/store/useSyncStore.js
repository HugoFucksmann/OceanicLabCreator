import { create } from 'zustand';

/**
 * Store global para gestionar el estado de la sincronización.
 * Permite compartir el estado (isSyncing, metadata) entre componentes
 * sin duplicar la lógica ni los requests.
 */
export const useSyncStore = create((set, get) => ({
  isSyncing: false,
  error: null,

  // Metadata de sincronización
  metadata: {
    newCount: 0,
    totalRemote: 0,
    pendingCount: 0,
    hasMore: false,
    hasInitialCheck: false,
  },

  // Actions
  setIsSyncing: (isSyncing) => set({ isSyncing }),
  setError: (error) => set({ error }),
  setMetadata: (metadata) => set((state) => ({
    metadata: { ...state.metadata, ...metadata }
  })),
}));
