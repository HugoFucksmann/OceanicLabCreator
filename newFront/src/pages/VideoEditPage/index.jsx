import React, { useRef, useCallback, useState, useEffect } from 'react';
import { useVideoEditStore } from '../../store/useVideoEditStore';
import { useCropperStore } from '../../store/useCropperStore';
import { useModelsStore } from '../../store/useModelsStore';
import { ToolPageHeader } from '../../components/layout/ToolPageHeader';
import { SelectionActionsBar } from '../../components/SelectionActionsBar';
import { VideoPlayer } from '../../components/video-edit/VideoPlayer';
import { ControlPanel } from '../../components/video-edit/ControlPanel';
import { VideoThumbnails } from '../../components/video-edit/VideoThumbnails';
import { SettingsModal } from '../../components/video-edit/SettingsModal';
import { ExtendModal } from '../../components/video-edit/ExtendModal';
import { ResultSelectionModal } from '../../components/video-edit/ResultSelectionModal';
import { VideoCanvasControls } from '../../components/video-edit/VideoCanvasControls';
import { useVideoPlayer } from '../../hooks/video-edit/useVideoPlayer';
import { useTimeline } from '../../hooks/video-edit/useTimeline';
import { useVideoProcessor } from '../../hooks/video-edit/useVideoProcessor';
import { useVideoZoom } from '../../hooks/video-edit/useVideoZoom';
import { useTaskCreation } from '../../hooks/useTaskCreation';
import { useImageSelection } from '../../hooks/useImageSelection';
import { useUIStore } from '../../store/useUIStore';
import { toast } from 'react-hot-toast';

import { db } from '../../db';
import { useLiveQuery } from 'dexie-react-hooks';

