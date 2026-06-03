import React from 'react';
import { X, Settings as SettingsIcon } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';

export const ImageSettingsModal = ({
  isOpen,
  onClose,
  models, // All available models
}) => {
  const { generationParams, setGenerationParams } = useImageEditStore();
  const selectedModelId = generationParams.modelId;

  if (!isOpen) return null;

  const geminiStandard = models.find(m => m.family === 'gemini' && !m.id.includes('pro'));
  const geminiPro = models.find(m => m.family === 'gemini' && m.id.includes('pro'));

  const handleModelSelect = (model) => {
    if (!model) return;
    
    const newParams = { modelId: model.id };
    
    // If switching to standard, ensure pro features are reset if they exist
    if (!model.id.includes('pro')) {
      if (generationParams.hasOwnProperty('textRendering')) {
        newParams.textRendering = 'standard'; // Or remove it
      }
    }
    setGenerationParams(newParams);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4" onClick={onClose}>
      <div className="bg-background-secondary/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <SettingsIcon size={20} className="text-primary-400" />
            <h2 className="text-lg font-semibold text-white">Generation Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X size={20} className="text-neutral-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6">
          {/* Model Selection */}
          <div>
            <label className="text-sm font-medium text-white mb-2 block">Model</label>
            <div className="grid grid-cols-2 gap-2">
              {geminiStandard && (
                <button
                  key={geminiStandard.id}
                  onClick={() => handleModelSelect(geminiStandard)}
                  className={`px-3 py-2 rounded-md text-sm transition-all font-medium ${
                    selectedModelId === geminiStandard.id
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {geminiStandard.display_name || 'Gemini'}
                </button>
              )}
              {geminiPro && (
                <button
                  key={geminiPro.id}
                  onClick={() => handleModelSelect(geminiPro)}
                  className={`px-3 py-2 rounded-md text-sm transition-all font-medium ${
                    selectedModelId === geminiPro.id
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {geminiPro.display_name || 'Gemini Pro'}
                </button>
              )}
            </div>
          </div>
          
          {/* Conditional Parameters for Pro */}
          {selectedModelId === geminiPro?.id && (
            <div className="space-y-4 pt-4 border-t border-white/10">
               {/* Aspect Ratio */}
                <div>
                    <label className="text-sm font-medium text-white mb-2 block">Aspect Ratio</label>
                    <div className="grid grid-cols-3 gap-2">
                    {(geminiPro.parameters.aspectRatio?.values || ['1:1']).map((ratio) => (
                        <button
                        key={ratio}
                        onClick={() => setGenerationParams({ aspectRatio: ratio })}
                        className={`px-3 py-2 rounded-md text-sm transition-all ${
                            generationParams.aspectRatio === ratio
                            ? 'bg-primary-500 text-white'
                            : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                        }`}
                        >
                        {ratio}
                        </button>
                    ))}
                    </div>
                </div>

                {/* Text Rendering */}
                <div>
                    <label className="text-sm font-medium text-white mb-2 block">Text Rendering</label>
                    <div className="grid grid-cols-2 gap-2">
                    {['standard', 'advanced'].map((mode) => (
                        <button
                        key={mode}
                        onClick={() => setGenerationParams({ textRendering: mode })}
                        className={`px-3 py-2 rounded-md text-sm transition-all ${
                            generationParams.textRendering === mode
                            ? 'bg-primary-500 text-white'
                            : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                        }`}
                        >
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                        </button>
                    ))}
                    </div>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
