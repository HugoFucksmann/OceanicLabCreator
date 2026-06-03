import { useEffect } from 'react';
import Konva from 'konva';

export const useImageFilters = (imageNodeRef, imageElement, adjustments) => {
  useEffect(() => {
    if (imageNodeRef.current && imageElement) {
      const node = imageNodeRef.current;
      
      const filters = [];
      
      // Brightness & Exposure
      if (adjustments.brightness !== 0 || adjustments.exposure !== 0) {
        filters.push(Konva.Filters.Brighten);
        // Combine brightness and exposure
        const totalBrightness = (adjustments.brightness + adjustments.exposure) / 100;
        // Clamp between -1 and 1
        const clamped = Math.max(-1, Math.min(1, totalBrightness));
        node.brightness(clamped);
      }
      
      // Contrast
      if (adjustments.contrast !== 0) {
        filters.push(Konva.Filters.Contrast);
        node.contrast(adjustments.contrast);
      }
      
      // Blur
      if (adjustments.blur > 0) {
        filters.push(Konva.Filters.Blur);
        node.blurRadius(adjustments.blur);
      }
      
      // HSV (Saturation, Hue)
      if (adjustments.saturation !== 0 || adjustments.hue !== 0) {
        filters.push(Konva.Filters.HSV);
        // Saturation in Konva HSV: 0 is no change? Or is it a multiplier?
        // Usually 0 is normal, -1 is grayscale, 1 is supersaturated.
        // Let's map -100..100 to -1..1 for safety first.
        node.saturation(adjustments.saturation / 100); 
        node.hue(adjustments.hue);
      }

      // Temperature (RGB)
      if (adjustments.temperature !== 0) {
        filters.push(Konva.Filters.RGB);
        const temp = adjustments.temperature;
        node.red(temp > 0 ? temp * 1.5 : temp); 
        node.blue(temp < 0 ? -temp * 1.5 : -temp);
        node.green(0);
      }

      // Apply filters
      node.filters(filters);

      // Update cache
      try {
        // Always clear previous cache first to avoid artifacts
        node.clearCache();
        
        if (filters.length > 0) {
          node.cache({
            pixelRatio: 1,
            imageSmoothingEnabled: true
          });
        }
      } catch (e) {
        console.error("Failed to apply filters/cache:", e);
        // Fallback: remove filters to ensure image is visible
        node.filters([]);
        node.clearCache();
      }
      
      node.getLayer()?.batchDraw();
    }
  }, [imageElement, adjustments, imageNodeRef]);
};
