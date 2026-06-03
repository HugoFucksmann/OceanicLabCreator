import { useState, useCallback, useEffect } from 'react';

export function useVideoPlayer(videoRef, videoUrl) {
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const togglePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  }, [videoRef]);

  const seekVideo = useCallback(
    (time) => {
      if (videoRef.current) {
        const newTime = Math.max(0, Math.min(videoRef.current.duration, time));
        videoRef.current.currentTime = newTime;
        setCurrentTime(newTime);
      }
    },
    [videoRef],
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      // Reset state when no video
      setDuration(0);
      setCurrentTime(0);
      setIsPlaying(false);
      return;
    }

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setCurrentTime(0);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    // Set initial state
    setIsPlaying(!video.paused);
    if (video.duration && isFinite(video.duration)) {
      setDuration(video.duration);
      setCurrentTime(video.currentTime || 0);
    } else {
      // Duration not ready yet, will be set by loadedmetadata event
      setDuration(0);
      setCurrentTime(0);
    }

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [videoRef, videoUrl]); // Add videoUrl as dependency

  return {
    currentTime,
    duration,
    isPlaying,
    togglePlayPause,
    seekVideo,
  };
}
