import React, { useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import { Layer, Image as KonvaImage, Line, Group, Rect } from 'react-konva';
import Konva from 'konva';
import { Library } from 'lucide-react';
import { SharedCanvas } from './SharedCanvas';
import { ResizableFrame } from './ResizableFrame';
import { parseGradient, createKonvaGradient } from '../../lib/GradientUtils';
import { useImageFilters } from '../../hooks/image-edit/useImageFilters';
import { useUIStore } from '../../store/useUIStore';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useImageSelection } from '../../hooks/useImageSelection';

const MODE_LABELS = {
  composition: 'Drawing Mode',
  resize: 'Resize Mode',
  background: 'Background Edit Mode',
  adjust: 'Adjust Mode',
};

const ImageCanvasCoreComponent = ({
  stageRef,
  displayUrl,
  isLoading,
  // State & Setters
  activeTool,
  layers = [],
  onLayersChange,
  onLayerUpdate, // For real-time drawing updates
  activeLayerId,
  brushSize,
  brushColor,
  frameState,
  onFrameStateChange,
  imageTransform,
  onImageTransformChange,
  canvasBackgroundColor,
  adjustments,
  hasTransparentBg,
}, ref) => {

  const [imageElement, setImageElement] = React.useState(null);
  const [loadStatus, setLoadStatus] = React.useState('idle');
  const imageNodeRef = useRef(null);
  const isDrawing = useRef(false);
  const bgRectRef = useRef(null);

  // Load image from URL
  useEffect(() => {
    if (!displayUrl) {
      setImageElement(null);
      setLoadStatus('idle');
      return;
    }

    setLoadStatus('loading');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = displayUrl;
    img.onload = () => {
      setImageElement(img);
      setLoadStatus('loaded');
      // Initialize frame size to image size if needed, but usually parent handles this
      // We can trigger a callback if we want the parent to know the image loaded
      if (onFrameStateChange && (!frameState.isVisible || (frameState.width === 512 && frameState.height === 512))) {
        // Optional: Auto-set frame size on load? 
        // The original code did: setFrameState({ width: img.width, height: img.height, ... })
        // We should probably let the parent handle this or do it here if onFrameStateChange is provided
        onFrameStateChange({
          ...frameState,
          width: img.width,
          height: img.height,
          isVisible: true
        });
      }
    };
    img.onerror = () => {
      console.error('Failed to load image:', displayUrl);
      setLoadStatus('failed');
    };

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [displayUrl]); // Removed frameState dependency to avoid loops, check logic

  // Apply filters using the extracted hook
  useImageFilters(imageNodeRef, imageElement, adjustments);

  // Apply gradient to background rect
  useEffect(() => {
    if (!bgRectRef.current || !hasTransparentBg || canvasBackgroundColor === 'transparent') return;

    const node = bgRectRef.current;
    const gradient = parseGradient(canvasBackgroundColor);

    // Get context to create gradient
    const layer = node.getLayer();
    const canvas = layer?.getCanvas()._canvas;
    const context = canvas?.getContext('2d') || document.createElement('canvas').getContext('2d');

    const width = node.width();
    const height = node.height();

    if (gradient.type === 'solid') {
      node.fill(gradient.stops[0].color);
    } else {
      const konvaGradient = createKonvaGradient(context, gradient, width, height);
      node.fill(konvaGradient);
    }

    layer?.batchDraw();
  }, [canvasBackgroundColor, imageTransform, imageElement, hasTransparentBg]);


  const isCompositionMode = activeTool === 'composition';
  const isFrameMode = frameState.isVisible && activeTool === 'resize';

  // Recenter logic
  const recenter = useCallback(() => {
    if (!stageRef.current || !imageElement) return;
    const stage = stageRef.current;
    const stageSize = stage.getSize();

    if (!isFrameMode && imageNodeRef.current) {
      imageNodeRef.current.position({
        x: -imageElement.width / 2,
        y: -imageElement.height / 2,
      });
    }

    const contentBounds = isFrameMode
      ? { width: frameState.width, height: frameState.height }
      : { width: imageElement.width, height: imageElement.height };

    if (contentBounds.width === 0 || contentBounds.height === 0) return;

    const stageZoomFactor = isFrameMode ? 0.7 : 0.8;
    const scale = Math.min(
      (stageSize.width * stageZoomFactor) / contentBounds.width,
      (stageSize.height * stageZoomFactor) / contentBounds.height
    );

    const finalStageScale = Math.min(scale, 1);
    stage.scale({ x: finalStageScale, y: finalStageScale });
    stage.position({ x: stageSize.width / 2, y: stageSize.height / 2 });

    if (isFrameMode) {
      const imageZoomFactor = 0.8;
      const imageScale = Math.min(
        (frameState.width * imageZoomFactor) / imageElement.width,
        (frameState.height * imageZoomFactor) / imageElement.height
      );
      const scaledWidth = imageElement.width * imageScale;
      const scaledHeight = imageElement.height * imageScale;

      if (onImageTransformChange) {
        onImageTransformChange({
          x: -scaledWidth / 2,
          y: -scaledHeight / 2,
          scaleX: imageScale,
          scaleY: imageScale,
        });
      }
    }

    stage.batchDraw();
  }, [imageElement, stageRef, isFrameMode, frameState, onImageTransformChange]);

  // Recenter when image loads 
  useEffect(() => {
    if (imageElement) {
      const timer = setTimeout(() => {
        recenter();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [imageElement, recenter]);

  // Recenter when switching to/from frame mode
  useEffect(() => {
    if (imageElement && (activeTool === 'resize' || activeTool === 'background')) {
      const timer = setTimeout(() => {
        recenter();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeTool, imageElement, recenter]);

  // Drawing handlers
  const handleMouseDown = useCallback((e) => {
    if (!isCompositionMode || !activeLayerId || !onLayersChange) return;

    isDrawing.current = true;
    const stage = e.target.getStage();
    if (!stage) return;

    const pos = stage.getPointerPosition();
    if (!pos) return;

    const transform = stage.getAbsoluteTransform().copy().invert();
    const layerPos = transform.point(pos);

    const newLine = {
      points: [layerPos.x, layerPos.y],
      stroke: brushColor,
      strokeWidth: brushSize / stage.scaleX(),
    };

    onLayersChange(layers.map(layer => {
      if (layer.id === activeLayerId) {
        return { ...layer, lines: [...layer.lines, newLine] };
      }
      return layer;
    }));
  }, [isCompositionMode, activeLayerId, brushColor, brushSize, layers, onLayersChange]);

  const handleMouseMove = useCallback((e) => {
    if (!isDrawing.current || !isCompositionMode || !activeLayerId || !onLayerUpdate) return;

    const stage = e.target.getStage();
    if (!stage) return;

    const pos = stage.getPointerPosition();
    if (!pos) return;

    const transform = stage.getAbsoluteTransform().copy().invert();
    const layerPos = transform.point(pos);

    // Find current layer
    const currentLayer = layers.find(l => l.id === activeLayerId);
    if (!currentLayer || currentLayer.lines.length === 0) return;

    const lastLine = currentLayer.lines[currentLayer.lines.length - 1];
    const newPoints = lastLine.points.concat([layerPos.x, layerPos.y]);

    const newLines = [
      ...currentLayer.lines.slice(0, -1),
      { ...lastLine, points: newPoints }
    ];

    // Update without history
    onLayerUpdate(activeLayerId, { lines: newLines });
  }, [isCompositionMode, activeLayerId, layers, onLayerUpdate]);

  const handleMouseUp = useCallback(() => {
    isDrawing.current = false;
  }, []);

  const handleImageWheel = useCallback((e) => {
    e.evt.preventDefault();
    if (!onImageTransformChange) return;

    const scaleBy = 1.05;
    const node = e.target;
    const oldScale = node.scaleX();
    const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;

    onImageTransformChange({
      ...imageTransform,
      scaleX: newScale,
      scaleY: newScale,
    });
  }, [imageTransform, onImageTransformChange]);

  // Expose export methods
  useImperativeHandle(ref, () => ({
    recenter,
    getImageElement: () => imageElement,
    exportComposition: () => {
      if (!stageRef.current || !imageElement) return null;
      return new Promise((resolve, reject) => {
        const stage = stageRef.current;
        const tempLayer = new Konva.Layer();

        try {
          stage.add(tempLayer);

          // Use frameState dimensions for export
          const exportWidth = frameState.width;
          const exportHeight = frameState.height;

          // Add background filling the entire frame if set
          if (canvasBackgroundColor !== 'transparent') {
            const bgRect = new Konva.Rect({
              x: -imageElement.width / 2,
              y: -imageElement.height / 2,
              width: imageElement.width,
              height: imageElement.height,
              // fill is handled below
            });

            // Apply gradient to export bg
            const gradient = parseGradient(canvasBackgroundColor);
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');

            if (gradient.type === 'solid') {
              bgRect.fill(gradient.stops[0].color);
            } else {
              const konvaGradient = createKonvaGradient(context, gradient, exportWidth, exportHeight);
              bgRect.fill(konvaGradient);
            }

            tempLayer.add(bgRect);
          }

          const baseImage = new Konva.Image({
            image: imageElement,
            x: -imageElement.width / 2 + imageTransform.x,
            y: -imageElement.height / 2 + imageTransform.y,
            width: imageElement.width,
            height: imageElement.height,
            scaleX: imageTransform.scaleX,
            scaleY: imageTransform.scaleY,
            rotation: imageTransform.rotation
          });
          // Apply filters to export
          baseImage.cache();
          const filters = [];
          // Brightness & Exposure
          if (adjustments.brightness !== 0 || adjustments.exposure !== 0) {
            filters.push(Konva.Filters.Brighten);
            const totalBrightness = (adjustments.brightness + adjustments.exposure) / 100;
            const clamped = Math.max(-1, Math.min(1, totalBrightness));
            baseImage.brightness(clamped);
          }
          if (adjustments.contrast !== 0) { filters.push(Konva.Filters.Contrast); baseImage.contrast(adjustments.contrast); }
          if (adjustments.blur > 0) { filters.push(Konva.Filters.Blur); baseImage.blurRadius(adjustments.blur); }
          if (adjustments.saturation !== 0 || adjustments.hue !== 0) {
            filters.push(Konva.Filters.HSV);
            baseImage.saturation(adjustments.saturation / 100);
            baseImage.hue(adjustments.hue);
          }
          // Temperature
          if (adjustments.temperature !== 0) {
            filters.push(Konva.Filters.RGB);
            const temp = adjustments.temperature;
            baseImage.red(temp > 0 ? temp * 1.5 : temp);
            baseImage.blue(temp < 0 ? -temp * 1.5 : -temp);
            baseImage.green(0);
          }

          baseImage.filters(filters);

          tempLayer.add(baseImage);

          layers.forEach(layer => {
            layer.lines.forEach(line => {
              const konvaLine = new Konva.Line({
                points: line.points,
                stroke: line.stroke,
                strokeWidth: line.strokeWidth,
                tension: 0.5,
                lineCap: 'round',
                lineJoin: 'round',
                globalCompositeOperation: 'source-over',
                opacity: 0.7,
              });
              tempLayer.add(konvaLine);
            });
          });

          tempLayer.draw();

          requestAnimationFrame(() => {
            const scale = stage.scaleX();
            const stagePos = stage.position();

            // We want to export the area defined by frameState, centered at (0,0) in world space
            const worldX = -exportWidth / 2;
            const worldY = -exportHeight / 2;

            // Convert world rect to stage rect
            const stageX = stagePos.x + worldX * scale;
            const stageY = stagePos.y + worldY * scale;
            const stageW = exportWidth * scale;
            const stageH = exportHeight * scale;

            const dataURL = stage.toDataURL({
              x: stageX,
              y: stageY,
              width: stageW,
              height: stageH,
              pixelRatio: 2,
              mimeType: 'image/png',
            });

            tempLayer.destroyChildren();
            tempLayer.destroy();
            stage.draw();
            resolve(dataURL);
          });
        } catch (error) {
          tempLayer.destroyChildren();
          tempLayer.destroy();
          stage.draw();
          reject(error);
        }
      });
    },
    exportForOutpainting: () => {
      if (!stageRef.current || !imageElement || !frameState.isVisible) return null;

      const canvas = document.createElement('canvas');
      canvas.width = frameState.width;
      canvas.height = frameState.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      if (canvasBackgroundColor !== 'transparent') {
        const gradient = parseGradient(canvasBackgroundColor);
        if (gradient.type === 'solid') {
          ctx.fillStyle = gradient.stops[0].color;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          const nativeGradient = createKonvaGradient(ctx, gradient, canvas.width, canvas.height);
          ctx.fillStyle = nativeGradient;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      const imgX = frameState.width / 2 + imageTransform.x;
      const imgY = frameState.height / 2 + imageTransform.y;
      const imgW = imageElement.width * imageTransform.scaleX;
      const imgH = imageElement.height * imageTransform.scaleY;

      ctx.drawImage(imageElement, imgX, imgY, imgW, imgH);
      return canvas.toDataURL('image/png');
    },
    exportCurrentView: () => {
      if (!imageNodeRef.current) return null;
      return imageNodeRef.current.toDataURL({ pixelRatio: 2 });
    },
  }), [recenter, stageRef, imageElement, layers, frameState, imageTransform, canvasBackgroundColor, adjustments]);

  const { selectImage } = useImageSelection();

  if (!displayUrl && !isLoading) {
    const { setActiveImage } = useImageEditStore.getState();

    const handleOpenLibrary = () => {
      selectImage((croppedUrl) => {
        // Create a new task object with the cropped image
        setActiveImage({
          id: `cropped-${Date.now()}`,
          url: croppedUrl,
          asset_url: croppedUrl,
          status: 'completed',
          type: 'image'
        });
      });
    };

    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-neutral-200 dark:bg-neutral-800/50 flex items-center justify-center">
            <svg className="w-10 h-10 text-neutral-400 dark:text-neutral-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-text-primary mb-2">No Image Selected</h3>
          <p className="text-sm text-text-secondary mb-4">
            Select an image from the thumbnails above or choose from your library
          </p>
          <button
            onClick={handleOpenLibrary}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
          >
            <Library size={18} />
            <span>Select from Library</span>
          </button>
        </div>
      </div>
    );
  }

  if (loadStatus === 'loading' || isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-neutral-200 dark:bg-neutral-800/50 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-sm text-text-secondary">Loading image...</p>
        </div>
      </div>
    );
  }

  if (loadStatus === 'failed') {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-text-primary mb-2">Failed to Load Image</h3>
          <p className="text-sm text-text-secondary">
            The image could not be loaded. Please try selecting another image.
          </p>
        </div>
      </div>
    );
  }

  const modeLabel = activeTool ? MODE_LABELS[activeTool] : null;

  const cursorStyle = isCompositionMode
    ? { cursor: 'crosshair' }
    : {};

  return (
    <div className="w-full h-full relative" style={cursorStyle}>
      <SharedCanvas
        stageRef={stageRef}
        isDraggable={!isCompositionMode}
        isZoomEnabled={!isFrameMode && !isCompositionMode}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <Layer>
          <Group>
            {/* Background Color Rect for Transparency - stays fixed, image moves on top */}
            {hasTransparentBg && canvasBackgroundColor !== 'transparent' && (
              <Rect
                ref={bgRectRef}
                x={-imageElement.width / 2}
                y={-imageElement.height / 2}
                width={imageElement.width}
                height={imageElement.height}
                listening={false}
              />
            )}

            {isFrameMode ? (
              <ResizableFrame
                shapeProps={frameState}
                isSelected={isFrameMode}
                onTransformEnd={(attrs) => onFrameStateChange && onFrameStateChange(attrs)}
                imageElement={imageElement}
                imageTransform={imageTransform}
                onImageTransform={onImageTransformChange}
                onImageWheel={handleImageWheel}
                fillColor={activeTool === 'background' ? canvasBackgroundColor : undefined}
              />
            ) : (
              imageElement && (
                <KonvaImage
                  ref={imageNodeRef}
                  image={imageElement}
                  x={-imageElement.width / 2 + imageTransform.x}
                  y={-imageElement.height / 2 + imageTransform.y}
                  width={imageElement.width}
                  height={imageElement.height}
                  scaleX={imageTransform.scaleX}
                  scaleY={imageTransform.scaleY}
                  rotation={imageTransform.rotation}
                  draggable={!isCompositionMode}
                  onDragEnd={(e) => {
                    if (!onImageTransformChange) return;
                    // Calculate delta from the initial centered position
                    const initialX = -imageElement.width / 2;
                    const initialY = -imageElement.height / 2;
                    onImageTransformChange({
                      ...imageTransform,
                      x: e.target.x() - initialX,
                      y: e.target.y() - initialY,
                    });
                  }}
                />
              )
            )}
          </Group>
        </Layer>

        {/* Drawing Layer */}
        {isCompositionMode && (
          <Layer>
            {layers.map(layer =>
              layer.isVisible && layer.lines.map((line, i) => (
                <Line
                  key={`${layer.id}-line-${i}`}
                  points={line.points}
                  stroke={line.stroke}
                  strokeWidth={line.strokeWidth}
                  tension={0.5}
                  lineCap="round"
                  lineJoin="round"
                  globalCompositeOperation="source-over"
                  opacity={0.7}
                />
              ))
            )}
          </Layer>
        )}
      </SharedCanvas>

      {/* Mode Indicator */}
      {modeLabel && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-primary-600/75 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg flex items-center gap-2 z-10">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          {modeLabel}
        </div>
      )}
    </div>
  );
};

export const ImageCanvasCore = forwardRef(ImageCanvasCoreComponent);
