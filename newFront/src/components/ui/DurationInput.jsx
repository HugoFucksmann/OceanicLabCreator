import React, { useCallback, memo } from 'react';

export const DurationInput = memo(({
  label,
  value,
  onChange,
  durations,
  disabled = false,
}) => {
  const currentIndex = durations.indexOf(value);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      onChange(durations[currentIndex - 1]);
    }
  }, [currentIndex, durations, onChange]);

  const handleNext = useCallback(() => {
    if (currentIndex < durations.length - 1) {
      onChange(durations[currentIndex + 1]);
    }
  }, [currentIndex, durations, onChange]);

  return (
    <div className={`space-y-2 ${disabled ? 'opacity-50' : ''}`}>
      <label className="text-sm font-medium text-neutral-900 dark:text-white">{label}</label>
      <div className="flex items-center justify-between gap-2 h-10 px-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md shadow-sm">
        <button
          onClick={handlePrevious}
          disabled={disabled || currentIndex <= 0}
          className="w-7 h-7 rounded bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center font-semibold text-neutral-900 dark:text-white text-sm hover:bg-neutral-200 dark:hover:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
        >
          −
        </button>
        <span className="flex-1 text-center font-semibold text-sm text-neutral-900 dark:text-white">
          {value}
        </span>
        <button
          onClick={handleNext}
          disabled={disabled || currentIndex >= durations.length - 1}
          className="w-7 h-7 rounded bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center font-semibold text-neutral-900 dark:text-white text-sm hover:bg-neutral-200 dark:hover:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
        >
          +
        </button>
      </div>
    </div>
  );
});
