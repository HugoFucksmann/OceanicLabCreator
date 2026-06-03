import { create } from 'zustand';

/**
 * Store to manage the UI state of the library, including selection,
 * filtering, and view mode.
 */
export const useLibraryStore = create((set, get) => ({
  // --- SELECTION STATE ---
  // --- SELECTION STATE ---
  selectedIds: new Set(),
  isSelectionMode: false, // ✅ Explicit state
  setSelectionMode: (isActive) => set({ isSelectionMode: isActive }),
  toggleSelection: (id) => {
    set((state) => {
      const newSelectedIds = new Set(state.selectedIds);
      if (newSelectedIds.has(id)) {
        newSelectedIds.delete(id);
      } else {
        newSelectedIds.add(id);
      }
      // Auto-enable/disable selection mode based on count
      // If items > 0 -> Mode ON
      // If items == 0 -> Mode OFF
      return { 
        selectedIds: newSelectedIds,
        isSelectionMode: newSelectedIds.size > 0
      };
    });
  },
  selectAll: (ids) => {
    set({ selectedIds: new Set(ids), isSelectionMode: true });
  },
  clearSelection: () => {
    set({ selectedIds: new Set(), isSelectionMode: false });
  },

  // --- VIEW STATE ---
  view: 'grid', // 'grid' or 'list'
  setView: (newView) => set({ view: newView }),
  toggleView: () => {
    set((state) => ({
      view: state.view === 'grid' ? 'list' : 'grid',
    }));
  },

  // --- FILTER STATE (merged from useFilterStore) ---
  filterStatus: '', // 'completed', 'processing', etc.
  filterProjectId: '',
  filterMediaType: '', // 'image', 'video'
  setFilterStatus: (status) => set({ filterStatus: status }),
  setFilterProjectId: (projectId) => set({ filterProjectId: projectId }),
  setFilterMediaType: (type) => set({ filterMediaType: type }),
  clearFilters: () => {
    set({
      filterStatus: '',
      filterProjectId: '',
      filterMediaType: '',
    });
  },
}));
