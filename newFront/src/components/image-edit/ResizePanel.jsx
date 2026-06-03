import React from 'react';
import { Move, Square, RectangleHorizontal, RectangleVertical } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { DraggablePanel } from '../ui/DraggablePanel';
import { useTranslation } from 'react-i18next';

const ASPECT_RATIOS = [
  { id: '1:1', label: '1:1', icon: Square, width: 512, height: 512 },
  { id: '16:9', label: '16:9', icon: RectangleHorizontal, width: 768, height: 432 },
  { id: '9:16', label: '9:16', icon: RectangleVertical, width: 432, height: 768 },
  { id: '4:3', label: '4:3', icon: RectangleHorizontal, width: 640, height: 480 },
  { id: '3:4', label: '3:4', icon: RectangleVertical, width: 480, height: 640 },
];

export const ResizePanel = ({ 
  onClose,
  frameState: propFrameState,
  onFrameStateChange
}) => {
  const { t } = useTranslation('imageEdit');
  const store = useImageEditStore();
  
  const frameState = propFrameState || store.frameState;
  const setFrameState = onFrameStateChange || store.setFrameState;
  const setActiveTool = store.setActiveTool;

  const handleAspectRatioChange = (ratio) => {
    setFrameState({
      width: ratio.width,
      height: ratio.height,
      x: -ratio.width / 2,
      y: -ratio.height / 2,
      aspectRatio: ratio.id,
    });
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setActiveTool(null);
    }
  };

  return (
    <DraggablePanel title={t('resize.title')} icon={Move} onClose={handleClose}>
      <div className="space-y-3">
        <div>
          <label className="text-xs text-neutral-400 mb-2 block">{t('resize.aspectRatio')}</label>
          <div className="grid grid-cols-2 gap-2">
            {ASPECT_RATIOS.map((ratio) => {
              const Icon = ratio.icon;
              const isActive = frameState.aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  onClick={() => handleAspectRatioChange(ratio)}
                  className={`
                    flex items-center gap-2 p-2 rounded-lg border transition-all
                    ${isActive 
                      ? 'bg-primary-500/20 border-primary-500 text-primary-400' 
                      : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:border-neutral-600'}
                  `}
                >
                  <Icon size={16} />
                  <span className="text-sm font-medium">{ratio.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs text-neutral-400 mb-2 block">
            {t('resize.dimensions', { width: frameState.width, height: frameState.height })}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-neutral-500 mb-1 block">{t('resize.width')}</label>
              <input
                type="number"
                value={frameState.width}
                onChange={(e) => {
                  const newWidth = parseInt(e.target.value) || 512;
                  setFrameState({ 
                    width: newWidth,
                    x: -newWidth / 2 
                  });
                }}
                className="w-full bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm text-white"
                min="64"
                max="2048"
              />
            </div>
            <div>
              <label className="text-xs text-neutral-500 mb-1 block">{t('resize.height')}</label>
              <input
                type="number"
                value={frameState.height}
                onChange={(e) => {
                  const newHeight = parseInt(e.target.value) || 512;
                  setFrameState({ 
                    height: newHeight,
                    y: -newHeight / 2 
                  });
                }}
                className="w-full bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm text-white"
                min="64"
                max="2048"
              />
            </div>
          </div>
        </div>
      </div>
    </DraggablePanel>
  );
};
