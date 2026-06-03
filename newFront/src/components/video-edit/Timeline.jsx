import React from 'react';

export const Timeline = React.memo(({
  timelineRef,
  duration,
  currentTime,
  trimStart,
  trimEnd,
  onTimelineClick,
  onMouseDownTrimStart,
  onMouseDownTrimEnd,
}) => {
  const formatTime = (time) => {
    if (!isFinite(time) || isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const isValidDuration = duration > 0 && isFinite(duration);
  const currentPercent = isValidDuration ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const trimStartPercent = isValidDuration ? Math.min(100, Math.max(0, (trimStart / duration) * 100)) : 0;
  const trimEndPercent = isValidDuration ? Math.min(100, Math.max(0, (trimEnd / duration) * 100)) : 100;

  return (
    <div className="w-full">
      {/* Timeline Bar */}
      <div
        ref={timelineRef}
        className="relative w-full h-12 bg-neutral-800 rounded-lg cursor-pointer overflow-visible border border-white/10"
        onClick={onTimelineClick}
      >
        {/* Trimmed Region (darker) - pointer-events-none so clicks pass through */}
        <div className="absolute inset-0 bg-neutral-900 pointer-events-none" />

        {/* Active Region (lighter) - pointer-events-none so clicks pass through */}
        {isValidDuration && (
          <div
            className="absolute top-0 bottom-0 bg-neutral-700 pointer-events-none"
            style={{
              left: `${trimStartPercent}%`,
              right: `${100 - trimEndPercent}%`,
            }}
          />
        )}

        {/* Current Time Indicator - pointer-events-none so clicks pass through */}
        {isValidDuration && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-primary-500 z-10 transition-all duration-100 pointer-events-none"
            style={{ left: `${currentPercent}%` }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-3 h-3 bg-primary-500 rounded-full shadow-lg shadow-primary-500/50" />
          </div>
        )}

        {/* Trim Start Handle - has pointer events */}
        {isValidDuration && (
          <div
            className="absolute top-0 bottom-0 w-3 bg-cyan-500 cursor-ew-resize z-20 hover:w-4 transition-all group pointer-events-auto"
            style={{ left: `${trimStartPercent}%`, transform: 'translateX(-50%)' }}
            onMouseDown={(e) => {
              e.stopPropagation();
              onMouseDownTrimStart(e);
            }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-10 bg-cyan-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity shadow-lg flex items-center justify-center pointer-events-none">
              <div className="w-1 h-6 bg-white/50 rounded-full" />
            </div>
          </div>
        )}

        {/* Trim End Handle - has pointer events */}
        {isValidDuration && (
          <div
            className="absolute top-0 bottom-0 w-3 bg-cyan-500 cursor-ew-resize z-20 hover:w-4 transition-all group pointer-events-auto"
            style={{ left: `${trimEndPercent}%`, transform: 'translateX(-50%)' }}
            onMouseDown={(e) => {
              e.stopPropagation();
              onMouseDownTrimEnd(e);
            }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-10 bg-cyan-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity shadow-lg flex items-center justify-center pointer-events-none">
              <div className="w-1 h-6 bg-white/50 rounded-full" />
            </div>
          </div>
        )}

        {/* No Video Loaded State */}
        {!isValidDuration && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-neutral-500 pointer-events-none">
            No video loaded
          </div>
        )}
      </div>

      {/* Time Labels */}
      <div className="flex justify-between items-center mt-2 text-xs text-neutral-400">
        <span>{formatTime(trimStart)}</span>
        <span className="text-white font-mono font-semibold">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <span>{formatTime(trimEnd)}</span>
      </div>
    </div>
  );
});
