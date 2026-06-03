import React, { useCallback } from 'react';

export const NumberInput = React.memo(({ label, value, onChange, min = 1, max = 4, disabled = false }) => {
  const handleDecrement = useCallback(() => {
    if (value > min && !disabled) {
      onChange(Math.max(min, value - 1));
    }
  }, [value, min, disabled, onChange]);

  const handleIncrement = useCallback(() => {
    if (value < max && !disabled) {
      onChange(Math.min(max, value + 1));
    }
  }, [value, max, disabled, onChange]);

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {label}
      </label>
      <div className="flex items-center justify-between gap-2 h-10 px-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md shadow-sm">
        <button
          onClick={handleDecrement}
          disabled={disabled || value <= min}
          className="w-7 h-7 rounded bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center font-semibold text-sm hover:bg-neutral-200 dark:hover:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          −
        </button>
        <span className="flex-1 text-center font-semibold text-sm">
          {value}
        </span>
        <button
          onClick={handleIncrement}
          disabled={disabled || value >= max}
          className="w-7 h-7 rounded bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center font-semibold text-sm hover:bg-neutral-200 dark:hover:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          +
        </button>
      </div>
    </div>
  );
});
