import { useState, useCallback } from 'react';

/**
 * Shared hook for image adjustments logic
 * Can be used in both ImageEditPage and ImageEditorModal
 * 
 * @param {Object} initialValues - Initial adjustment values
 * @returns {Object} Adjustments state and functions
 */
export const useImageAdjustments = (initialValues = {}) => {
    const [adjustments, setAdjustments] = useState({
        brightness: initialValues.brightness ?? 0,
        contrast: initialValues.contrast ?? 0,
        saturation: initialValues.saturation ?? 0,
        hue: initialValues.hue ?? 0,
        blur: initialValues.blur ?? 0,
        exposure: initialValues.exposure ?? 0,
        temperature: initialValues.temperature ?? 0,
        sharpness: initialValues.sharpness ?? 0,
    });

    const setAdjustment = useCallback((key, value) => {
        setAdjustments(prev => ({
            ...prev,
            [key]: value
        }));
    }, []);

    const resetAdjustments = useCallback(() => {
        setAdjustments({
            brightness: 0,
            contrast: 0,
            saturation: 0,
            hue: 0,
            blur: 0,
            exposure: 0,
            temperature: 0,
            sharpness: 0,
        });
    }, []);

    /**
     * Get CSS filter string from adjustments
     */
    const getFilterString = useCallback(() => {
        const filters = [];

        if (adjustments.brightness !== 0) {
            filters.push(`brightness(${100 + adjustments.brightness}%)`);
        }
        if (adjustments.contrast !== 0) {
            filters.push(`contrast(${100 + adjustments.contrast}%)`);
        }
        if (adjustments.saturation !== 0) {
            filters.push(`saturate(${100 + adjustments.saturation}%)`);
        }
        if (adjustments.hue !== 0) {
            filters.push(`hue-rotate(${adjustments.hue}deg)`);
        }
        if (adjustments.blur > 0) {
            filters.push(`blur(${adjustments.blur}px)`);
        }

        return filters.length > 0 ? filters.join(' ') : 'none';
    }, [adjustments]);

    /**
     * Apply adjustments to a canvas context
     */
    const applyToCanvas = useCallback((ctx, imageElement) => {
        if (!ctx || !imageElement) return;

        // Save context state
        ctx.save();

        // Apply filters via canvas
        ctx.filter = getFilterString();
        ctx.drawImage(imageElement, 0, 0);

        // Restore context
        ctx.restore();
    }, [getFilterString]);

    return {
        adjustments,
        setAdjustment,
        resetAdjustments,
        getFilterString,
        applyToCanvas,
    };
};
