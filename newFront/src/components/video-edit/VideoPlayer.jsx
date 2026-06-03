import React, { useState, useImperativeHandle, forwardRef } from 'react';
import { Upload, Library } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useVideoEditStore } from '../../store/useVideoEditStore';

const VideoPlayerComponent = ({
  videoRef,
  videoUrl,
  onLoadedMetadata,
  onTimeUpdate,
  onVideoClick,
  onWheel
}, ref) => {
  const [isDragging, setIsDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);

  const { openLibrarySelector } = useUIStore();
  const setVideo = useVideoEditStore((state) => state.setVideo);

  // Expose methods
  useImperativeHandle(ref, () => ({
    resetPosition: () => setPosition({ x: 0, y: 0 }),
    setScale: (newScale) => setScale(newScale),
    getScale: () => scale,
    resetScale: () => setScale(1)
  }));

  const handleLibrarySelect = () => {
    openLibrarySelector({
      filter: 'video',
      onSelect: (item) => {
        const videoUrl = item.url || item.asset_url;
        setVideo(videoUrl, item.file || null);
      },
    });
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // Only left click
    setIsDragging(true);
    setHasDragged(false);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
    e.preventDefault();
    e.stopPropagation();
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;

    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;

    // Check if actually dragged (moved more than 3px)
    if (Math.abs(newX - position.x) > 3 || Math.abs(newY - position.y) > 3) {
      setHasDragged(true);
    }

    setPosition({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleClick = (e) => {
    // Only trigger click if not dragged
    if (!hasDragged) {
      onVideoClick?.();
    }
    setHasDragged(false);
  };

  return (
    <div
      className="relative w-full h-full flex items-center justify-center"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {!videoUrl ? (
        <div className="text-center max-w-md px-4">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-neutral-200 dark:bg-neutral-800/50 flex items-center justify-center">
            <Upload size={40} className="text-neutral-400 dark:text-neutral-600" />
          </div>
          <h3 className="text-xl font-semibold text-text-primary mb-2">No Video Selected</h3>
          <p className="text-sm text-text-secondary mb-6">
            Select a video from your library or upload one to start editing
          </p>

          <button
            onClick={handleLibrarySelect}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-2"
          >
            <Library size={20} />
            Select Video
          </button>

          <p className="text-xs text-text-tertiary mt-4">
            Supported formats: MP4, MOV, WEBM, AVI (max 500MB)
          </p>
        </div>
      ) : (
        <video
          ref={videoRef}
          src={videoUrl}
          className="max-w-full max-h-full object-contain select-none"
          style={{
            transformOrigin: 'center center',
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            cursor: isDragging ? 'grabbing' : 'grab',
            transition: isDragging ? 'none' : 'transform 0.2s'
          }}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onClick={handleClick}
          onMouseDown={handleMouseDown}
          onWheel={onWheel}
          draggable={false}
        />
      )}
    </div>
  );
};

export const VideoPlayer = forwardRef(VideoPlayerComponent);
