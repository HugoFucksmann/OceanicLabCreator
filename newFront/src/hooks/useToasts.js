import { useUIStore } from '../store/useUIStore';

/**
 * Hook para facilitar el envío de notificaciones (toasts).
 * @returns {{ addToast: (toast: { message: string, type: 'success' | 'error' | 'info', duration?: number }) => void }}
 */
export const useToasts = () => {
  const addToast = useUIStore((state) => state.addToast);
  return { addToast };
};
