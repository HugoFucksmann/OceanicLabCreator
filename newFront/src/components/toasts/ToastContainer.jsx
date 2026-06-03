import React from 'react';
import { useUIStore } from '../../store/useUIStore';
import Toast from './Toast';

const ToastContainer = () => {
  const toasts = useUIStore((state) => state.toasts);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2">
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} />
      ))}
    </div>
  );
};

export default ToastContainer;
