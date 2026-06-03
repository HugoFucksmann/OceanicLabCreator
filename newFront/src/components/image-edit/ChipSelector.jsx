import React, { useState, useRef, useEffect } from 'react';
import { RotateCcw, Palette, Move, Layers, Edit } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { Portal } from '../ui/Portal';
import { useTranslation } from 'react-i18next';

const CHIPS = {
  CLEAR: 'clear',
  BACKGROUND: 'background',
  RESIZE: 'resize',
  COMPOSITION: 'composition',
  ADJUST: 'adjust',
};

const CHIP_CONFIGS = (t) => [
  { id: CHIPS.CLEAR, icon: RotateCcw, label: t('tools.clear') },
  { id: CHIPS.BACKGROUND, icon: Palette, label: t('tools.background') },
  { id: CHIPS.RESIZE, icon: Move, label: t('tools.resize') },
  { id: CHIPS.COMPOSITION, icon: Layers, label: t('tools.drawing') },
  { id: CHIPS.ADJUST, icon: Edit, label: t('tools.adjust') },
];

export const ChipSelector = ({ onRecenter, isDisabled }) => {
  const { t } = useTranslation('imageEdit');
  const {
    activeTool,
    setActiveTool,
    activeImage,
    setActiveImage,
    inputImages,
    setInputImages,
    resetState,
    setFrameState,
    setLayers,
    setActiveLayerId
  } = useImageEditStore();

  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState({});
  const containerRef = useRef(null);
  const clearChipRef = useRef(null);
  const prevImageIdRef = useRef(null);

  // Reset active tool when image changes
  useEffect(() => {
    const currentImageId = activeImage?.id;
    const prevImageId = prevImageIdRef.current;
    if (prevImageId && currentImageId && prevImageId !== currentImageId) {
      setActiveTool(null);
      setFrameState({ isVisible: false });
    }
    prevImageIdRef.current = currentImageId;
  }, [activeImage?.id, setActiveTool, setFrameState]);

  // Calculate popover position
  useEffect(() => {
    if (showClearConfirm && clearChipRef.current) {
      const rect = clearChipRef.current.getBoundingClientRect();
      setPopoverStyle({
        position: 'fixed',
        top: `${rect.top - 8}px`,
        left: `${rect.left}px`,
        transform: 'translateY(-100%)',
      });
    }
  }, [showClearConfirm]);

  // Debug: Log when popover should show
  useEffect(() => {
    console.log('[ChipSelector] showClearConfirm changed:', showClearConfirm);
    if (showClearConfirm) {
      console.log('[ChipSelector] Popover should be visible. Style:', popoverStyle);
      console.log('[ChipSelector] clearChipRef.current:', clearChipRef.current);
    }
  }, [showClearConfirm, popoverStyle]);

  const handleChipClick = (chipId) => {
    console.log('[ChipSelector] Chip clicked:', chipId);

    if (chipId === CHIPS.CLEAR) {
      console.log('[ChipSelector] Clear chip clicked, toggling confirm popup. Current state:', showClearConfirm);
      setShowClearConfirm(prev => !prev);
      return;
    }
    setShowClearConfirm(false);

    if (activeTool === chipId) {
      setActiveTool(null);
      setFrameState({ isVisible: false });
      setTimeout(() => onRecenter?.(), 200);
    } else {
      setActiveTool(chipId);
      if (chipId === CHIPS.RESIZE || chipId === CHIPS.BACKGROUND) {
        const frameWidth = 512, frameHeight = 512;
        setFrameState({
          isVisible: true,
          width: frameWidth,
          height: frameHeight,
          x: -frameWidth / 2,
          y: -frameHeight / 2,
        });
      } else {
        setFrameState({ isVisible: false });
      }
      if (chipId === CHIPS.COMPOSITION) {
        setLayers([{ id: 'layer-1', lines: [], isVisible: true }]);
        setActiveLayerId('layer-1');
      }
      setTimeout(() => onRecenter?.(), 200);
    }
  };

  const handleClear = () => {
    console.log('[ChipSelector] Clear button clicked');
    console.log('[ChipSelector] Before clear - activeImage:', activeImage);
    console.log('[ChipSelector] Before clear - inputImages:', inputImages);

    // Call resetState
    resetState();

    // Close confirmation
    setShowClearConfirm(false);

    // Force recenter after a slight delay
    setTimeout(() => {
      console.log('[ChipSelector] After clear - calling recenter');
      onRecenter?.();
    }, 150);
  };

  // Close confirm on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is inside the container or inside the portal popover
      const isInsideContainer = containerRef.current && containerRef.current.contains(event.target);
      const isInsidePortal = event.target.closest('.z-\\[9999\\]'); // Our popover has z-[9999]

      if (!isInsideContainer && !isInsidePortal) {
        setShowClearConfirm(false);
      }
    };

    if (showClearConfirm) {
      // Add listener with a small delay to avoid catching the opening click
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 100);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showClearConfirm]);

  return (
    // CAMBIO: Quité px-3 pt-2. Ahora empieza al borde del contenedor padre.
    <div ref={containerRef} className={`relative transition-opacity ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <div className="flex items-stretch gap-1.5">
        {CHIP_CONFIGS(t).map((chip) => {
          const isActive = activeTool === chip.id;
          const isClear = chip.id === CHIPS.CLEAR;

          return (
            <div key={chip.id} ref={isClear ? clearChipRef : null} className="relative flex-shrink-0">
              <button
                disabled={isDisabled}
                onClick={(e) => {
                  // Stop propagation to prevent handleClickOutside from firing
                  if (isClear) {
                    e.stopPropagation();
                  }
                  handleChipClick(chip.id);
                }}
                // CAMBIO: Altura h-7 (más compacta). Colores adaptables Light/Dark.
                className={`
                  h-7 w-8 sm:w-auto sm:px-2.5 rounded-md text-xs font-medium transition-all duration-200 
                  flex items-center justify-center sm:justify-start sm:gap-1.5 whitespace-nowrap group border
                  ${isActive
                    ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 border-primary-200 dark:border-primary-500/50'
                    : 'bg-transparent text-neutral-500 dark:text-neutral-400 border-transparent hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white'}
                  
                  ${isClear && showClearConfirm
                    ? 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/50'
                    : ''}
                  
                  ${isDisabled ? 'pointer-events-none' : ''}
                `}
                title={chip.label}
              >
                <chip.icon className="w-3.5 h-3.5 group-hover:scale-105 transition-transform duration-200" />
                <span className="hidden sm:inline">{chip.label}</span>
              </button>

              {isClear && showClearConfirm && (
                <Portal>
                  <div
                    style={popoverStyle}
                    className="w-48 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl p-3 z-[9999] animate-in fade-in zoom-in-95 duration-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="text-sm text-neutral-900 dark:text-white mb-3">{t('confirmations.clearAll')}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleClear}
                        className="flex-1 bg-red-500 hover:bg-red-600 text-white text-xs py-1.5 rounded transition-colors"
                      >
                        {t('confirmations.clear')}
                      </button>
                      <button
                        onClick={() => setShowClearConfirm(false)}
                        className="flex-1 bg-neutral-100 dark:bg-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-900 dark:text-white text-xs py-1.5 rounded transition-colors"
                      >
                        {t('confirmations.cancel')}
                      </button>
                    </div>
                  </div>
                </Portal>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};