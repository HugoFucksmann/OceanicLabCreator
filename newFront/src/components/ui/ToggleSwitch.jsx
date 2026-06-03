import React, { memo } from 'react';

export const ToggleSwitch = memo(({
  label,
  value,
  onChange,
  options,
  icon,
  renderIcon,
}) => (
  <div className="space-y-2">
    <label className="text-sm font-medium text-neutral-900 dark:text-white flex items-center gap-1.5">
      {icon && <span className="text-neutral-500 dark:text-neutral-400">{icon}</span>}
      {label}
    </label>
    <div className="flex bg-neutral-100 dark:bg-neutral-700 border-2 border-neutral-200 dark:border-neutral-600 rounded-lg p-1 w-full">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`flex-1 px-3 py-1.5 text-sm font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
            value === option.value
              ? 'bg-primary-600 text-white shadow-md'
              : 'text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-600'
          }`}
        >
          {renderIcon && (
            <span
              className={
                value === option.value
                  ? 'text-white'
                  : 'text-neutral-500 dark:text-neutral-400'
              }
            >
              {renderIcon(option.value)}
            </span>
          )}
          {option.label}
        </button>
      ))}
    </div>
  </div>
));
