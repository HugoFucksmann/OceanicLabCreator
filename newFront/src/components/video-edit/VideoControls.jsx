import React from 'react';
import { Play, Pause, Scissors, ArrowRightFromLine, Download } from 'lucide-react';

export const VideoControls = ({
  isPlaying,
  currentTime,
  duration,
  trimStart,
  trimEnd,
  togglePlayPause,
  seekVideo,
  handleCutVideo,
  handleOpenExtendModal,
  handleDownloadVideo,
}) => {
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const hasTrimmed = trimStart > 0 || trimEnd < duration;

  return (
    <div className="flex items-center justify-between gap-4 mt-3">
      {/* Play/Pause */}
      <div className="flex items-center gap-3">
        <button
          onClick={togglePlayPause}
          className="p-2 bg-primary-500 hover:bg-primary-600 rounded-full transition-colors"
        >
          {isPlaying ? <Pause size={20} className="text-white" /> : <Play size={20} className="text-white" />}
        </button>

        <span className="text-sm font-mono text-white">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        {hasTrimmed && (
          <button
            onClick={handleCutVideo}
            className="flex items-center gap-2 px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 rounded-md text-sm text-white transition-colors"
            title="Cut video to trimmed section"
          >
            <Scissors size={14} />
            <span className="hidden sm:inline">Cut</span>
          </button>
        )}

        <button
          onClick={handleOpenExtendModal}
          className="flex items-center gap-2 px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 rounded-md text-sm text-white transition-colors"
          title="Extend video"
        >
          <ArrowRightFromLine size={14} />
          <span className="hidden sm:inline">Extend</span>
        </button>

        <button
          onClick={handleDownloadVideo}
          className="flex items-center gap-2 px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 rounded-md text-sm text-white transition-colors"
          title="Download video"
        >
          <Download size={14} />
          <span className="hidden sm:inline">Download</span>
        </button>
      </div>
    </div>
  );
};
