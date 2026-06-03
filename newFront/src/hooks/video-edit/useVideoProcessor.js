import { useState, useRef, useCallback, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';

export const useVideoProcessor = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const ffmpegRef = useRef(new FFmpeg());
  const isLoadingRef = useRef(false);

  const load = useCallback(async () => {
    const ffmpeg = ffmpegRef.current;
    
    if (ffmpeg.loaded || isLoadingRef.current) {
      return;
    }

    isLoadingRef.current = true;

    // Throttle progress updates to prevent excessive re-renders
    let lastUpdate = 0;
    ffmpeg.on('progress', ({ progress: prog }) => {
      const now = Date.now();
      if (now - lastUpdate > 100) { // Update max every 100ms
        const percentage = Math.round(prog * 100);
        setProgress(percentage);
        lastUpdate = now;
      }
    });

    try {
      await ffmpeg.load({ coreURL, wasmURL });
      setIsLoaded(true);
      setError(null);
    } catch (err) {
      console.error('FFmpeg load error:', err);
      setError(err.message);
      throw err;
    } finally {
      isLoadingRef.current = false;
    }
  }, []);

  // Auto-load on mount
  useEffect(() => {
    load();

    return () => {
      const ffmpeg = ffmpegRef.current;
      if (ffmpeg && ffmpeg.loaded) {
        ffmpeg.terminate();
      }
    };
  }, [load]);

  const cutVideo = useCallback(
    async (videoFile, startTime, endTime) => {
      const ffmpeg = ffmpegRef.current;
      
      if (!ffmpeg.loaded) {
        try {
          await load();
        } catch (err) {
          throw new Error('Failed to load FFmpeg: ' + err.message);
        }
      }

      setProgress(0);
      setError(null);
      const timestamp = Date.now();
      const inputFileName = `input_${timestamp}.mp4`;
      const outputFileName = `output_${timestamp}.mp4`;

      try {
        const fileData = await fetchFile(videoFile);
        await ffmpeg.writeFile(inputFileName, fileData);

        const command = [
          '-i',
          inputFileName,
          '-ss',
          `${startTime}`,
          '-to',
          `${endTime}`,
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          '23',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          outputFileName,
        ];

        await ffmpeg.exec(command);

        const data = await ffmpeg.readFile(outputFileName);

        if (data.length === 0) {
          throw new Error('Output file is empty');
        }

        const blob = new Blob([data], { type: 'video/mp4' });
        const newFile = new File([blob], `cut-${videoFile.name}`, {
          type: 'video/mp4',
        });

        return newFile;
      } catch (err) {
        console.error('Error in cutVideo:', err);
        setError(err.message);
        throw err;
      } finally {
        // Cleanup with retry mechanism
        try {
          await ffmpeg.deleteFile(inputFileName);
          await ffmpeg.deleteFile(outputFileName);
        } catch (e) {
          console.warn('Failed to cleanup FFmpeg files:', e);
          // Retry after a delay
          setTimeout(async () => {
            try {
              await ffmpeg.deleteFile(inputFileName).catch(() => {});
              await ffmpeg.deleteFile(outputFileName).catch(() => {});
            } catch (retryError) {
              console.error('Retry cleanup failed:', retryError);
            }
          }, 1000);
        }
        setProgress(0);
      }
    },
    [load],
  );

  const extractLastFrame = useCallback(
    async (videoFile) => {
      const ffmpeg = ffmpegRef.current;
      
      if (!ffmpeg.loaded) {
        await load();
      }

      setProgress(0);
      setError(null);
      const timestamp = Date.now();
      const inputFileName = `input_${timestamp}.mp4`;
      const outputFileName = `frame_${timestamp}.png`;

      try {
        const fileData = await fetchFile(videoFile);
        await ffmpeg.writeFile(inputFileName, fileData);

        const command = [
          '-sseof',
          '-1',
          '-i',
          inputFileName,
          '-frames:v',
          '1',
          '-q:v',
          '2',
          outputFileName,
        ];

        await ffmpeg.exec(command);

        const data = await ffmpeg.readFile(outputFileName);

        if (data.length === 0) {
          throw new Error('Output frame is empty');
        }

        const blob = new Blob([data], { type: 'image/png' });
        const newFile = new File(
          [blob],
          `last-frame-${videoFile.name.replace(/\.[^/.]+$/, '')}.png`,
          { type: 'image/png' },
        );

        return newFile;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        // Cleanup with retry mechanism
        try {
          await ffmpeg.deleteFile(inputFileName);
          await ffmpeg.deleteFile(outputFileName);
        } catch (e) {
          console.warn('Failed to cleanup FFmpeg files (extractLastFrame):', e);
          // Retry after a delay
          setTimeout(async () => {
            try {
              await ffmpeg.deleteFile(inputFileName).catch(() => {});
              await ffmpeg.deleteFile(outputFileName).catch(() => {});
            } catch (retryError) {
              console.error('Retry cleanup failed (extractLastFrame):', retryError);
            }
          }, 1000);
        }
        setProgress(0);
      }
    },
    [load],
  );

  const extractFrameAtTime = useCallback(
    async (videoFile, timeInSeconds) => {
      const ffmpeg = ffmpegRef.current;
      
      if (!ffmpeg.loaded) {
        await load();
      }

      setProgress(0);
      setError(null);
      const timestamp = Date.now();
      const inputFileName = `input_${timestamp}.mp4`;
      const outputFileName = `frame_${timestamp}.png`;

      try {
        const fileData = await fetchFile(videoFile);
        await ffmpeg.writeFile(inputFileName, fileData);

        const command = [
          '-ss',
          `${timeInSeconds}`,
          '-i',
          inputFileName,
          '-frames:v',
          '1',
          '-q:v',
          '2',
          outputFileName,
        ];

        await ffmpeg.exec(command);

        const data = await ffmpeg.readFile(outputFileName);

        if (data.length === 0) {
          throw new Error('Output frame is empty');
        }

        const blob = new Blob([data], { type: 'image/png' });
        const newFile = new File(
          [blob],
          `frame-${timeInSeconds}s-${videoFile.name.replace(/\.[^/.]+$/, '')}.png`,
          { type: 'image/png' },
        );

        return newFile;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        // Cleanup with retry mechanism
        try {
          await ffmpeg.deleteFile(inputFileName);
          await ffmpeg.deleteFile(outputFileName);
        } catch (e) {
          console.warn('Failed to cleanup FFmpeg files (extractFrameAtTime):', e);
          // Retry after a delay
          setTimeout(async () => {
            try {
              await ffmpeg.deleteFile(inputFileName).catch(() => {});
              await ffmpeg.deleteFile(outputFileName).catch(() => {});
            } catch (retryError) {
              console.error('Retry cleanup failed (extractFrameAtTime):', retryError);
            }
          }, 1000);
        }
        setProgress(0);
      }
    },
    [load],
  );

  return {
    cutVideo,
    extractLastFrame,
    extractFrameAtTime,
    isProcessing: progress > 0 && progress < 100,
    progress,
    isLoaded,
    error,
  };
};
