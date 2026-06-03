import React, { useState } from 'react';
import { useVideoEditStore } from '../../store/useVideoEditStore';
import { EditInputBar } from '../ui/EditInputBar';
import { Timeline } from './Timeline';
import { VideoControls } from './VideoControls';
import { ToolSelector } from './ToolSelector';
import { ReferenceThumbnails } from './ReferenceThumbnails';
import { useTaskCreation } from '../../hooks/useTaskCreation';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useModelsStore } from '../../store/useModelsStore';
import { usePreGenerationCheck } from '../../hooks/usePreGenerationCheck';
import { Zap } from 'lucide-react';

export const ControlPanel = ({
  videoPlayerHook,
  timelineHook,
  handleCutVideo,
  handleOpenExtendModal,
  setShowSettings,
  handleDownloadVideo,
  onAddReference,
}) => {
  const { t } = useTranslation('videoEdit');
  // Optimize store selectors
  const selectedTool = useVideoEditStore((state) => state.selectedTool);
  const setSelectedTool = useVideoEditStore((state) => state.setSelectedTool);
  const isGenerating = useVideoEditStore((state) => state.isGenerating);
  const setIsGenerating = useVideoEditStore((state) => state.setIsGenerating);
  const videoFile = useVideoEditStore((state) => state.videoFile);
  const referenceImages = useVideoEditStore((state) => state.referenceImages);
  const removeReferenceImage = useVideoEditStore((state) => state.removeReferenceImage);
  const generationParams = useVideoEditStore((state) => state.generationParams);

  const { createTask } = useTaskCreation();
  const { models } = useModelsStore();
  const { canGenerate: checkCredits } = usePreGenerationCheck();

  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

  // Calculate cost
  const selectedModel = models.find(m => m.id === generationParams.modelId);
  const cost = selectedModel?.cost || 0;

  const handleGenerate = async (prompt) => {
    if (!prompt.trim()) return;
    if (!generationParams.modelId) {
      toast.error(t('messages.selectModel'));
      setShowSettings(true);
      return;
    }

    // Check credits
    if (!checkCredits(cost)) return;

    setIsGenerating(true);
    try {
      let file = null;
      if (referenceImages.length > 0) {
        // Convert first reference image blob URL to File object
        const response = await fetch(referenceImages[0].url);
        const blob = await response.blob();
        file = new File([blob], "reference_image.png", { type: "image/png" });
      }

      await createTask({
        modelId: generationParams.modelId,
        prompt,
        userParameters: {
          ...generationParams,
          tool: selectedTool,
        },
        file: file
      });

      toast.success(t('messages.taskStarted'));
    } catch (error) {
      console.error('Generation failed:', error);
      toast.error(t('messages.generationFailed', { error: error.message }));
    } finally {
      setIsGenerating(false);
    }
  };

  const placeholderText =
    selectedTool === 'text'
      ? t('input.placeholders.text')
      : selectedTool === 'images'
        ? t('input.placeholders.images')
        : t('input.placeholders.ingredients');

  const needsReferences = selectedTool === 'images' || selectedTool === 'ingredients';
  const canGenerate = !needsReferences || referenceImages.length > 0;

  const configSummary = `${generationParams.resolution} • ${generationParams.duration}s • ${generationParams.videoCount}x`;

  return (
    <EditInputBar
      onSend={handleGenerate}
      onOpenSettings={() => setShowSettings(true)}
      isGenerating={isGenerating}
      placeholder={placeholderText}
      loadingMessage={t('input.generating')}
      canSend={canGenerate}
      showSettings={true}
      topRightSlot={
        <div className="flex items-center gap-3">
          <span className="hidden md:block text-xs font-medium text-neutral-400 select-none">
            {configSummary}
          </span>
          <div className="flex items-center gap-1 text-xs font-semibold text-text-secondary border-l border-white/10 pl-3">
            <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
            <span className="text-neutral-300">{cost}</span>
          </div>
        </div>
      }
      topLeftSlot={
        <div className="flex flex-col items-start gap-2 w-full">
          <ToolSelector
            selectedTool={selectedTool}
            setSelectedTool={setSelectedTool}
          />

          {needsReferences && (
            <ReferenceThumbnails
              images={referenceImages}
              selectedTool={selectedTool}
              onRemove={removeReferenceImage}
              onAdd={onAddReference}
            />
          )}
        </div>
      }
      collapsibleContent={
        videoFile && (
          <div className="px-3 sm:px-4 pt-3 pb-2 space-y-3">
            <Timeline
              duration={videoPlayerHook.duration}
              currentTime={videoPlayerHook.currentTime}
              trimStart={timelineHook.trimStart}
              trimEnd={timelineHook.trimEnd}
              timelineRef={timelineHook.timelineRef}
              onTimelineClick={timelineHook.handleTimelineClick}
              onMouseDownTrimStart={timelineHook.handleMouseDownTrimStart}
              onMouseDownTrimEnd={timelineHook.handleMouseDownTrimEnd}
            />
            <VideoControls
              isPlaying={videoPlayerHook.isPlaying}
              currentTime={videoPlayerHook.currentTime}
              duration={videoPlayerHook.duration}
              trimStart={timelineHook.trimStart}
              trimEnd={timelineHook.trimEnd}
              togglePlayPause={videoPlayerHook.togglePlayPause}
              seekVideo={videoPlayerHook.seekVideo}
              handleCutVideo={handleCutVideo}
              handleOpenExtendModal={handleOpenExtendModal}
              handleDownloadVideo={handleDownloadVideo}
            />
          </div>
        )
      }
      isCollapsed={isPanelCollapsed}
      onToggleCollapse={videoFile ? () => setIsPanelCollapsed(!isPanelCollapsed) : undefined}
    />
  );
};
