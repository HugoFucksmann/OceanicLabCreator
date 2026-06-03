import { useState, useCallback } from 'react';

/**
 * Shared hook for image drawing/brush logic
 * Can be used in both ImageEditPage and ImageEditorModal
 * 
 * @param {Object} initialValues - Initial brush values
 * @returns {Object} Drawing state and functions
 */
export const useImageDraw = (initialValues = {}) => {
    const [brushSize, setBrushSize] = useState(initialValues.brushSize ?? 20);
    const [brushColor, setBrushColor] = useState(initialValues.brushColor ?? '#000000');
    const [isDrawing, setIsDrawing] = useState(false);
    const [lines, setLines] = useState(initialValues.lines ?? []);

    const startDrawing = useCallback((point) => {
        setIsDrawing(true);
        setLines(prev => [
            ...prev,
            {
                points: [point.x, point.y],
                stroke: brushColor,
                strokeWidth: brushSize,
            }
        ]);
    }, [brushColor, brushSize]);

    const continueDrawing = useCallback((point) => {
        if (!isDrawing) return;

        setLines(prev => {
            const newLines = [...prev];
            const lastLine = newLines[newLines.length - 1];
            if (lastLine) {
                lastLine.points = [...lastLine.points, point.x, point.y];
            }
            return newLines;
        });
    }, [isDrawing]);

    const stopDrawing = useCallback(() => {
        setIsDrawing(false);
    }, []);

    const clearLines = useCallback(() => {
        setLines([]);
    }, []);

    const undo = useCallback(() => {
        setLines(prev => prev.slice(0, -1));
    }, []);

    /**
     * Export lines to canvas
     */
    const drawToCanvas = useCallback((ctx, offsetX = 0, offsetY = 0) => {
        if (!ctx || lines.length === 0) return;

        ctx.save();

        lines.forEach(line => {
            ctx.strokeStyle = line.stroke;
            ctx.lineWidth = line.strokeWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            ctx.beginPath();
            for (let i = 0; i < line.points.length; i += 2) {
                const x = line.points[i] + offsetX;
                const y = line.points[i + 1] + offsetY;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
        });

        ctx.restore();
    }, [lines]);

    return {
        brushSize,
        setBrushSize,
        brushColor,
        setBrushColor,
        isDrawing,
        lines,
        setLines,
        startDrawing,
        continueDrawing,
        stopDrawing,
        clearLines,
        undo,
        drawToCanvas,
        hasLines: lines.length > 0,
    };
};
