import { useCallback } from 'react';

const SCALE_FACTOR = 1.1;
const MIN_SCALE = 0.1;
const MAX_SCALE = 5;

export const useVideoZoom = (videoPlayerRef) => {
  const handleZoom = useCallback(
    ({ direction }) => {
      if (!videoPlayerRef.current) return;

      const currentScale = videoPlayerRef.current.getScale?.() || 1;
      
      // Calculate new scale
      let newScale = direction === 'in' ? currentScale * SCALE_FACTOR : currentScale / SCALE_FACTOR;
      newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));

      // Apply new scale
      videoPlayerRef.current.setScale?.(newScale);
    },
    [videoPlayerRef],
  );

  const resetZoom = useCallback(() => {
    if (!videoPlayerRef.current) return;
    videoPlayerRef.current.resetScale?.();
  }, [videoPlayerRef]);

  return { handleZoom, resetZoom };
};
