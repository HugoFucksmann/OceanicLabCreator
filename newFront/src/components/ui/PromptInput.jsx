import React, { useCallback, useState, useRef, useEffect } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { Wand2, ChevronDown } from 'lucide-react';
import { ModelSelectorModal } from './ModelSelectorModal';

export const PromptInput = React.memo(function PromptInput({
  value,
  onValueChange,
  placeholder,
  rows = 4,
  disabled = false,
  icons = null,
  models = [],
  activeModelId = '',
  onModelSelect = () => {},
  selectedModelName = 'Select Model',
  isEnhanced = false,
  onEnhancedChange,
  isEnhanceDisabled = false,
}) {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const textareaRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    if (isFocused) {
      const baseHeight = rows * 24;
      textarea.style.height = `${baseHeight}px`;
      const newHeight = Math.min(
        Math.max(textarea.scrollHeight, baseHeight),
        300,
      );
      textarea.style.height = `${newHeight}px`;
    } else {
      textarea.style.height = `${rows * 24}px`;
    }
  }, [isFocused, rows]);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  const handleChange = useCallback(
    (e) => {
      onValueChange(e.target.value);
    },
    [onValueChange],
  );

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  const handleEnhanceClick = useCallback(() => {
    if (onEnhancedChange) {
      onEnhancedChange(!isEnhanced);
    }
  }, [onEnhancedChange, isEnhanced]);

  const handleModelButtonClick = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleModelSelect = useCallback(
    (modelId) => {
      onModelSelect(modelId);
      setIsModalOpen(false);
    },
    [onModelSelect],
  );

  return (
    <>
      <ModelSelectorModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        models={models}
        activeModelId={activeModelId}
        onModelSelect={handleModelSelect}
      />
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md p-3 pb-12 resize-none transition-all duration-200 focus:ring-2 focus:ring-primary-500 focus:outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
          style={{
            height: `${rows * 24}px`,
            overflowY:
              isFocused &&
              textareaRef.current &&
              textareaRef.current.scrollHeight > 300
                ? 'auto'
                : 'hidden',
          }}
        />
        <div className="absolute bottom-3 right-3 flex items-center gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            {icons}

            <button
              type="button"
              onClick={handleModelButtonClick}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm font-semibold bg-transparent text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >
              <span>{selectedModelName}</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            {onEnhancedChange && (
              <div
                title={t('prompt.instantEnhanceTooltip')}
              >
                <button
                  type="button"
                  onClick={handleEnhanceClick}
                  disabled={disabled || isEnhanceDisabled}
                  className={`p-1.5 rounded-md transition-colors ${
                    isEnhanced
                      ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/50 dark:text-primary-400'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  aria-label="Enhance prompt"
                >
                  <Wand2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
});
