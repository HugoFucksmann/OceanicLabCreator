import React, { useEffect } from 'react';
import { useUIStore } from '../../store/useUIStore';

const toastStyles = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  info: 'bg-blue-500',
};

const Toast = ({ id, message, type = 'info', duration = 5000 }) => {
  const removeToast = useUIStore((state) => state.removeToast);

  useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(id);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [id, duration, removeToast]);

  const baseStyle = 'text-white px-6 py-3 rounded-md shadow-lg flex items-center justify-between animate-fade-in-fast';
  const typeStyle = toastStyles[type] || toastStyles.info;

  return (
    <div className={`${baseStyle} ${typeStyle}`}>
      <span>{message}</span>
      <button onClick={() => removeToast(id)} className="ml-4 font-bold text-xl">&times;</button>
    </div>
  );
};

export default Toast;
