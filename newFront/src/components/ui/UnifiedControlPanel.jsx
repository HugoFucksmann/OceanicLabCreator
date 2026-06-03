import React from 'react';

export const UnifiedControlPanel = ({
  isGenerating,
  isFocused,
  children,
  loadingMessage = 'Generating...',
  className = '',
}) => {
  return (
    <div className={`relative w-full ${className}`}>
      <div
        className={`relative w-full rounded-xl transition-all duration-300
          /* Fondo: Mismo color del layout (transparente/blur) o sólido según prefieras */
          bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl shadow-lg
          border-2
          ${
            isGenerating
              ? 'border-primary-500'
              : isFocused
                ? 'border-primary-400/80 dark:border-primary-500/50'
                : 'border-neutral-200 dark:border-white/10'
          }
        `}
      >
        {isGenerating && (
          <>
            <div className="absolute -inset-[1px] rounded-xl border border-primary-500/50 blur-[1px] pointer-events-none" />
            <div className="absolute inset-0 bg-neutral-900/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center rounded-xl pointer-events-none">
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-10 h-10">
                  <div className="absolute inset-0 border-2 border-primary-500/30 rounded-full" />
                  <div className="absolute inset-0 border-2 border-transparent border-t-primary-500 border-r-accent-400 rounded-full animate-spin" />
                </div>
                <div className="text-center">
                  <p className="text-white dark:text-neutral-200 text-xs font-medium">
                    {loadingMessage}
                  </p>
                  <div className="mt-2 w-32 bg-neutral-200 dark:bg-neutral-700 rounded-full h-1 overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-primary-500 to-accent-400 animate-progress-bar origin-left" />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {isFocused && !isGenerating && (
          <div className="absolute -inset-[1px] rounded-xl border border-primary-400/30 blur-[2px] pointer-events-none transition-opacity duration-300" />
        )}

        <div className={`relative flex flex-col w-full ${isGenerating ? 'opacity-50 pointer-events-none' : ''}`}>
          {children}
        </div>
      </div>
    </div>
  );
};