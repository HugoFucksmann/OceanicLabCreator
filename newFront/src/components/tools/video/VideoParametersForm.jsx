import React, { useRef } from 'react';
import { useCropperStore } from '../../../store/useCropperStore';
import { ImageUp, X, Library, Zap, Monitor, RectangleHorizontal, RectangleVertical, Sparkles, Leaf, Sprout, Loader2 } from 'lucide-react';
import { PromptInput } from '../../ui/PromptInput';
import { ToggleSwitch } from '../../ui/ToggleSwitch';
import { DurationInput } from '../../ui/DurationInput';
import { NumberInput } from '../../ui/NumberInput';
import { useTranslation } from 'react-i18next';

const ImagePlaceholder = ({ onClick, label, icon }) => (
  <button
    onClick={onClick}
    className="w-28 h-28 border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-lg hover:border-primary-500 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all flex flex-col items-center justify-center gap-1.5 group"
  >
    <div className="text-neutral-400 group-hover:text-primary-500 transition-colors">
      {icon || <ImageUp className="w-7 h-7" />}
    </div>
    {label && (
      <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium text-center px-2">
        {label}
      </span>
    )}
  </button>
);

const VideoParametersForm = React.memo((props) => {
  const {
    models,
    prompt,
    setPrompt,
    aspectRatio,
    setAspectRatio,
    resolution,
    setResolution,
    durationSeconds,
    setDurationSeconds,
    referenceImages,
    setReferenceImages,
    selectedModelId,
    setSelectedModelId,
    handleGenerate,
    isGenerating,
    refType,
    setRefType,
    handleRemoveImage,
    handleSelectFromLibrary,
    selectedModel,
    cost,
    supportsReferenceImages,
    availableDurations,
  } = props;

  const { t } = useTranslation('tools');
  const startCropping = useCropperStore((state) => state.startCropping);
  const fileInputRef = useRef(null);

  const handleUploadClick = (index) => {
    fileInputRef.current.dataset.index = index;
    fileInputRef.current.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    const index = event.target.dataset.index;
    if (!file || index === undefined) return;

    const imageUrl = URL.createObjectURL(file);
    startCropping(imageUrl, (croppedImageUrl) => {
      setReferenceImages(prev => {
        const newImages = [...prev];
        newImages[index] = croppedImageUrl;
        return newImages;
      });
      URL.revokeObjectURL(imageUrl);
    }, () => URL.revokeObjectURL(imageUrl));
    event.target.value = null;
  };

  const placeholders = refType === 'style' ? 1 : refType === 'first_last_frames' ? 2 : 3;

  const renderIcons = () => (
    <div className="flex items-center gap-1.5">
      <button
        className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-all group"
        title={t('video.enhancePrompt')}
      >
        <Sparkles className="w-4 h-4 text-neutral-500 group-hover:text-primary-600 transition-colors" />
      </button>
    </div>
  );

  return (
    <div className="p-4 border border-neutral-200 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 space-y-6">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
      
      {/* Prompt Input */}
      <PromptInput
        value={prompt}
        onValueChange={setPrompt}
        placeholder={t('video.promptPlaceholder')}
        models={models}
        activeModelId={selectedModelId}
        onModelSelect={setSelectedModelId}
        selectedModelName={selectedModel?.display_name || t('video.selectModel')}
        icons={renderIcons()}
      />

      {/* Parameters */}
      <div className="space-y-4 rounded-md border border-neutral-200 dark:border-neutral-700 p-4">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{t('video.parameters.title')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <ToggleSwitch
            label={t('video.parameters.aspectRatio')}
            value={aspectRatio}
            onChange={setAspectRatio}
            options={(selectedModel?.parameters?.aspectRatio?.values || ['16:9']).map(ar => ({ label: ar, value: ar }))}
            renderIcon={(val) => {
              if (val === '16:9') return <RectangleHorizontal className="w-3.5 h-3.5" />;
              if (val === '9:16') return <RectangleVertical className="w-3.5 h-3.5" />;
              return <Monitor className="w-3.5 h-3.5" />;
            }}
          />
          <ToggleSwitch
            label={t('video.parameters.resolution')}
            value={resolution}
            onChange={setResolution}
            options={(selectedModel?.parameters?.resolution?.values || ['1080p']).map(res => ({ 
                label: res === '720p' ? '720p' : res === '1080p' ? '1080p' : res, 
                value: res 
            }))}
            icon={<Monitor className="w-3.5 h-3.5" />}
          />
          <DurationInput
            label={t('video.parameters.duration')}
            value={durationSeconds}
            onChange={setDurationSeconds}
            durations={availableDurations || [8]}
          />
        </div>
      </div>

      {/* Reference Images */}
      <div className={`space-y-4 rounded-md border border-neutral-200 dark:border-neutral-700 p-4 ${!supportsReferenceImages ? 'opacity-60 pointer-events-none' : ''}`}>
        <div className="flex justify-between items-center">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{t('video.referenceImages.title')}</h3>
          <div className="bg-neutral-100 dark:bg-neutral-700 p-1 rounded-md flex gap-1">
            <button
              onClick={() => setRefType('ingredients')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${refType === 'ingredients' ? 'bg-primary-600 text-white shadow-sm' : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
            >
              {t('video.referenceImages.refTypes.ingredients')}
            </button>
            <button
              onClick={() => setRefType('style')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${refType === 'style' ? 'bg-primary-600 text-white shadow-sm' : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
            >
              {t('video.referenceImages.refTypes.style')}
            </button>
            <button
              onClick={() => setRefType('first_last_frames')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${refType === 'first_last_frames' ? 'bg-primary-600 text-white shadow-sm' : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'}`}
            >
              {t('video.referenceImages.refTypes.frames')}
            </button>
          </div>
        </div>
        
        {!supportsReferenceImages && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md p-3">
            <p className="text-xs text-amber-800 dark:text-amber-200">
              ⚠️ El modelo actual no soporta imágenes de referencia. Por favor, selecciona "Video Pro" para usar esta función.
            </p>
          </div>
        )}
        
        <div className="flex justify-start gap-3">
          {Array.from({ length: placeholders }).map((_, index) => (
            <div key={index} className="relative">
              {referenceImages && referenceImages[index] ? (
                <>
                  <div className="w-28 h-28 rounded-lg overflow-hidden shadow-md border border-neutral-200 dark:border-neutral-700">
                    <img src={referenceImages[index]} alt={`Ref ${index}`} className="w-full h-full object-cover" />
                  </div>
                  <button
                    onClick={() => handleRemoveImage(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <ImagePlaceholder
                    onClick={() => handleUploadClick(index)}
                    label={t('video.referenceImages.refLabel', { number: index + 1 })}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Spacer for mobile fixed button */}
      <div className="h-24 lg:hidden" />

      {/* Generate Button & Cost - Fixed on Mobile, Normal on Desktop */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-neutral-900 dark:via-neutral-900/95 border-t border-transparent z-20 lg:static lg:p-0 lg:bg-transparent lg:border-0 lg:z-auto space-y-3">
        <div className="flex justify-between items-center text-sm text-neutral-600 dark:text-neutral-400 px-1">
          <span>{t('video.estimatedCost')}</span>
          <div className="flex items-center gap-1 font-semibold text-neutral-900 dark:text-white">
            <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            {cost} {t('video.credits')}
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt}
          className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> {t('video.generating')}
            </>
          ) : (
            t('video.generate')
          )}
        </button>
      </div>
    </div>
  );
});

VideoParametersForm.displayName = 'VideoParametersForm';

export default VideoParametersForm;
