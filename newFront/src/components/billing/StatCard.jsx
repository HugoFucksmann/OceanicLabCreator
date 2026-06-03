import React from 'react';

/**
 * Componente de tarjeta de estadística reutilizable.
 * 
 * @param {Object} props
 * @param {ReactNode} props.icon - Ícono de lucide-react
 * @param {string} props.label - Etiqueta de la estadística
 * @param {string|number} props.value - Valor a mostrar
 * @param {string} [props.className] - Clases adicionales
 */
export const StatCard = ({ icon: Icon, label, value, className = '' }) => {
  return (
    <div className={`text-right ${className}`}>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-1">
        {label}
      </p>
      <div className="flex items-center justify-end gap-2">
        <Icon className="w-5 h-5 text-primary-500" />
        <span className="text-xl font-bold text-neutral-900 dark:text-white">
          {value}
        </span>
      </div>
    </div>
  );
};
