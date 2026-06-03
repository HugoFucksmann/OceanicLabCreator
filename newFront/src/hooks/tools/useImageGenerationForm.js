import { useState, useEffect, useMemo, useCallback } from 'react';
import { useModelsStore } from '../../store/useModelsStore';
import { useCropperStore } from '../../store/useCropperStore';
import { useTaskCreation } from '../useTaskCreation';
import { useProjectsStore } from '../../store/useProjectsStore';
import { useUIStore } from '../../store/useUIStore';
import { usePreGenerationCheck } from '../usePreGenerationCheck';

export const useImageGenerationForm = () => {
  const { models } = useModelsStore();
  const { createTask, isCreating } = useTaskCreation();
  const activeProjectId = useProjectsStore((state) => state.activeProjectId);
  const openLibrarySelector = useUIStore((state) => state.openLibrarySelector);
  const { canGenerate } = usePreGenerationCheck();
  const startCropping = useCropperStore((state) => state.startCropping);

  // Form State
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [numberOfImages, setNumberOfImages] = useState(1);
  const [referenceImages, setReferenceImages] = useState([]);
  const [useReferenceImages, setUseReferenceImages] = useState(false);
  
  // New Gemini 3 Parameters
  const [resolution, setResolution] = useState('1K');
  const [textRendering, setTextRendering] = useState('advanced'); // or 'standard'
  const [googleSearchGrounding, setGoogleSearchGrounding] = useState(false);
  const [thinkingMode, setThinkingMode] = useState(false);

  // Filter Image Models
  const imageModels = useMemo(() => {
    return models.filter(m => ['imagen', 'gemini'].includes(m.family));
  }, [models]);

  // Default Model Selection
  useEffect(() => {
    if (!selectedModelId && imageModels.length > 0) {
      setSelectedModelId(imageModels[0].id);
    }
  }, [imageModels, selectedModelId]);

  const selectedModel = useMemo(() => 
    imageModels.find(m => m.id === selectedModelId),
  [imageModels, selectedModelId]);

  // Cost Calculation
  const cost = useMemo(() => {
    if (!selectedModel) return 0;
    let baseCost = selectedModel.cost || 1; // Default to 1 if not set
    
    // Adjust for number of images (if applicable)
    if (selectedModel.family === 'imagen') {
      baseCost *= numberOfImages;
    }
    
    return baseCost;
  }, [selectedModel, numberOfImages]);

  // Handlers
  const handleRemoveImage = (id) => {
    setReferenceImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleUpdateImage = (id, updates) => {
    setReferenceImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, ...updates } : img))
    );
  };

  const handleAddImage = (dataUrl) => {
    const newImage = {
      id: crypto.randomUUID(),
      data: dataUrl,
      prompt: '',
      category: 'subject',
    };
    setReferenceImages((prev) => [...prev, newImage]);
  };

  const handleSelectFromLibrary = () => {
    openLibrarySelector({
      filter: 'image',
      onSelect: (selectedItem) => {
        const imageUrl = selectedItem.asset_url || selectedItem.thumbnail_url;
        if (imageUrl) {
            // Trigger cropper for library images too
            startCropping(
                imageUrl,
                (croppedImageUrl) => {
                    handleAddImage(croppedImageUrl);
                },
                () => {
                    // Optional: handle cancel
                }
            );
        }
      },
    });
  };

  const handleGenerate = useCallback(async () => {
    if (!selectedModel) return;

    // Check credits before proceeding
    if (!canGenerate(cost)) return;

    let userParameters = { projectId: activeProjectId };
    if (selectedModel.family === 'gemini') {
      userParameters = {
        ...userParameters,
        aspectRatio: aspectRatio,
        resolution: resolution,
        textRendering: textRendering,
        googleSearchGrounding: googleSearchGrounding,
        thinkingMode: thinkingMode,
        imageParts: useReferenceImages ? referenceImages.map(img => ({
            data: img.data,
            mimeType: 'image/jpeg',
            prompt: img.prompt,
            category: img.category
        })) : [], 
      };
    } else { // 'imagen'
      userParameters = {
        ...userParameters,
        aspectRatio: aspectRatio,
        numberOfImages: numberOfImages,
      };
    }

    try {
      await createTask({
        modelId: selectedModelId,
        prompt: prompt,
        userParameters: userParameters,
      });
    } catch (error) {
      console.error("Generation failed", error);
    }
  }, [createTask, prompt, selectedModelId, selectedModel, aspectRatio, numberOfImages, referenceImages, activeProjectId, useReferenceImages, resolution, textRendering, googleSearchGrounding, thinkingMode]);

  return {
    models: imageModels,
    selectedModel,
    selectedModelId,
    setSelectedModelId,
    prompt,
    setPrompt,
    aspectRatio,
    setAspectRatio,
    numberOfImages,
    setNumberOfImages,
    referenceImages,
    setReferenceImages,
    useReferenceImages,
    setUseReferenceImages,
    resolution,
    setResolution,
    textRendering,
    setTextRendering,
    googleSearchGrounding,
    setGoogleSearchGrounding,
    thinkingMode,
    setThinkingMode,
    handleRemoveImage,
    handleUpdateImage,
    handleAddImage,
    handleSelectFromLibrary,
    handleGenerate,
    isGenerating: isCreating,
    cost,
  };
};
