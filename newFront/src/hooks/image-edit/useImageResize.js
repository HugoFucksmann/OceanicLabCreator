import { useState, useCallback } from 'react';

/**
 * Shared hook for image resize/aspect ratio logic
 * Can be used in both ImageEditPage and ImageEditorModal
 * 
 * @param {Object} initialValues - Initial resize values
 * @returns {Object} Resize state and functions
 */
export const useImageResize = (initialValues = {}) => {
    const [scale, setScale] = useState(initialValues.scale ?? 100);
    const [rotation, setRotation] = useState(initialValues.rotation ?? 0);
    const [dimensions, setDimensions] = useState({
        width: initialValues.width ?? 512,
        height: initialValues.height ?? 512,
    });
    const [aspectRatio, setAspectRatio] = useState(initialValues.aspectRatio ?? '1:1');

    const ASPECT_RATIOS = {
        '1:1': { width: 512, height: 512 },
        '16:9': { width: 768, height: 432 },
        '9:16': { width: 432, height: 768 },
        '4:3': { width: 640, height: 480 },
        '3:4': { width: 480, height: 640 },
        '21:9': { width: 896, height: 384 },
    };

    const changeAspectRatio = useCallback((ratio) => {
        if (ASPECT_RATIOS[ratio]) {
            setAspectRatio(ratio);
            setDimensions(ASPECT_RATIOS[ratio]);
        }
    }, []);

    const setWidth = useCallback((width) => {
        setDimensions(prev => ({ ...prev, width }));
    }, []);

    const setHeight = useCallback((height) => {
        setDimensions(prev => ({ ...prev, height }));
    }, []);

    const rotate = useCallback((degrees) => {
        setRotation(prev => (prev + degrees) % 360);
    }, []);

    const resetTransform = useCallback(() => {
        setScale(100);
        setRotation(0);
    }, []);

    /**
     * Get CSS transform string
     */
    const getTransformString = useCallback(() => {
        const transforms = [];

        if (scale !== 100) {
            transforms.push(`scale(${scale / 100})`);
        }
        if (rotation !== 0) {
            transforms.push(`rotate(${rotation}deg)`);
        }

        return transforms.length > 0 ? transforms.join(' ') : 'none';
    }, [scale, rotation]);

    /**
     * Apply transformations to canvas
     */
    const applyToCanvas = useCallback((ctx, imageElement, targetWidth, targetHeight) => {
        if (!ctx || !imageElement) return;

        ctx.save();

        // Center the canvas
        ctx.translate(targetWidth / 2, targetHeight / 2);

        // Apply rotation
        if (rotation !== 0) {
            ctx.rotate((rotation * Math.PI) / 180);
        }

        // Apply scale
        const scaleValue = scale / 100;
        ctx.scale(scaleValue, scaleValue);

        // Draw image centered
        ctx.drawImage(
            imageElement,
            -imageElement.width / 2,
            -imageElement.height / 2
        );

        ctx.restore();
    }, [scale, rotation]);

    return {
        scale,
        setScale,
        rotation,
        setRotation,
        rotate,
        dimensions,
        setDimensions,
        setWidth,
        setHeight,
        aspectRatio,
        changeAspectRatio,
        resetTransform,
        getTransformString,
        applyToCanvas,
        ASPECT_RATIOS,
    };
};
