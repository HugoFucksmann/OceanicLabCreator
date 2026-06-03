import { useCallback } from 'react';

/**
 * Extract a frame from a video at a specific time
 * @param {HTMLVideoElement} videoElement - The video element
 * @param {number} time - Time in seconds
 * @returns {Promise<string>} - Data URL of the extracted frame
 */
export function useFrameExtractor() {
  const extractFrame = useCallback(async (videoElement, time) => {
    if (!videoElement) return null;

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      // Create a temporary video element to seek to the specific time
      const tempVideo = document.createElement('video');
      tempVideo.src = videoElement.src;
      tempVideo.crossOrigin = 'anonymous';
      tempVideo.currentTime = time;

      tempVideo.addEventListener('seeked', () => {
        try {
          canvas.width = tempVideo.videoWidth;
          canvas.height = tempVideo.videoHeight;
          ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
          
          const dataUrl = canvas.toDataURL('image/png');
          resolve(dataUrl);
        } catch (error) {
          console.error('Error extracting frame:', error);
          reject(error);
        }
      });

      tempVideo.addEventListener('error', (error) => {
        console.error('Error loading video for frame extraction:', error);
        reject(error);
      });

      tempVideo.load();
    });
  }, []);

  return { extractFrame };
}
