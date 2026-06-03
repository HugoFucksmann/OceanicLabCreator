import React from 'react';
import { Edit, RotateCcw } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { DraggablePanel } from '../ui/DraggablePanel';
import { useTranslation } from 'react-i18next';

const ADJUSTMENT_CONTROLS = (t) => [
  { key: 'brightness', label: t('adjustments.brightness'), min: -100, max: 100, step: 1 },
  { key: 'contrast', label: t('adjustments.contrast'), min: -100, max: 100, step: 1 },
  { key: 'saturation', label: t('adjustments.saturation'), min: -100, max: 100, step: 1 },
  { key: 'hue', label: t('adjustments.hue'), min: -180, max: 180, step: 1 },
  { key: 'blur', label: t('adjustments.blur'), min: 0, max: 20, step: 0.5 },
  { key: 'exposure', label: t('adjustments.exposure'), min: -100, max: 100, step: 1 },
  { key: 'temperature', label: t('adjustments.temperature'), min: -100, max: 100, step: 1 },
];

export const AdjustPanel = ({ 
  onClose, 
  adjustments: propAdjustments, 
  onAdjustmentChange,
  onReset 
}) => {
  const { t } = useTranslation('imageEdit');
  const store = useImageEditStore();
  
  // Use props if provided, otherwise use store
  const adjustments = propAdjustments || store.adjustments;
  const setAdjustment = onAdjustmentChange || store.setAdjustment;
  const resetAdjustments = onReset || store.resetAdjustments;
  const setActiveTool = store.setActiveTool;

  const handleClose = () => {
    if (!onClose) {
      setActiveTool(null);
    } else {
      onClose();
    }
  };

  return (
    <DraggablePanel title={t('adjustments.title')} icon={Edit} onClose={handleClose}>
      <div className="flex flex-col gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {ADJUSTMENT_CONTROLS(t).map(({ key, label, min, max, step }) => (
          <div key={key} className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
                {label}
              </label>
              <span className="text-xs text-primary-400 font-mono">
                {adjustments[key]}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={adjustments[key]}
              onChange={(e) => setAdjustment(key, Number(e.target.value))}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-primary-500 hover:accent-primary-400"
            />
          </div>
        ))}

        <div className="pt-3 border-t border-neutral-700 mt-2">
          <button
            onClick={resetAdjustments}
            className="w-full px-3 py-2 rounded-lg text-xs font-medium bg-neutral-800 hover:bg-neutral-700 text-white transition-all flex items-center justify-center gap-1.5"
          >
            <RotateCcw size={14} />
            {t('adjustments.resetAll')}
          </button>
        </div>
      </div>
    </DraggablePanel>
  );
};
