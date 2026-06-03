import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useShallow } from 'zustand/react/shallow';
import { ImageCanvasCore } from './ImageCanvasCore';

const ImageCanvasComponent = ({ stageRef }, ref) => {
  const {
    activeImage,
    activeTool,
    layers,
    setLayers,
    activeLayerId,
    brushSize,
    brushColor,
    frameState,
    setFrameState,
    imageTransform,
    setImageTransform,
    canvasBackgroundColor,
    adjustments,
    backgroundState
  } = useImageEditStore(useShallow((state) => ({
    activeImage: state.activeImage,
    activeTool: state.activeTool,
    layers: state.layers,
    setLayers: state.setLayers,
    activeLayerId: state.activeLayerId,
    brushSize: state.brushSize,
    brushColor: state.brushColor,
    frameState: state.frameState,
    setFrameState: state.setFrameState,
    imageTransform: state.imageTransform,
    setImageTransform: state.setImageTransform,
    canvasBackgroundColor: state.canvasBackgroundColor,
    adjustments: state.adjustments,
    backgroundState: state.backgroundState
  })));

  const { displayUrl: originalDisplayUrl, isLoading: imageIsLoading } = useMediaUrl({
    ...activeImage,
    status: activeImage?.status || 'completed'
  });
  const displayUrl = backgroundState.transparentUrl || originalDisplayUrl;

  const coreRef = useRef(null);

  // Expose methods from Core
  useImperativeHandle(ref, () => ({
    recenter: () => coreRef.current?.recenter(),
    getImageElement: () => coreRef.current?.getImageElement(),
    exportComposition: () => coreRef.current?.exportComposition(),
    exportForOutpainting: () => coreRef.current?.exportForOutpainting(),
    exportCurrentView: () => coreRef.current?.exportCurrentView(),
  }));

  const handleLayerUpdate = (id, updates) => {
    useImageEditStore.getState().updateLayerNoHistory(id, updates);
  };

  return (
    <ImageCanvasCore
      ref={coreRef}
      stageRef={stageRef}
      displayUrl={displayUrl}
      isLoading={imageIsLoading}
      activeTool={activeTool}
      layers={layers}
      onLayersChange={setLayers}
      onLayerUpdate={handleLayerUpdate}
      activeLayerId={activeLayerId}
      brushSize={brushSize}
      brushColor={brushColor}
      frameState={frameState}
      onFrameStateChange={setFrameState}
      imageTransform={imageTransform}
      onImageTransformChange={setImageTransform}
      canvasBackgroundColor={canvasBackgroundColor}
      adjustments={adjustments}
      hasTransparentBg={!!backgroundState.transparentUrl}
    />
  );
};

export const ImageCanvas = forwardRef(ImageCanvasComponent);
