import { create } from 'zustand';

export const useCropperStore = create((set) => ({
  isOpen: false,
  imageToCrop: null,
  onConfirm: null,
  onCancel: null,

  startCropping: (image, onConfirm, onCancel) =>
    set({
      isOpen: true,
      imageToCrop: image,
      onConfirm: onConfirm,
      onCancel: onCancel,
    }),

  closeCropper: () =>
    set({
      isOpen: false,
      imageToCrop: null,
      onConfirm: null,
      onCancel: null,
    }),
}));
