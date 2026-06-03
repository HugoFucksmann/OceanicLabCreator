import React, { useState } from 'react';
import { X, ArrowRightFromLine } from 'lucide-react';

const DURATIONS = [
  { value: '4', label: '4 seconds' },
  { value: '8', label: '8 seconds' },
];

export const ExtendModal = ({
  isOpen,
  onClose,
  onExtend,
  lastFrameDataUrl,
  duration,
}) => {
  const [selectedDuration, setSelectedDuration] = useState(duration || '8');

  if (!isOpen) return null;

  const handleExtend = () => {
    onExtend({ duration: selectedDuration });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-background-secondary border border-white/10 rounded-lg shadow-2xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <ArrowRightFromLine size={20} className="text-primary-400" />
            <h2 className="text-lg font-semibold text-white">Extend Video</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X size={20} className="text-neutral-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Last Frame Preview */}
          {lastFrameDataUrl && (
            <div>
              <label className="text-sm font-medium text-white mb-2 block">Last Frame</label>
              <div className="w-full aspect-video rounded-lg overflow-hidden border border-white/10">
                <img
                  src={lastFrameDataUrl}
                  alt="Last frame"
                  className="w-full h-full object-contain bg-black"
                />
              </div>
            </div>
          )}

          {/* Duration Selection */}
          <div>
            <label className="text-sm font-medium text-white mb-2 block">Extension Duration</label>
            <div className="grid grid-cols-2 gap-2">
              {DURATIONS.map((dur) => (
                <button
                  key={dur.value}
                  onClick={() => setSelectedDuration(dur.value)}
                  className={`px-3 py-2 rounded-md text-sm transition-all ${
                    selectedDuration === dur.value
                      ? 'bg-primary-500 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-neutral-400">
            The video will be extended from the last frame using AI generation.
          </p>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-neutral-700 hover:bg-neutral-600 text-white rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExtend}
            className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-md transition-colors"
          >
            Extend
          </button>
        </div>
      </div>
    </div>
  );
};
