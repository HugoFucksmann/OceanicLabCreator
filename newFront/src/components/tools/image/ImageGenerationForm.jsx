import React, { useRef, useCallback } from "react";
import { toast } from "react-hot-toast";
import { useCropperStore } from "../../../store/useCropperStore";
import {
  ImageUp,
  RectangleHorizontal,
  RectangleVertical,
  Square,
  Zap,
  Images,
  Loader2
} from "lucide-react";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { NumberInput } from "../../ui/NumberInput";
import { PromptInput } from "../../ui/PromptInput";
import { ReferenceImageCard } from "./ReferenceImageCard";
import { Switch } from "../../ui/Switch";
import { useTranslation } from "react-i18next";

const getAspectRatioIcon = (aspectRatio) => {
  if (!aspectRatio) return null;
  const [w, h] = aspectRatio.split(':').map(Number);
  if (w > h) return <RectangleHorizontal className="w-4 h-4" />;
  if (h > w) return <RectangleVertical className="w-4 h-4" />;
  return <Square className="w-4 h-4" />;
};

const ImageGenerationForm = React.memo((props) => {
  const { t } = useTranslation('tools');
  const {
    models,
    prompt,
    setPrompt,
    aspectRatio,
    setAspectRatio,
    numberOfImages,
    setNumberOfImages,
    referenceImages,
    selectedModelId,
    setSelectedModelId,
    handleGenerate,
    isGenerating,
    cost,
    handleRemoveImage,
    handleUpdateImage,
    handleAddImage,
    handleSelectFromLibrary,
    selectedModel,
    resolution,
    setResolution,
    textRendering,
    setTextRendering,
  } = props;

  const { startCropping } = useCropperStore();
  const fileInputRef = useRef(null);

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    startCropping(
      imageUrl,
      (croppedImageUrl) => {
        handleAddImage(croppedImageUrl);
        URL.revokeObjectURL(imageUrl);
      },
      () => {
        URL.revokeObjectURL(imageUrl);
      }
    );
    event.target.value = null;
  };

  const isGemini = selectedModel?.family === 'gemini';
  const isProModel = selectedModel?.id.includes('pro');



  return (
    <div className="p-4 border border-neutral-200 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800 space-y-6">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
      
      {/* Prompt Input with Model Selector */}
      <PromptInput
        value={prompt}
        onValueChange={setPrompt}
        placeholder={t('image.promptPlaceholder')}
        models={models}
        activeModelId={selectedModelId}
        onModelSelect={setSelectedModelId}
        selectedModelName={selectedModel?.display_name || t('image.selectModel')}
      />

      {/* Parameters Section */}
      <div className="space-y-4 rounded-md border border-neutral-200 dark:border-neutral-700 p-4">
        <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{t('image.parameters.title')}</h3>
        <div className="grid grid-cols-2 gap-4">
          {/* Aspect Ratio - Available for both Imagen and Gemini now if defined in model params */}
          {selectedModel?.parameters?.aspectRatio && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="aspect-ratio-select" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                {t('image.parameters.aspectRatio')}
              </label>
              <select
                id="aspect-ratio-select"
                className={`
                  shadow border rounded w-full py-2 px-3 dark:bg-neutral-700 leading-tight 
                  focus:outline-none focus:shadow-outline focus:border-primary-500
                  ${aspectRatio ? 'text-primary-500 dark:text-primary-400' : 'text-neutral-700 dark:text-neutral-200'}
                `}
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
              >
                {(selectedModel.parameters.aspectRatio.values || ['1:1']).map(ar => {
                  let iconChar = '';
                  const [w, h] = ar.split(':').map(Number);
                  if (w > h) iconChar = '▬'; // Horizontal rectangle
                  else if (h > w) iconChar = '▮'; // Vertical rectangle
                  else iconChar = '▭'; // Square
                  return (
                    <option key={ar} value={ar} className="text-neutral-800 dark:text-neutral-200">
                      {ar} {iconChar}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {selectedModel?.family === "imagen" && (
            <NumberInput
              label={t('image.parameters.numberOfImages')}
              value={numberOfImages}
              onChange={setNumberOfImages}
              min={1}
              max={4}
            />
          )}

          {/* Resolution (Gemini 3) */}
          {selectedModel?.parameters?.resolution && (
             <ToggleSwitch
             label={t('image.parameters.resolution')}
             value={resolution}
             onChange={setResolution}
             options={(selectedModel.parameters.resolution.values || ['1K']).map(res => ({
               label: res,
               value: res,
             }))}
           />
          )}
          
          {/* Text Rendering (Only for Gem Pro) */}
          {isProModel && selectedModel?.parameters?.textRendering && (
             <ToggleSwitch
             label={t('image.parameters.textRendering')}
             value={textRendering}
             onChange={setTextRendering}
             options={['standard', 'advanced'].map(tr => ({
               label: t(`image.parameters.textRenderingOptions.${tr}`),
               value: tr,
             }))}
           />
          )}
        </div>
      </div>

      {/* Reference Images Section */}
      <div className="space-y-4 rounded-md border border-neutral-200 dark:border-neutral-700 p-4">
        <div 
            className="flex items-center justify-between"
            onClick={() => {
                // This click is for selecting Gemini model if not already selected
                if (selectedModel?.family !== 'gemini') {
                    const geminiModel = models.find(m => m.family === 'gemini' && !m.id.includes('pro'));
                    if (geminiModel) {
                        setSelectedModelId(geminiModel.id);
                        toast.success('Gemini model selected to use reference images.');
                    } else {
                        toast.error('No Gemini model available to use this feature.');
                    }
                }
            }}
        >
            <div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                    {t('image.referenceImages.title')}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {t('image.referenceImages.subtitle')}
                </p>
            </div>
            {selectedModel?.family === 'gemini' && (
                <span className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
                    {referenceImages.length} / {isProModel ? 8 : 4}
                </span>
            )}
        </div>

        {selectedModel?.family === 'gemini' && (
            <div>
                <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
                    {referenceImages.map((img) => (
                        <div key={img.id} className="flex-shrink-0">
                            <ReferenceImageCard
                                image={img}
                                onUpdate={handleUpdateImage}
                                onRemove={handleRemoveImage}
                            />
                        </div>
                    ))}
                    {referenceImages.length < (isProModel ? 8 : 4) && (
                        // Render only one combined upload/library button
                        <button
                            onClick={(e) => {
                                // Prevent the parent div's onClick from triggering when clicking this button
                                e.stopPropagation(); 
                                handleUploadClick(); // Triggers file input
                            }}
                            className="w-24 h-24 border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-lg flex flex-col items-center justify-center text-neutral-500 hover:border-primary-500 hover:text-primary-500 transition-colors group flex-shrink-0"
                        >
                            <ImageUp size={24} className="text-neutral-400 group-hover:text-primary-500 transition-colors"/>
                            <span className="mt-1 text-xs font-medium">{t('image.referenceImages.addImage')}</span>
                        </button>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* Spacer for mobile fixed button */}
      <div className="h-24 lg:hidden" />

      {/* Generate Button & Cost - Fixed on Mobile, Normal on Desktop */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-neutral-900 dark:via-neutral-900/95 border-t border-transparent z-20 lg:static lg:p-0 lg:bg-transparent lg:border-0 lg:z-auto space-y-3">
        <div className="flex justify-between items-center text-sm text-neutral-600 dark:text-neutral-400 px-1">
          <span>{t('image.estimatedCost')}</span>
          <div className="flex items-center gap-1 font-semibold text-neutral-900 dark:text-white">
            <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            {cost} {t('image.credits')}
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt}
          className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> {t('image.generating')}
            </>
          ) : (
            t('image.generate')
          )}
        </button>
      </div>
    </div>
  );
});

ImageGenerationForm.displayName = 'ImageGenerationForm';

export default ImageGenerationForm;
