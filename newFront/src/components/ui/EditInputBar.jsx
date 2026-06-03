import React, { useState, useRef, useEffect } from 'react';
import { Send, Settings, ChevronDown } from 'lucide-react';
import { UnifiedControlPanel } from './UnifiedControlPanel';
import { useTranslation } from 'react-i18next';

export const EditInputBar = ({
  onSend,
  onOpenSettings,
  isGenerating = false,
  placeholder = 'Describe what you want to change or generate...',
  topLeftSlot,
  topRightSlot,
  leftInputSlot,
  bottomSlot,
  sendIcon: SendIcon = Send,
  collapsibleContent,
  isCollapsed,
  onToggleCollapse,
  loadingMessage = 'Generating...',
  canSend = true,
  showSettings = true,
  rows = 1,
}) => {
  const { t } = useTranslation('common');
  const [prompt, setPrompt] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const textAreaRef = useRef(null);

  const handleSend = () => {
    if (prompt.trim() && canSend) {
      onSend(prompt);
      setPrompt('');
    }
  };

  const adjustHeight = () => {
    const textarea = textAreaRef.current;
    if (!textarea) return;

    // --- CORRECCIÓN MATEMÁTICA ---
    // CSS: text-sm (20px line-height) + py-2 (8px top + 8px bottom) = 36px total
    // Si usas py-1.5 (6px+6px), sería 32px.
    // Usaremos 36px para asegurar que el texto quede perfectamente centrado verticalmente.
    const baseHeight = 36;
    const collapsedLimit = baseHeight * 2; // ~72px (2 líneas)
    const expandedLimit = 200;             // Max expansión

    // Reset para calcular scrollHeight real
    textarea.style.height = 'auto';
    const realContentHeight = textarea.scrollHeight;

    if (isFocused) {
      // EN FOCO: Crece libremente hasta el límite
      const newHeight = Math.min(realContentHeight, expandedLimit);
      // Nunca menos que la base (36px)
      textarea.style.height = `${Math.max(newHeight, baseHeight)}px`;
      textarea.style.overflowY = realContentHeight > expandedLimit ? 'auto' : 'hidden';
    } else {
      // SIN FOCO (Blur)
      if (prompt.length > 0) {
        // Si hay texto, permitimos hasta 2 líneas (acordeón)
        const newHeight = Math.min(realContentHeight, collapsedLimit);
        textarea.style.height = `${Math.max(newHeight, baseHeight)}px`;
      } else {
        // Si está vacío, FORZAMOS la altura base exacta.
        // Al coincidir con el CSS, el texto se verá centrado igual que al hacer hover.
        textarea.style.height = `${baseHeight}px`;
      }
      textarea.style.overflowY = 'hidden';
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [prompt, isFocused, rows]);

  return (
    <UnifiedControlPanel
      isGenerating={isGenerating}
      isFocused={isFocused}
      loadingMessage={loadingMessage}
    >
      {/* Sección Colapsable */}
      {collapsibleContent && (
        <>
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="absolute -top-5 left-1/2 -translate-x-1/2 bg-neutral-100 dark:bg-neutral-800 border border-b-0 border-neutral-200 dark:border-neutral-700 p-0.5 rounded-t w-8 flex justify-center text-neutral-500 hover:text-primary-500 transition-colors z-0"
              disabled={isGenerating}
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : 'rotate-0'}`}
              />
            </button>
          )}

          <div
            className={`transition-[max-height] duration-500 ease-in-out overflow-hidden border-b border-neutral-200/50 dark:border-white/5 ${isCollapsed ? 'max-h-0' : 'max-h-[500px]'
              }`}
          >
            {collapsibleContent}
          </div>
        </>
      )}

      {/* Top Slot */}
      {(topLeftSlot || topRightSlot || (showSettings && onOpenSettings)) && (
        <div className="pt-2 px-2 flex justify-between items-start min-h-[28px]">
          <div className="flex items-center gap-2 flex-1 overflow-x-auto scrollbar-hide">
            {topLeftSlot}
          </div>

          <div className="flex items-center gap-1 ml-2">
            {topRightSlot}
            {showSettings && onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 rounded transition-colors"
                title={t('actions.settings') || 'Settings'}
              >
                <Settings size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-2 w-full">
        <div className="relative w-full flex items-end gap-2">
          {leftInputSlot}

          <textarea
            ref={textAreaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={placeholder}
            disabled={isGenerating}
            rows={rows}
            // CAMBIO CSS: py-2 (8px) para dar aire y centrar verticalmente el texto.
            // Esto suma 16px de padding + 20px de texto = 36px total, coincidiendo con JS.
            className="w-full flex-1 px-1 py-2 bg-transparent text-sm text-text-primary placeholder-neutral-400 dark:placeholder-neutral-500 min-w-0 pr-10 resize-none transition-[height] duration-200 ease-out outline-none border-none focus:ring-0 leading-normal"
          />

          <button
            onClick={handleSend}
            disabled={!prompt.trim() || isGenerating || !canSend}
            // Ajustado bottom-2 para alinearse con el nuevo padding del textarea
            className={`absolute right-0 bottom-1.5 p-1.5 rounded-md transition-all duration-200 
              ${prompt.trim() && !isGenerating && canSend
                ? 'bg-primary-500 text-white shadow-md shadow-primary-500/20 hover:bg-primary-600'
                : 'bg-transparent text-neutral-300 dark:text-neutral-600 cursor-not-allowed'
              }`}
          >
            <SendIcon size={18} />
          </button>
        </div>
      </div>

      {/* Bottom Slot */}
      {bottomSlot && (
        <div className="px-2 pb-2 w-full">
          {bottomSlot}
        </div>
      )}
    </UnifiedControlPanel>
  );
};