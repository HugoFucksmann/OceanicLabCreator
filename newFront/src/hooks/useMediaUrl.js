import { useState, useEffect, useRef } from 'react';
import { createBlobUrl } from '../services/blobService';

/**
 * Hook to get display URL for media task.
 * ✅ FIXED: Proper cleanup to prevent memory leaks with mounted flag
 * ✅ OPTIMIZED: Stable URL references using blob_stored_at
 * 
 * Priority order:
 * 1. Local Blob (file_blob) - Creates Object URL
 * 2. Asset URL (signed URL from backend)
 * 3. Thumbnail URL (fallback)
 */
export const useMediaUrl = (task, preferThumbnail = false) => {
  const [displayUrl, setDisplayUrl] = useState(null);
  const objectUrlRef = useRef(null);
  const currentBlobRef = useRef(null);
  const currentBlobStoredAtRef = useRef(null);

  // ✅ Memoize task properties to prevent unnecessary effects
  const taskId = task?.id;
  const fileBlob = task?.file_blob;
  const blobStoredAt = task?.blob_stored_at;
  const assetUrl = task?.asset_url;
  const thumbnailUrl = task?.thumbnail_url;
  const status = task?.status;

  useEffect(() => {
    let isMounted = true;

    // Cleanup function
    const cleanup = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
        currentBlobRef.current = null;
        currentBlobStoredAtRef.current = null;
      }
    };

    if (!task) {
      cleanup();
      setDisplayUrl(null);
      return () => {
        isMounted = false;
      };
    }

    // --- NEW PRIORITY LOGIC ---

    // 1. Priority: Local blob (file_blob - client-generated thumbnail for images)
    if (fileBlob) {
      // Only create new URL if blob changed (using timestamp as proxy for identity if available)
      // If blob_stored_at is available, use it to avoid recreating URL when blob reference changes but content is same
      const blobChanged = blobStoredAt
        ? currentBlobStoredAtRef.current !== blobStoredAt
        : currentBlobRef.current !== fileBlob;

      if (blobChanged) {
        cleanup(); // Clean previous URL first

        if (!isMounted) {
          return () => { isMounted = false; };
        }

        try {
          const objectUrl = createBlobUrl(fileBlob);
          if (isMounted) {
            objectUrlRef.current = objectUrl;
            currentBlobRef.current = fileBlob;
            currentBlobStoredAtRef.current = blobStoredAt;
            setDisplayUrl(objectUrl);
          } else {
            // Component unmounted during creation, clean up immediately
            if (objectUrl) URL.revokeObjectURL(objectUrl);
          }
        } catch (error) {
          console.error('[useMediaUrl] Error creating blob URL from fileBlob:', error);
          cleanup(); // If blob creation fails, ensure cleanup and proceed to next priority
        }
      }
      // CRITICAL: Return cleanup on every render with blob (if this path is taken)
      return () => {
        isMounted = false;
        cleanup();
      };
    }

    // If no fileBlob (or blob creation failed), ensure any previous object URL is cleaned up
    cleanup();

    // 2. Priority: Thumbnail URL (from backend, if preferred)
    if (preferThumbnail && thumbnailUrl) {
      if (isMounted) {
        setDisplayUrl(thumbnailUrl);
      }
      return () => {
        isMounted = false;
      };
    }

    // 3. Priority: Asset URL (signed URL from backend, if completed)
    // Relaxed check: if status is missing but we have assetUrl, assume it's a simple object/upload and show it.
    const isCompletedOrSimple = status === 'completed' || !status;
    if (isCompletedOrSimple && assetUrl) {
      // ✅ Check for expiration
      const expiresAt = task.results?.expiresAt ? new Date(task.results.expiresAt) : null;
      const isExpired = expiresAt && expiresAt < new Date();

      if (isMounted) {
        if (!isExpired) {
          setDisplayUrl(assetUrl);
        } else {
          // URL is expired, don't use it. This will trigger the fallback UI in MediaDisplay
          // which now includes the manual refresh button.
          setDisplayUrl(null);
        }
      }
      return () => {
        isMounted = false;
      };
    }

    // Fallback: If nothing else, clear display or show null
    if (isMounted) {
      setDisplayUrl(null);
    }
    return () => {
      isMounted = false;
    };
  }, [task?.id, fileBlob, blobStoredAt, assetUrl, thumbnailUrl, status, preferThumbnail]);

  const isLoading = status === 'pending' || status === 'processing';
  const isError = status === 'failed';

  return {
    displayUrl,
    isLoading,
    isError,
  };
};