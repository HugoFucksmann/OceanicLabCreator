import React, { useEffect, useRef, useState, useCallback, useMemo, useImperativeHandle, forwardRef } from 'react';
import { Image as KonvaImage, Layer, Group } from 'react-konva';
import useImage from 'use-image';
import SharedCanvas from './SharedCanvas';
import { useEditorStore } from '../../../store/useEditorStore';
import { Loader2 } from 'lucide-react';

const EditorCanvas = forwardRef(({ stageRef }, ref) => {
    const { activeImage, activeTool } = useEditorStore();
    const [image] = useImage(activeImage?.url || '', 'anonymous');
    const imageNodeRef = useRef(null);
    const [isReady, setIsReady] = useState(false);

    // Expose methods to parent
    useImperativeHandle(ref, () => ({
        exportImage: () => {
            if (!stageRef.current) return null;
            // Export logic: For now, export the whole stage. 
            // Ideally, we should export only the image area or crop.
            return stageRef.current.toDataURL({ pixelRatio: 2 });
        }
    }));

    // Reset ready state when image changes
    useEffect(() => {
        setIsReady(false);
    }, [activeImage]);

    // Recenter logic
    const recenter = useCallback(() => {
        if (!stageRef.current || !image) return;
        const stage = stageRef.current;
        const stageSize = stage.getSize();

        // Center image node
        if (imageNodeRef.current) {
            imageNodeRef.current.position({
                x: -image.width / 2,
                y: -image.height / 2,
            });
        }

        // Fit stage to image with padding
        const padding = 0.8;
        const scale = Math.min(
            (stageSize.width * padding) / image.width,
            (stageSize.height * padding) / image.height
        );
        const finalScale = Math.min(scale, 1); // Don't zoom in if image is smaller than stage

        stage.scale({ x: finalScale, y: finalScale });
        stage.position({ x: stageSize.width / 2, y: stageSize.height / 2 });
        stage.batchDraw();
        setIsReady(true);
    }, [stageRef, image]);

    // Auto-recenter when image loads
    useEffect(() => {
        if (image) {
            // Small delay to ensure stage has size
            const timeout = setTimeout(recenter, 100);
            return () => clearTimeout(timeout);
        }
    }, [image, recenter]);

    // Handle window resize
    useEffect(() => {
        window.addEventListener('resize', recenter);
        return () => window.removeEventListener('resize', recenter);
    }, [recenter]);

    if (!activeImage) {
        return (
            <div className="w-full h-full flex items-center justify-center text-neutral-500">
                No image selected
            </div>
        );
    }

    return (
        <div className="w-full h-full relative">
            <SharedCanvas
                stageRef={stageRef}
                isDraggable={activeTool !== 'composition'} // Disable drag when drawing
                isZoomEnabled={true}
            >
                <Layer>
                    <Group opacity={isReady ? 1 : 0}>
                        {image && (
                            <KonvaImage
                                ref={imageNodeRef}
                                image={image}
                                x={-image.width / 2}
                                y={-image.height / 2}
                                width={image.width}
                                height={image.height}
                            />
                        )}
                    </Group>
                </Layer>
            </SharedCanvas>

            {(!isReady || !image) && (
                <div className="absolute inset-0 flex items-center justify-center bg-neutral-900/50 backdrop-blur-sm z-10">
                    <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                </div>
            )}
        </div>
    );
});

EditorCanvas.displayName = 'EditorCanvas';

export default EditorCanvas;
