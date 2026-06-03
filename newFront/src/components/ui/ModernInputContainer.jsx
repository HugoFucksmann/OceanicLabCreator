import React from 'react';
import { Send, Sparkles } from 'lucide-react';

export const ModernInputContainer = ({ 
  children, 
  onSend, 
  isGenerating, 
  disabled,
  className = ''
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!disabled && !isGenerating && onSend) {
      onSend();
    }
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className={`relative flex items-center gap-2 bg-background-secondary/80 backdrop-blur-md p-2 rounded-2xl border border-white/10 shadow-xl ${className}`}
    >
      {/* Content Area (Inputs, Textareas, etc.) */}
      <div className="flex-1 flex items-center gap-2 min-w-0">
        {children}
      </div>

      {/* Send Button */}
      <button
        type="submit"
        disabled={disabled || isGenerating}
        className={`
          flex-shrink-0 p-3 rounded-xl flex items-center justify-center transition-all duration-300
          ${!disabled && !isGenerating
            ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transform hover:scale-105'
            : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'}
        `}
      >
        {isGenerating ? (
          <Sparkles className="animate-spin" size={20} />
        ) : (
          <Send size={20} />
        )}
      </button>

      {/* Loading Overlay */}
      {isGenerating && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px] rounded-2xl z-10 flex items-center justify-center cursor-wait">
          {/* Optional: Add a subtle pulse or progress bar here if needed, 
              but the button spinner is usually enough context. 
              This overlay mainly prevents interaction. */}
        </div>
      )}
    </form>
  );
};
