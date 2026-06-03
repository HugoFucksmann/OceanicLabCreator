import { useCallback } from 'react';

const SCALE_FACTOR = 1.1;

export const useCanvasZoom = (stageRef) => {
  const handleZoom = useCallback(
    ({ direction, pointer }) => {
      const stage = stageRef.current;
      if (!stage) return;

      const oldScale = stage.scaleX();

      const zoomPointer = pointer || {
        x: stage.width() / 2,
        y: stage.height() / 2,
      };

      const mousePointTo = {
        x: (zoomPointer.x - stage.x()) / oldScale,
        y: (zoomPointer.y - stage.y()) / oldScale,
      };

      const newScale =
        direction === 'in' ? oldScale * SCALE_FACTOR : oldScale / SCALE_FACTOR;

      stage.scale({ x: newScale, y: newScale });

      const newPos = {
        x: zoomPointer.x - mousePointTo.x * newScale,
        y: zoomPointer.y - mousePointTo.y * newScale,
      };
      stage.position(newPos);
      stage.batchDraw();
    },
    [stageRef],
  );

  return { handleZoom };
};
