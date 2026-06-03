import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useTaskCreation } from '../useTaskCreation';
import { compressImageForUpload } from '../../services/blobService';
import { useProjectsStore } from '../../store/useProjectsStore';
import { useModelsStore } from '../../store/useModelsStore';
import { usePreGenerationCheck } from '../usePreGenerationCheck';
import { taskService } from '../../services/taskService';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';

export const useImageEdit = (canvasRef) => {
  const {
    activeImage,
    activeTool,
    generationParams,
    layers,
    frameState,
    canvasBackgroundColor,
    setIsGenerating,
    setActiveImage,
    addToHistory
  } = useImageEditStore();

  const { createTask, isCreating } = useTaskCreation();
  const activeProjectId = useProjectsStore((state) => state.activeProjectId);
  const { models } = useModelsStore();
  const { canGenerate } = usePreGenerationCheck();

  // Track the current generation task ID using state instead of ref for useLiveQuery
  const [currentTaskId, setCurrentTaskId] = useState(null);

  // Monitor the current task for completion using useLiveQuery
  // This will automatically re-run when the task in Dexie changes (via Realtime/Polling)
  const currentTask = useLiveQuery(
    async () => {
      if (!currentTaskId) return null;
      const task = await db.tasks.get(currentTaskId);
      return task;
    },
    [currentTaskId],
    null // default value
  );

  // Handle task completion
  useEffect(() => {
    if (!currentTask || !currentTaskId) return;

    console.log(`[ImageEdit] Task ${currentTaskId} status: ${currentTask.status}`);

    // Check if task completed or failed
    if (currentTask.status === 'completed') {
      console.log('[ImageEdit] Task completed, updating canvas with new image');

      // Update active image with the new result
      setActiveImage(currentTask);

      // Add to session history only if it doesn't already exist
      const { sessionHistory } = useImageEditStore.getState();
      const existsInHistory = sessionHistory.some(task => task.id === currentTask.id);
      if (!existsInHistory) {
        console.log('[ImageEdit] Adding task to history');
        addToHistory(currentTask);
      } else {
        console.log('[ImageEdit] Task already in history, skipping add');
      }

      // Stop loading
      setIsGenerating(false);

      // Clear task reference
      setCurrentTaskId(null);
    } else if (currentTask.status === 'failed') {
      console.error('[ImageEdit] Task failed');
      setIsGenerating(false);
      setCurrentTaskId(null);
    }
  }, [currentTask?.id, currentTask?.status, currentTaskId, setActiveImage, addToHistory, setIsGenerating]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Clear any pending task monitoring
      setCurrentTaskId(null);
    };
  }, []);

  // Get default Gemini model for image editing
  const model = useMemo(() => {
    const geminiModels = models.filter(m => m.family === 'gemini');
    return geminiModels.length > 0 ? geminiModels[0] : null;
  }, [models]);

  const cost = model?.cost || 1;

  const handleGenerate = useCallback(async (customPrompt) => {
    // ✅ Allow generation without activeImage (Text-to-Image mode in Editor)
    // if (!activeImage || !canvasRef?.current) return; 

    if (!model) {
      console.error('No Gemini model available for image editing');
      return;
    }

    // Check credits
    if (!canGenerate(cost)) return;

    setIsGenerating(true);

    try {
      let imageData = null;
      let finalPrompt = customPrompt || generationParams.prompt;

      // Export image based on active tool ONLY if there is an active image
      if (activeImage && canvasRef?.current) {
        switch (activeTool) {
          case 'composition':
            // Export image with drawings
            imageData = await canvasRef.current.exportComposition();
            finalPrompt = finalPrompt || 'Complete the image with the sketch as reference';
            break;

          case 'background':
            // Export frame for background editing/outpainting
            imageData = canvasRef.current.exportForOutpainting();
            finalPrompt = finalPrompt || 'Complete the image, extend the background (outpainting/background edit)';
            break;

          case 'resize':
            // Export frame for resizing/aspect ratio change
            imageData = canvasRef.current.exportForOutpainting();
            finalPrompt = finalPrompt || 'Extend the image to fill the new aspect ratio, maintaining the subject';
            break;

          case 'adjust':
            // Export current view for adjustments
            imageData = canvasRef.current.exportCurrentView();
            break;

          default:
            // No tool active, use original image
            if (activeImage.file_blob) {
              imageData = await taskService.convertFileToBase64(activeImage.file_blob);
            } else if (activeImage.asset_url || activeImage.url) {
              try {
                const url = activeImage.asset_url || activeImage.url;
                const response = await fetch(url);
                const blob = await response.blob();
                imageData = await taskService.convertFileToBase64(blob);
              } catch (error) {
                console.error('Failed to convert image URL to base64:', error);
                imageData = activeImage.asset_url || activeImage.url;
              }
            } else {
              imageData = activeImage.asset_url || activeImage.url;
            }
        }

        // If we expected an image but got none, fail here
        if (!imageData) {
          console.error('Failed to export image data');
          setIsGenerating(false);
          return;
        }
      } else {
        console.log('[useImageEdit] No active image, proceeding with text-only generation');
        // imageData remains null, which is valid for text-only
      }

      console.log('[useImageEdit] Exported imageData:', imageData ? 'Yes' : 'No (Text-only)', 'activeTool:', activeTool);
      console.log('[useImageEdit] Final prompt:', finalPrompt);

      // ... inside handleGenerate ...

      // Prepare image parts ONLY if we have imageData
      let imageParts = [];

      if (imageData) {
        // Prepare image part for Gemini
        let finalBase64 = imageData;
        let mimeType = 'image/webp'; // Default for raw canvas export

        // Optimize: If imageData is a large base64 string, compress it
        if (typeof imageData === 'string' && imageData.startsWith('data:')) {
          try {
            const res = await fetch(imageData);
            const blob = await res.blob();
            // Compress (returns base64 string without prefix)
            finalBase64 = await compressImageForUpload(blob);
            mimeType = 'image/webp'; // Compressed is WebP
          } catch (e) {
            console.warn("Compression failed, using original:", e);
            finalBase64 = imageData.split(',')[1];
          }
        } else if (typeof imageData === 'string') {
          // Already raw base64 or URL? Assume raw for now if not data:
          finalBase64 = imageData;
        }

        imageParts.push({
          data: finalBase64,
          mimeType: mimeType,
          prompt: finalPrompt,
          category: 'subject'
        });
      }

      // Add reference images from inputImages store
      const { inputImages } = useImageEditStore.getState();
      if (inputImages && inputImages.length > 0) {
        for (const refImg of inputImages) {
          try {
            let refBase64 = refImg.src;
            // If it's a data URL, extract base64
            if (refBase64.startsWith('data:')) {
              const res = await fetch(refBase64);
              const blob = await res.blob();
              refBase64 = await compressImageForUpload(blob);
            }
            imageParts.push({
              data: refBase64,
              mimeType: 'image/webp',
              category: 'reference'
            });
          } catch (e) {
            console.warn('Failed to process reference image:', e);
          }
        }
      }

      // Determine aspect ratio based on active tool
      let aspectRatio = generationParams.aspectRatio || '1:1';

      // If resize or background tool is active, use the frame's aspect ratio
      if (activeTool === 'resize' || activeTool === 'background') {
        const { frameState } = useImageEditStore.getState();
        if (frameState && frameState.aspectRatio) {
          aspectRatio = frameState.aspectRatio;
        } else if (frameState && frameState.width && frameState.height) {
          // Calculate aspect ratio from dimensions
          const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
          const divisor = gcd(frameState.width, frameState.height);
          aspectRatio = `${frameState.width / divisor}:${frameState.height / divisor}`;
        }
        console.log('[useImageEdit] Using frame aspect ratio:', aspectRatio);
      }

      const userParameters = {
        projectId: activeProjectId,
        aspectRatio: aspectRatio,
        resolution: '1K', // Used by Gemini Pro
        ...(imageParts.length > 0 && { imageParts }), // Only include if not empty
        taskId: taskService.generateLocalId(), // Pre-generate ID to track
        toolId: 'image-editor-v1', // ✅ Explicitly identify this generation source
      };

      // Store the task ID before creating
      setCurrentTaskId(userParameters.taskId);

      // Create a File object for thumbnail generation (Optimistic UI)
      let fileForThumbnail = null;
      if (imageData) {
        try {
          // If imageData is base64
          if (imageData.startsWith('data:')) {
            const res = await fetch(imageData);
            const blob = await res.blob();
            fileForThumbnail = new File([blob], "edited_image.png", { type: "image/png" });
          }
        } catch (e) {
          console.warn("Could not create file for thumbnail:", e);
        }
      }

      await createTask({
        modelId: model.id,
        prompt: finalPrompt,
        userParameters: userParameters,
        file: fileForThumbnail // Pass file to generate local thumbnail
      });

      // Note: We don't stop loading here - it will stop when task completes
      console.log('[ImageEdit] Task created, monitoring for completion...');

    } catch (error) {
      console.error('Image edit generation failed:', error);
      setIsGenerating(false);
      setCurrentTaskId(null);
    }
  }, [
    activeImage,
    activeTool,
    generationParams,
    canvasRef,
    createTask,
    activeProjectId,
    model,
    cost,
    canGenerate,
    setIsGenerating,
    setCurrentTaskId
  ]);

  return {
    handleGenerate,
    isGenerating: isCreating,
    cost,
  };
};
