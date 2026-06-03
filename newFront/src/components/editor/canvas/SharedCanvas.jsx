import React, { useRef, useState, useLayoutEffect, useCallback, memo } from 'react';
import { Stage } from 'react-konva';
import { useCanvasZoom } from '../hooks/useCanvasZoom';

const SharedCanvas = memo(({
    children,
    stageRef,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    isDraggable = false,
    isZoomEnabled = true,
}) => {
    const containerRef = useRef(null);
    const [size, setSize] = useState({ width: 0, height: 0 });

    useLayoutEffect(() => {
        const updateSize = () => {
            if (containerRef.current) {
                const { offsetWidth, offsetHeight } = containerRef.current;
                setSize((prev) => {
                    if (prev.width === offsetWidth && prev.height === offsetHeight) {
                        return prev;
                    }
                    return { width: offsetWidth, height: offsetHeight };
                });
            }
        };

        updateSize();

        const resizeObserver = new ResizeObserver(updateSize);
        if (containerRef.current) {
            resizeObserver.observe(containerRef.current);
        }

        return () => resizeObserver.disconnect();
    }, []);

    const { handleZoom } = useCanvasZoom(stageRef);

    const handleWheel = useCallback(
        (e) => {
            if (!isZoomEnabled) return;

            e.evt.preventDefault();
            const stage = stageRef.current;
            if (!stage) return;

            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            handleZoom({
                direction: e.evt.deltaY > 0 ? 'out' : 'in',
                pointer,
            });
        },
        [isZoomEnabled, stageRef, handleZoom]
    );

    return (
        <div ref={containerRef} className="w-full h-full bg-transparent overflow-hidden">
            <Stage
                ref={stageRef}
                width={size.width}
                height={size.height}
                onWheel={handleWheel}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                draggable={isDraggable}
            >
                {children}
            </Stage>
        </div>
    );
});

SharedCanvas.displayName = 'SharedCanvas';

export default SharedCanvas;
