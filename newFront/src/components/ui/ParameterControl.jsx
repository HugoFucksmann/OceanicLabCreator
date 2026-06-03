import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export const ParameterControl = React.memo(function ParameterControl({
  icon: Icon,
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  disabled,
  label,
  containerClassName,
  variant = 'default',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  const renderButtonContent = () => {
    return (
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        disabled={disabled}
        className="w-full flex items-center justify-between gap-2 h-10 px-3 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md text-sm font-medium text-black dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="flex items-center gap-2 truncate">
          {selectedOption?.iconComponent ||
            (Icon && (
              <Icon className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            ))}
          <span className="truncate">{selectedOption?.label || value}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-neutral-500 dark:text-neutral-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
    );
  };

  return (
    <div
      className={`relative w-full ${containerClassName || ''}`}
      ref={ref}
    >
      {label && (
        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
          {label}
        </label>
      )}
      {renderButtonContent()}
      {isOpen && (
        <div
          className="absolute top-full mt-2 w-48 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md shadow-xl z-20 py-1"
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((opt) => (
            <button
              key={String(opt.value)}
              role="option"
              aria-selected={value === opt.value}
              onClick={() => {
                if (!opt.disabled) {
                  onChange(opt.value);
                  setIsOpen(false);
                }
              }}
              disabled={opt.disabled}
              className="w-full text-left flex items-center justify-between px-3 py-2 text-sm text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-50"
            >
              <div className="flex items-center gap-2">
                {opt.iconComponent}
                <span>{opt.label}</span>
              </div>
              {value === opt.value && (
                <Check className="w-4 h-4 text-primary-500" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
