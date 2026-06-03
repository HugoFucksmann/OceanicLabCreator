import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useModelsStore } from '../../store/useModelsStore';
import { ToolPageHeader } from '../../components/layout/ToolPageHeader';
import { SelectionActionsBar } from '../../components/SelectionActionsBar';
import { ImageCanvas } from '../../components/image-edit/ImageCanvas';
import { ImageThumbnails } from '../../components/image-edit/ImageThumbnails';
import { ModernInputBar } from '../../components/image-edit/ModernInputBar';
import { ExtraInputsPanel } from '../../components/image-edit/ExtraInputsPanel';
import { BrushPanel } from '../../components/image-edit/BrushPanel';
import { ResizePanel } from '../../components/image-edit/ResizePanel';
import { BackgroundPanel } from '../../components/image-edit/BackgroundPanel';
import { AdjustPanel } from '../../components/image-edit/AdjustPanel';
import { CanvasControls } from '../../components/image-edit/CanvasControls';
import { ImageSettingsModal } from '../../components/image-edit/ImageSettingsModal';
import { useLibraryQuery } from '../../hooks/useLibraryQuery';
import { useImageEdit } from '../../hooks/image-edit/useImageEdit';

const ImageEditPage = () => {
  const {
    activeImage,
    sessionHistory,
    inputImages,
    activeTool,
    isGenerating,
    setSessionHistory,
    setActiveImage,
    setActiveTool,
    setIsGenerating
  } = useImageEditStore();

  const { models } = useModelsStore();
  const [showImageSettings, setShowImageSettings] = useState(false);

  const canvasRef = useRef(null);
  const stageRef = useRef(null);

  // Use the image edit hook for API integration
  const { handleGenerate, cost } = useImageEdit(canvasRef);

  // Task synchronization is now handled globally in MainLayout

  // Recenter handler
  const handleRecenter = useCallback(() => {
    if (canvasRef.current?.recenter) {
      canvasRef.current.recenter();
    }
  }, []);

  // Fetch initial history from library (últimas 12 imágenes del editor)
  const { tasks, isLoading } = useLibraryQuery({
    filterModelFamily: ['imagen', 'gemini'],
    filterToolId: 'image-editor-v1',
    sortBy: 'created_at',
    order: 'desc',
    limit: 12,
  });

  useEffect(() => {
    if (tasks && tasks.length > 0) {
      // Limitar a las últimas 20 para evitar problemas de rendimiento
      const limitedHistory = tasks.slice(0, 20);
      setSessionHistory(limitedHistory);
      // Don't auto-select first image - let user choose
    }
  }, [tasks, setSessionHistory]);

  // Auto-select default model
  useEffect(() => {
    const { generationParams, setGenerationParams } = useImageEditStore.getState();
    if (!generationParams.modelId && models.length > 0) {
      const geminiModel = models.find(m => m.family === 'gemini');
      if (geminiModel) {
        setGenerationParams({ modelId: geminiModel.id });
      }
    }
  }, [models]);

  // Handle background composition (export image with background locally)
  const handleBackgroundComposition = useCallback(async () => {
    if (!canvasRef.current || !activeImage) return;

    try {
      // Export the composition (image with background color)
      const composedImageData = await canvasRef.current.exportComposition();

      if (!composedImageData) {
        console.error('Failed to export composed image');
        return;
      }

      // Convert dataURL to blob
      const response = await fetch(composedImageData);
      const blob = await response.blob();

      // Create a new task object to represent the composed image
      const composedTask = {
        id: `composed-${Date.now()}`,
        created_at: new Date().toISOString(),
        status: 'completed',
        model_family: 'local',
        model_id: 'background-composition',
        prompt: 'Background composition',
        file_blob: blob,
        type: 'image'
      };

      // Set as active image
      setActiveImage(composedTask);

      // Add to history
      const { sessionHistory } = useImageEditStore.getState();
      const existsInHistory = sessionHistory.some(task => task.id === composedTask.id);
      if (!existsInHistory) {
        setSessionHistory([composedTask, ...sessionHistory].slice(0, 20));
      }

      // Close the background tool
      setActiveTool(null);

      console.log('[ImageEdit] Background composition created locally');
    } catch (error) {
      console.error('[ImageEdit] Failed to create background composition:', error);
    }
  }, [canvasRef, activeImage, setActiveImage, setSessionHistory, setActiveTool]);

  return (
    // 1. Contenedor principal: Usa el fondo de la app definido en tu CSS global
    <div className="h-full flex flex-col bg-background-primary relative">
      <ImageSettingsModal
        isOpen={showImageSettings}
        onClose={() => setShowImageSettings(false)}
        models={models}
      />

      <SelectionActionsBar />
      <ToolPageHeader showViewSwitcher={false} />

      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Thumbnails Area */}
        {sessionHistory && sessionHistory.length > 0 && <ImageThumbnails />}

        {/* 
           2. CANVAS AREA: 
           - Eliminé 'bg-neutral-900/20'.
           - Ahora es transparente, heredando el 'bg-background-primary' del padre.
           - Si quieres diferenciar el área de trabajo del resto, usa un patrón de puntos o cuadrícula en el componente Canvas, no un color sólido aquí.
        */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <ImageCanvas ref={canvasRef} stageRef={stageRef} />
          {activeImage && (
            <CanvasControls stageRef={stageRef} onCenter={handleRecenter} />
          )}
        </div>

        {/* Tool Panels */}
        {activeTool === 'composition' && <BrushPanel />}
        {activeTool === 'resize' && <ResizePanel onClose={() => setActiveTool(null)} />}
        {activeTool === 'background' && (
          <BackgroundPanel
            onClose={() => setActiveTool(null)}
            canvasRef={canvasRef}
            onConfirm={handleBackgroundComposition}
          />
        )}
        {activeTool === 'adjust' && <AdjustPanel onClose={() => setActiveTool(null)} />}

        {/* 
           3. BOTTOM CONTROLS (Degradado):
           - Este es el que genera el efecto de desvanecimiento hacia arriba.
           - Al usar 'from-background-primary', ahora coincidirá perfectamente con el fondo general de la app.
           - Agregué 'pointer-events-none' al contenedor padre y 'pointer-events-auto' a los hijos para que el degradado no bloquee clics en el canvas si cubre algo.
        */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none pt-12 pb-6 bg-gradient-to-t from-background-primary via-background-primary/95 to-transparent">
          <div className="max-w-4xl mx-auto w-full px-4 pointer-events-auto">
            {activeImage && (
              <div className="mb-2">
                <ExtraInputsPanel />
              </div>
            )}
            <div>
              <ModernInputBar onSend={handleGenerate} onRecenter={handleRecenter} onOpenSettings={() => setShowImageSettings(true)} cost={cost} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageEditPage;