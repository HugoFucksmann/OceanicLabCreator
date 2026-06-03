import { useState, useEffect, useMemo, useCallback } from 'react';
import { useModelsStore } from '../../store/useModelsStore';
import { useTaskCreation } from '../useTaskCreation';
import { useProjectsStore } from '../../store/useProjectsStore';
import { useUIStore } from '../../store/useUIStore';
import { usePreGenerationCheck } from '../usePreGenerationCheck';

export const useVideoGenerationForm = () => {
  const { models } = useModelsStore();
  const { createTask, isCreating } = useTaskCreation();
  const activeProjectId = useProjectsStore((state) => state.activeProjectId);
  const openLibrarySelector = useUIStore((state) => state.openLibrarySelector);
  const { canGenerate } = usePreGenerationCheck();

  // Form State
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('1080p');
  const [durationSeconds, setDurationSeconds] = useState(8);
  const [referenceImages, setReferenceImages] = useState([]);
  const [refType, setRefType] = useState('ingredients'); // ingredients, style, first_last_frames

  // Filter Video Models
  const videoModels = useMemo(() => {
    return models.filter(m => ['veo'].includes(m.family));
  }, [models]);

  // Default Model Selection
  useEffect(() => {
    if (!selectedModelId && videoModels.length > 0) {
      setSelectedModelId(videoModels[0].id);
    }
  }, [videoModels, selectedModelId]);

  const selectedModel = useMemo(() => 
    videoModels.find(m => m.id === selectedModelId),
  [videoModels, selectedModelId]);

  // Check if current model supports reference images
  const supportsReferenceImages = useMemo(() => {
    if (!selectedModel?.parameters) return true; // Default to true if not specified
    return selectedModel.parameters.supportsReferenceImages !== false;
  }, [selectedModel]);

  // Get available durations based on whether reference images are used
  const availableDurations = useMemo(() => {
    if (!selectedModel?.parameters) return [8];
    
    const hasReferenceImages = referenceImages.some(Boolean);
    
    if (hasReferenceImages && selectedModel.parameters.durationSecondsWithRefImages) {
      return selectedModel.parameters.durationSecondsWithRefImages.values.map(Number);
    }
    
    return (selectedModel.parameters.durationSeconds?.values || [8]).map(Number);
  }, [selectedModel, referenceImages]);

  // Auto-adjust duration when reference images are added
  useEffect(() => {
    const hasReferenceImages = referenceImages.some(Boolean);
    if (hasReferenceImages && selectedModel?.parameters?.durationSecondsWithRefImages) {
      const allowedDurations = selectedModel.parameters.durationSecondsWithRefImages.values.map(Number);
      if (!allowedDurations.includes(durationSeconds)) {
        const defaultDuration = Number(selectedModel.parameters.durationSecondsWithRefImages.default || 8);
        setDurationSeconds(defaultDuration);
      }
    }
  }, [referenceImages, selectedModel, durationSeconds]);

  // Clear reference images if switching to a model that doesn't support them
  useEffect(() => {
    if (!supportsReferenceImages && referenceImages.some(Boolean)) {
      setReferenceImages([]);
    }
  }, [selectedModelId, supportsReferenceImages, referenceImages]);

  // Cost Calculation
  const cost = useMemo(() => {
    if (!selectedModel) return 0;
    let baseCost = selectedModel.cost_per_generation || 10; // Default to 10 if not set
    
    // Adjust for duration (example logic)
    if (durationSeconds > 5) {
        baseCost = Math.ceil(baseCost * (durationSeconds / 5));
    }
    
    return baseCost;
  }, [selectedModel, durationSeconds]);

  // Handlers
  const handleRemoveImage = (index) => {
    setReferenceImages(prev => {
      const newImages = [...prev];
      newImages[index] = null;
      return newImages;
    });
  };

  const handleSelectFromLibrary = (index) => {
    openLibrarySelector({
      filter: 'image',
      onSelect: (selectedItem) => {
        const imageUrl = selectedItem.asset_url || selectedItem.thumbnail_url;
        if (imageUrl) {
            setReferenceImages(prev => {
                const newImages = [...prev];
                newImages[index] = imageUrl;
                return newImages;
            });
        }
      },
    });
  };

  const handleGenerate = useCallback(async () => {
    if (!selectedModel) return;

    // Check credits before proceeding
    if (!canGenerate(cost)) return;

    const userParameters = {
      projectId: activeProjectId,
      aspectRatio,
      resolution,
      durationSeconds,
      reference_images: referenceImages.filter(Boolean),
      reference_type: refType, // Pass the reference type to backend
    };

    try {
      await createTask({
        modelId: selectedModelId,
        prompt: prompt,
        userParameters: userParameters,
      });
    } catch (error) {
        console.error("Generation failed", error);
    }
  }, [createTask, prompt, selectedModelId, selectedModel, aspectRatio, resolution, durationSeconds, referenceImages, refType, activeProjectId]);

  return {
    models: videoModels,
    selectedModel,
    selectedModelId,
    setSelectedModelId,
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
    refType,
    setRefType,
    handleRemoveImage,
    handleSelectFromLibrary,
    handleGenerate,
    isGenerating: isCreating,
    cost,
    supportsReferenceImages,
    availableDurations,
  };
};
