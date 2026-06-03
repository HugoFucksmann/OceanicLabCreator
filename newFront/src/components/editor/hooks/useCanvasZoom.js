import { useCallback } from 'react';

export const useCanvasZoom = (stageRef) => {
    const handleZoom = useCallback(
        ({ direction, pointer }) => {
            const stage = stageRef.current;
            if (!stage) return;

            const oldScale = stage.scaleX();
            const scaleBy = 1.1;

            const newScale = direction === 'in' ? oldScale * scaleBy : oldScale / scaleBy;

            // Limit zoom
            if (newScale < 0.1 || newScale > 10) return;

            const mousePointTo = {
                x: (pointer.x - stage.x()) / oldScale,
                y: (pointer.y - stage.y()) / oldScale,
            };

            const newPos = {
                x: pointer.x - mousePointTo.x * newScale,
                y: pointer.y - mousePointTo.y * newScale,
            };

            stage.scale({ x: newScale, y: newScale });
            stage.position(newPos);
            stage.batchDraw();
        },
        [stageRef]
    );

    return { handleZoom };
};
