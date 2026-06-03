import { create } from 'zustand';

export const useUIStore = create((set) => ({
  // Modal states
  isLoginModalOpen: false,
  openLoginModal: () => set({ isLoginModalOpen: true }),
  closeLoginModal: () => set({ isLoginModalOpen: false }),

  isActivityCenterOpen: false,
  toggleActivityCenter: () => set((state) => ({ isActivityCenterOpen: !state.isActivityCenterOpen })),



  // Confirmation Modal states
  isConfirmationModalOpen: false,
  confirmationModalProps: {
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    variant: 'default',
    onConfirm: () => {},
  },
  openConfirmationModal: (props) => set({ isConfirmationModalOpen: true, confirmationModalProps: props }),
  closeConfirmationModal: () => set({ isConfirmationModalOpen: false }),
  showConfirmation: (props) => set({ 
    isConfirmationModalOpen: true, 
    confirmationModalProps: { 
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      variant: 'default',
      ...props 
    } 
  }),

  // Library Selector Modal states
  isLibrarySelectorOpen: false,
  librarySelectorConfig: {
    onSelect: () => {}, // Callback when an item is selected
    filter: null, // e.g., 'image', 'video'
  },
  openLibrarySelector: (config) => set({
    isLibrarySelectorOpen: true,
    // Set default empty callback if not provided
    librarySelectorConfig: { onSelect: () => {}, ...config },
  }),
  closeLibrarySelector: () => set({ isLibrarySelectorOpen: false }),

  // Modals object for easier management
  modals: {
    createProject: false,
  },
  openModal: (modalName) => set((state) => ({
    modals: { ...state.modals, [modalName]: true }
  })),
  closeModal: (modalName) => set((state) => ({
    modals: { ...state.modals, [modalName]: false }
  })),

  // Mobile Tool Output Visibility
  isToolOutputVisibleOnMobile: false,
  toggleToolOutputOnMobile: () => set((state) => ({ isToolOutputVisibleOnMobile: !state.isToolOutputVisibleOnMobile })),

  // Toasts state
  toasts: [],
  addToast: (toast) => {
    const id = Date.now() + Math.random();
    set((state) => ({
      toasts: [...state.toasts, { id, ...toast }],
    }));
    return id;
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));