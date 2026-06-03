import React, { useRef } from 'react';
import { Trash2, Check, RotateCcw } from 'lucide-react';
import ColorPicker from 'react-best-gradient-color-picker';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useBackgroundRemoval } from '../../hooks/image-edit/useBackgroundRemoval';
import { DraggablePanel } from '../ui/DraggablePanel';
import { useTranslation } from 'react-i18next';

export const BackgroundPanel = ({ 
  onClose, 
  canvasRef,
  // Optional props for standalone usage
  backgroundColor,
  onBackgroundColorChange,
  backgroundRemovalState, // { isProcessing, progress, hasTransparentBg, transparentUrl }
  onRemoveBackground,
  onCancelRemoval,
  onConfirm
}) => {
  const { t } = useTranslation('imageEdit');
  const store = useImageEditStore();
  const hookBackgroundRemoval = useBackgroundRemoval();

  // Resolve values (props > hook/store)
  const canvasBackgroundColor = backgroundColor !== undefined ? backgroundColor : store.canvasBackgroundColor;
  const setCanvasBackgroundColor = onBackgroundColorChange || store.setCanvasBackgroundColor;
  const setActiveTool = store.setActiveTool;

  // Background removal state
  const isProcessing = backgroundRemovalState?.isProcessing ?? hookBackgroundRemoval.isProcessing;
  const progress = backgroundRemovalState?.progress ?? hookBackgroundRemoval.progress;
  const hasTransparentBg = backgroundRemovalState?.hasTransparentBg ?? hookBackgroundRemoval.hasTransparentBg;
  
  // Actions
  const processBackgroundRemoval = onRemoveBackground || hookBackgroundRemoval.processBackgroundRemoval;
  const cancelRemoval = onCancelRemoval || hookBackgroundRemoval.cancelRemoval;

  const handleRemoveBackground = async () => {
    // Get the image element from the canvas
    const imageElement = canvasRef?.current?.getImageElement?.();
    if (imageElement) {
      await processBackgroundRemoval(imageElement);
    }
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setActiveTool(null);
    }
  };

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      handleClose();
    }
  };

  return (
    <DraggablePanel title={t('background.title')} icon={Trash2} onClose={handleClose}>
      <div className="flex flex-col gap-3">
        {!hasTransparentBg ? (
          <>
            <p className="text-xs text-neutral-400">
              {t('background.description')}
            </p>
            <button
              onClick={handleRemoveBackground}
              disabled={isProcessing}
              className="w-full px-4 py-3 rounded-lg text-sm font-medium transition-all flex flex-col items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary-900/20"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span className="text-xs">{t('background.removing')} {progress}%</span>
                  <div className="w-full bg-white/20 rounded-full h-1.5 mt-1">
                    <div 
                      className="bg-white h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>{t('background.remove')}</span>
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <div className="bg-neutral-800/50 rounded-lg p-3 border border-neutral-700">
              <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2 block">
                {t('background.backgroundColor')}
              </label>
              
              <div className="flex gap-2 mb-3">
                <button 
                  onClick={() => setCanvasBackgroundColor('transparent')}
                  className={`flex-1 h-8 rounded border transition-all flex items-center justify-center text-xs ${
                    canvasBackgroundColor === 'transparent' 
                      ? 'border-primary-500 bg-primary-500/10 text-primary-400' 
                      : 'border-neutral-600 hover:border-neutral-500 text-neutral-400'
                  }`}
                >
                  {t('background.transparent')}
                </button>
                <button 
                  onClick={() => setCanvasBackgroundColor('#ffffff')}
                  className={`flex-1 h-8 rounded border transition-all flex items-center justify-center text-xs ${
                    canvasBackgroundColor !== 'transparent' 
                      ? 'border-primary-500 bg-primary-500/10 text-primary-400' 
                      : 'border-neutral-600 hover:border-neutral-500 text-neutral-400'
                  }`}
                >
                  {t('background.solidColor')}
                </button>
              </div>

              {canvasBackgroundColor !== 'transparent' && (
                <div className="[&>div]:!bg-transparent [&>div]:!p-0 [&_input]:!px-1.5 [&_input]:!py-0.5 [&_input]:!text-xs [&_input]:!h-6 [&_input]:!min-h-0">
                  <ColorPicker
                    value={canvasBackgroundColor || '#FFFFFF'}
                    onChange={setCanvasBackgroundColor}
                    width={240}
                    height={200}
                    hidePresets={true}
                    hideInputType={false}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2 border-t border-neutral-700">
              <button
                onClick={cancelRemoval}
                className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-neutral-800 hover:bg-neutral-700 text-white transition-all flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={14} />
                {t('background.reset')}
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-primary-600 hover:bg-primary-500 text-white transition-all flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                {t('background.done')}
              </button>
            </div>
          </>
        )}
      </div>
    </DraggablePanel>
  );
};
