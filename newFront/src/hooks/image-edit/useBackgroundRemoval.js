import { useCallback, useState } from 'react';
import { removeBackground, preload } from '@imgly/background-removal';
import { useImageEditStore } from '../../store/useImageEditStore';

export const useBackgroundRemoval = () => {
  const {
    backgroundState,
    setBackgroundState
  } = useImageEditStore();

  const [progress, setProgress] = useState(0);

  const processBackgroundRemoval = useCallback(async (imageElement) => {
    if (!imageElement) return;

    setBackgroundState({ isProcessing: true, error: null });
    setProgress(0);

    // Use CPU with smaller model for better compatibility and reasonable speed
    const config = {
      device: 'cpu', // Force CPU to avoid WebGPU issues
      model: 'isnet_quint8', // Smaller quantized model (~5MB vs 175MB)
      progress: (key, current, total) => {
        const percentage = total > 0 ? (current / total) * 100 : 0;
        setProgress(Math.round(percentage));
      },
    };

    try {
      // Convert HTMLImageElement to Blob using a temporary canvas
      const canvas = document.createElement('canvas');
      canvas.width = imageElement.width;
      canvas.height = imageElement.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imageElement, 0, 0);

      // Convert canvas to blob
      const imageBlob = await new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      });

      // Preload the model
      await preload(config);

      // Process the blob
      const blob = await removeBackground(imageBlob, config);

      // Convert blob to Data URL for display
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result;
        setBackgroundState({
          isProcessing: false,
          transparentUrl: dataUrl,
          originalUrl: null
        });
        setProgress(0);
      };
      reader.readAsDataURL(blob);

    } catch (error) {
      console.error('Background removal failed:', error);
      setBackgroundState({
        isProcessing: false,
        error: 'Failed to remove background'
      });
      setProgress(0);
    }
  }, [setBackgroundState]);

  const cancelRemoval = useCallback(() => {
    setBackgroundState({
      isProcessing: false,
      transparentUrl: null,
      error: null
    });
    setProgress(0);
  }, [setBackgroundState]);

  return {
    processBackgroundRemoval,
    cancelRemoval,
    isProcessing: backgroundState.isProcessing,
    progress,
    transparentUrl: backgroundState.transparentUrl,
    hasTransparentBg: !!backgroundState.transparentUrl,
  };
};