const VideoEditPage = () => {
  const videoRef = useRef(null);
  const videoPlayerRef = useRef(null);
  const videoContainerRef = useRef(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [lastFrameForExtend, setLastFrameForExtend] = useState(null);

  // Track current generation task
  const [currentTaskId, setCurrentTaskId] = useState(null);

  // Store selectors - individual to prevent re-render issues
  const videoUrl = useVideoEditStore((state) => state.videoUrl);
  const videoFile = useVideoEditStore((state) => state.videoFile);
  const isGenerating = useVideoEditStore((state) => state.isGenerating);
  const generationParams = useVideoEditStore((state) => state.generationParams);
  const showResultModal = useVideoEditStore((state) => state.showResultModal);
  const newResults = useVideoEditStore((state) => state.newResults);

  const setVideo = useVideoEditStore((state) => state.setVideo);
  const setGenerationParams = useVideoEditStore((state) => state.setGenerationParams);
  const setShowResultModal = useVideoEditStore((state) => state.setShowResultModal);
  const addReferenceImage = useVideoEditStore((state) => state.addReferenceImage);
  const setIsGenerating = useVideoEditStore((state) => state.setIsGenerating);
  const setIsPlaying = useVideoEditStore((state) => state.setIsPlaying);

  const { openLibrarySelector } = useUIStore();
  const { cutVideo, extractLastFrame, isProcessing, progress } = useVideoProcessor();
  const { createTask } = useTaskCreation();
  const { startCropping } = useCropperStore();
  const { selectImage } = useImageSelection();
  const { models } = useModelsStore();
  const veoModels = models.filter(m => m.family === 'veo');

  // Monitor the current task for completion
  const currentTask = useLiveQuery(
    async () => {
      if (!currentTaskId) return null;
      return await db.tasks.get(currentTaskId);
    },
    [currentTaskId],
    null
  );

  // Handle task completion
  useEffect(() => {
    if (!currentTask || !currentTaskId) return;

    console.log(`[VideoEdit] Task ${currentTaskId} status: ${currentTask.status}`);

    if (currentTask.status === 'completed') {
      console.log('[VideoEdit] Task completed, updating video');

      // Update video with new result
      const newVideoUrl = currentTask.asset_url || currentTask.results?.video_url || currentTask.results?.url;
      if (newVideoUrl) {
        setVideo(newVideoUrl, null);
        toast.success('Video extended successfully!');
      }

      setIsGenerating(false);
      setCurrentTaskId(null);
    } else if (currentTask.status === 'failed') {
      console.error('[VideoEdit] Task failed');
      toast.error('Video extension failed');
      setIsGenerating(false);
      setCurrentTaskId(null);
    }
  }, [currentTask?.id, currentTask?.status, currentTaskId, setVideo, setIsGenerating]);

  // Auto-select default model
  useEffect(() => {
    if (!generationParams.modelId && veoModels.length > 0) {
      // Prefer 'veo-2' or similar if available, otherwise first one
      const defaultModel = veoModels.find(m => m.id.includes('veo-2')) || veoModels[0];
      setGenerationParams({ modelId: defaultModel.id });
    }
  }, [veoModels, generationParams.modelId, setGenerationParams]);

  // Video player hook
  const videoPlayerHook = useVideoPlayer(videoRef, videoUrl);

  // Store setIsPlaying in ref to avoid dependency issues
  const setIsPlayingRef = useRef(setIsPlaying);
  useEffect(() => {
    setIsPlayingRef.current = setIsPlaying;
  }, [setIsPlaying]);

  // Sync isPlaying state to store
  useEffect(() => {
    setIsPlayingRef.current(videoPlayerHook.isPlaying);
  }, [videoPlayerHook.isPlaying]);

  // Timeline hook
  const timelineHook = useTimeline(
    videoPlayerHook.duration,
    videoPlayerHook.seekVideo
  );

  // Handle video upload
  const handleVideoUpload = useCallback((url, file) => {
    setVideo(url, file);
  }, [setVideo]);

  // Handle video click (play/pause)
  const handleVideoClick = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlayingRef.current(true);
      } else {
        videoRef.current.pause();
        setIsPlayingRef.current(false);
      }
    }
  }, []);

  // Handle video metadata loaded
  const handleVideoMetadata = useCallback(() => {
    if (videoRef.current) {
      const videoDuration = videoRef.current.duration;
      timelineHook.setTrimEnd(videoDuration);
    }
  }, [timelineHook]);

  // Handle time update
  const handleTimeUpdate = useCallback(() => {
    // Any custom time update logic
  }, []);

  // Zoom functionality
  const { handleZoom, resetZoom } = useVideoZoom(videoPlayerRef);

  const handleZoomIn = useCallback(() => {
    handleZoom({ direction: 'in' });
  }, [handleZoom]);

  const handleZoomOut = useCallback(() => {
    handleZoom({ direction: 'out' });
  }, [handleZoom]);

  const handleCenter = useCallback(() => {
    resetZoom();
    // Reset video position
    if (videoPlayerRef.current?.resetPosition) {
      videoPlayerRef.current.resetPosition();
    }
  }, [resetZoom]);

  // Handle wheel zoom
  const handleWheel = useCallback((e) => {
    if (e.cancelable) {
      e.preventDefault();
    }
    const direction = e.deltaY < 0 ? 'in' : 'out';
    handleZoom({ direction });
  }, [handleZoom]);

  // Handle cut video
  const handleCutVideo = useCallback(async () => {
    if (!videoFile || !videoRef.current) return;
    const newDuration = timelineHook.trimEnd - timelineHook.trimStart;
    if (newDuration <= 0) return;

    try {
      const cutFile = await cutVideo(videoFile, timelineHook.trimStart, timelineHook.trimEnd);
      const url = URL.createObjectURL(cutFile);
      setVideo(url, cutFile);

      // Reset trim range
      timelineHook.setTrimStart(0);
      timelineHook.setTrimEnd(videoRef.current.duration);
    } catch (error) {
      console.error('Error cutting video:', error);
      toast.error('Failed to cut video: ' + error.message);
    }
  }, [videoFile, timelineHook, cutVideo, setVideo]);

  // Handle extend modal open
  const handleOpenExtendModal = useCallback(async () => {
    if (!videoFile) return;

    try {
      const frameFile = await extractLastFrame(videoFile);
      const frameUrl = URL.createObjectURL(frameFile);
      setLastFrameForExtend(frameUrl);
      setShowExtendModal(true);
    } catch (error) {
      console.error('Error extracting last frame:', error);
      alert('Failed to extract last frame: ' + error.message);
    }
  }, [videoFile, extractLastFrame]);

  // Handle extend
  const handleExtend = useCallback(async (payload) => {
    if (!lastFrameForExtend || !generationParams.modelId) {
      toast.error('Missing last frame or model ID');
      return;
    }

    setIsGenerating(true);
    try {
      // Convert blob URL to File
      const response = await fetch(lastFrameForExtend);
      const blob = await response.blob();
      const file = new File([blob], "last_frame.png", { type: "image/png" });

      const taskId = await createTask({
        modelId: generationParams.modelId,
        prompt: `Extend video for ${payload.duration} seconds`, // Or use a specific prompt for extension
        userParameters: {
          ...generationParams,
          duration: payload.duration,
          mode: 'extend', // Custom parameter to indicate extension
        },
        file: file
      });

      setCurrentTaskId(taskId);
      setShowExtendModal(false);
      toast.success('Extension task started! Please wait...');
    } catch (error) {
      console.error('Extension failed:', error);
      toast.error('Failed to start extension: ' + error.message);
      setIsGenerating(false); // Only stop if start failed
    }
  }, [lastFrameForExtend, generationParams, createTask, setIsGenerating, setCurrentTaskId]);

  // Handle download
  const handleDownloadVideo = useCallback(() => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `video_${Date.now()}.mp4`;
    a.click();
  }, [videoUrl]);

  // Handle add reference image - Use centralized flow with crop
  const handleAddReference = useCallback(() => {
    selectImage((croppedUrl) => {
      addReferenceImage({
        id: Date.now().toString(),
        url: croppedUrl,
        asset_url: croppedUrl,
        status: 'completed',
        file_blob: null,
        type: 'image',
      });
    });
  }, [selectImage, addReferenceImage]);

  // Handle result selection
  const handleSelectResult = useCallback((result) => {
    setVideo(result.asset_url || result.url, null);
    setShowResultModal(false);
  }, [setVideo, setShowResultModal]);

  // Cleanup blob URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
      if (lastFrameForExtend && lastFrameForExtend.startsWith('blob:')) {
        URL.revokeObjectURL(lastFrameForExtend);
      }
    };
  }, [videoUrl, lastFrameForExtend]);

  return (
    <div className="h-full flex flex-col bg-background-primary">
      <SelectionActionsBar />
      <ToolPageHeader showViewSwitcher={false} />

      {/* Loading Overlay */}
      {isGenerating && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 pointer-events-auto flex items-center justify-center">
          <div className="text-white font-semibold">Generating...</div>
        </div>
      )}

      {/* FFmpeg Processing Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 flex items-center justify-center">
          <div className="bg-background-secondary border border-white/10 rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-white font-semibold mb-4">Processing Video...</h3>
            <div className="w-full bg-neutral-700 rounded-full h-2 overflow-hidden mb-2">
              <div
                className="h-full bg-primary-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-sm text-neutral-400 text-center">{progress}%</p>
          </div>
        </div>
      )}

      {/* Modals */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        resolution={generationParams.resolution}
        setResolution={(val) => setGenerationParams({ resolution: val })}
        aspectRatio={generationParams.aspectRatio}
        setAspectRatio={(val) => setGenerationParams({ aspectRatio: val })}
        duration={generationParams.duration}
        setDuration={(val) => setGenerationParams({ duration: val })}
        videoCount={generationParams.videoCount}
        setVideoCount={(val) => setGenerationParams({ videoCount: val })}
        model={generationParams.modelId}
        setModel={(val) => setGenerationParams({ modelId: val })}
        veoModels={veoModels}
      />

      <ExtendModal
        isOpen={showExtendModal}
        onClose={() => setShowExtendModal(false)}
        onExtend={handleExtend}
        lastFrameDataUrl={lastFrameForExtend}
        duration={generationParams.duration}
      />

      <ResultSelectionModal
        isOpen={showResultModal}
        results={newResults}
        onSelect={handleSelectResult}
        onClose={() => setShowResultModal(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Thumbnails - Auto-hide */}
        <VideoThumbnails />

        {/* Main Video Player - with padding to avoid overlap with controls */}
        <div ref={videoContainerRef} className="absolute inset-0 pb-32 flex items-center justify-center">
          <VideoPlayer
            ref={videoPlayerRef}
            videoRef={videoRef}
            videoUrl={videoUrl}
            onLoadedMetadata={handleVideoMetadata}
            onTimeUpdate={handleTimeUpdate}
            onVideoUpload={handleVideoUpload}
            onVideoClick={handleVideoClick}
            onWheel={handleWheel}
          />
          {videoUrl && (
            <VideoCanvasControls
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onCenter={handleCenter}
            />
          )}
        </div>

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none">
          <div className="max-w-5xl mx-auto w-full px-2 sm:px-4 pb-4 sm:pb-6 pointer-events-auto">
            <ControlPanel
              videoPlayerHook={videoPlayerHook}
              timelineHook={timelineHook}
              handleCutVideo={handleCutVideo}
              handleOpenExtendModal={handleOpenExtendModal}
              setShowSettings={setShowSettings}
              handleDownloadVideo={handleDownloadVideo}
              onAddReference={handleAddReference}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoEditPage;
