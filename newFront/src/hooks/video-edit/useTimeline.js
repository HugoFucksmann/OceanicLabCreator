import { useState, useCallback, useRef, useEffect } from 'react';

export function useTimeline(duration, seekVideo) {
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(duration || 0);
  const timelineRef = useRef(null);
  const isDraggingRef = useRef(null); // 'start', 'end', or null

  // Store seekVideo in ref to avoid dependency issues
  const seekVideoRef = useRef(seekVideo);
  useEffect(() => {
    seekVideoRef.current = seekVideo;
  }, [seekVideo]);

  // Update trimEnd when duration changes
  useEffect(() => {
    if (duration > 0 && trimEnd === 0) {
      setTrimEnd(duration);
    }
  }, [duration, trimEnd]);

  const handleTimelineClick = useCallback(
    (e) => {
      if (!timelineRef.current || isDraggingRef.current) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = clickX / rect.width;
      const newTime = percentage * duration;

      seekVideoRef.current?.(newTime);
    },
    [duration]
  );

  const handleMouseDownTrimStart = useCallback((e) => {
    e.stopPropagation();
    isDraggingRef.current = 'start';

    const handleMouseMove = (moveEvent) => {
      if (!timelineRef.current) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const moveX = moveEvent.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, moveX / rect.width));
      const newStart = percentage * duration;

      // Don't allow start to go past end (with 0.5s minimum gap)
      setTrimStart((prev) => {
        const maxStart = trimEnd - 0.5;
        return Math.min(newStart, maxStart);
      });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [duration, trimEnd]);

  const handleMouseDownTrimEnd = useCallback((e) => {
    e.stopPropagation();
    isDraggingRef.current = 'end';

    const handleMouseMove = (moveEvent) => {
      if (!timelineRef.current) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const moveX = moveEvent.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, moveX / rect.width));
      const newEnd = percentage * duration;

      // Don't allow end to go before start (with 0.5s minimum gap)
      setTrimEnd((prev) => {
        const minEnd = trimStart + 0.5;
        return Math.max(newEnd, minEnd);
      });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [duration, trimStart]);

  return {
    timelineRef,
    trimStart,
    trimEnd,
    setTrimStart,
    setTrimEnd,
    handleTimelineClick,
    handleMouseDownTrimStart,
    handleMouseDownTrimEnd,
  };
}
