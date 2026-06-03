import { db } from '../db';

/**
 * Creates a thumbnail from a blob using OffscreenCanvas
 * @param {Blob} blob - Original image blob
 * @param {number} maxSize - Maximum dimension for thumbnail (default 400px)
 * @returns {Promise<Blob>} - Thumbnail blob (JPEG, ~100KB)
 */
export const createThumbnail = async (blob, maxSize = 256) => {
  try {
    // Create ImageBitmap from original blob (efficient, non-blocking)
    // 256px is optimal: excellent quality for cards, ~55KB per thumbnail
    const bitmap = await createImageBitmap(blob);

    // Calculate dimensions maintaining aspect ratio
    let width = bitmap.width;
    let height = bitmap.height;

    if (width > maxSize || height > maxSize) {
      const scale = Math.min(maxSize / width, maxSize / height);
      width = Math.floor(width * scale);
      height = Math.floor(height * scale);
    }

    // Use OffscreenCanvas for performance (doesn't block main thread)
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Draw resized image
    ctx.drawImage(bitmap, 0, 0, width, height);

    // Convert to compressed JPEG blob
    const thumbnailBlob = await canvas.convertToBlob({
      type: 'image/jpeg',
      quality: 0.82, // Good balance between quality and size
    });

    console.log(`[BlobService] Thumbnail created: ${blob.size} bytes → ${thumbnailBlob.size} bytes (${Math.round((1 - thumbnailBlob.size / blob.size) * 100)}% reduction)`);

    return thumbnailBlob;
  } catch (error) {
    console.error('[BlobService] Error creating thumbnail:', error);
    // Fallback: return original blob if thumbnail creation fails
    return blob;
  }
};

/**
 * Compresses an image file/blob for upload to backend.
 * Resizes large images (max 1536px) and compresses to JPEG 0.85.
 * @param {File|Blob} file - The image file
 * @returns {Promise<string>} - Base64 string of the compressed image (without data: prefix)
 */
export const compressImageForUpload = async (file) => {
  try {
    // Create ImageBitmap
    const bitmap = await createImageBitmap(file);

    let width = bitmap.width;
    let height = bitmap.height;
    const maxSize = 1536; // Good balance for Gemini Vision (supports up to 3072, but 1536 is plenty for context)

    // Resize if too large
    if (width > maxSize || height > maxSize) {
      const scale = Math.min(maxSize / width, maxSize / height);
      width = Math.floor(width * scale);
      height = Math.floor(height * scale);
    }

    // Use OffscreenCanvas
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);

    // Convert to Blob (WebP 0.80 - more efficient than JPEG)
    const compressedBlob = await canvas.convertToBlob({
      type: 'image/webp',
      quality: 0.80,
    });

    console.log(`[BlobService] Compressed upload: ${file.size} -> ${compressedBlob.size} bytes`);

    // Convert to Base64 string (strip prefix)
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(compressedBlob);
    });

  } catch (error) {
    console.error('[BlobService] Compression failed, falling back to original:', error);
    // Fallback: read original file
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};

/**
 * Downloads a media file from a URL and stores it as a thumbnail in IndexedDB
 * ✅ OPTIMIZATION: Stores thumbnails (~55KB @ 256px) instead of full images (~2-5MB)
 * @param {string} taskId - The task ID
 * @param {string} url - The URL to download from
 * @param {string} type - Media type ('image' or 'video')
 * @param {object} options - Optional fetch options (e.g., { signal: abortSignal })
 * @returns {Promise<Blob>} - The thumbnail blob
 */
export const downloadAndStoreBlob = async (taskId, url, type = 'image', options = {}) => {
  try {
    console.log(`[BlobService] Downloading media for task ${taskId} (type: ${type})`);

    // Support abort signal for cancellation
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`Failed to download: ${response.statusText}`);
    }

    const downloadedBlob = await response.blob();
    console.log(`[BlobService] Downloaded ${downloadedBlob.size} bytes (${downloadedBlob.type})`);

    // ✅ Validate blob type before processing
    const blobType = downloadedBlob.type.toLowerCase();
    const isActuallyImage = blobType.startsWith('image/') &&
      !blobType.includes('svg'); // SVG can't be decoded to bitmap
    const isActuallyVideo = blobType.startsWith('video/');

    // ✅ Double check: if type says image but blob is video, skip
    if (type === 'image' && isActuallyVideo) {
      console.warn(`[BlobService] Type mismatch: expected image but got ${blobType} for task ${taskId}`);
      return null;
    }

    // ✅ DUAL STORAGE STRATEGY: Store BOTH thumbnail and full quality
    let thumbnailBlob = null;
    let fullBlob = null;

    if (type === 'image' && isActuallyImage) {
      // For images: Store full quality + generate thumbnail
      fullBlob = downloadedBlob; // Original complete image
      thumbnailBlob = await createThumbnail(downloadedBlob, 400); // Thumbnail for cards
    } else if (type === 'video' && isActuallyVideo) {
      // ✅ For videos: Store BOTH thumbnail (poster) AND full video
      fullBlob = downloadedBlob; // Full video for modal playback

      // Generate video thumbnail using Canvas API
      try {
        const { generateVideoThumbnailSimple } = await import('./thumbnailService');
        const thumbnailDataUrl = await generateVideoThumbnailSimple(downloadedBlob, 256, 1);

        // Convert data URL to Blob
        const response = await fetch(thumbnailDataUrl);
        thumbnailBlob = await response.blob();

        console.log(`[BlobService] Generated video thumbnail: ${thumbnailBlob.size} bytes`);
      } catch (videoError) {
        console.error(`[BlobService] Failed to generate video thumbnail for ${taskId}:`, videoError);
        // Even if thumbnail generation fails, we still have the full video
        thumbnailBlob = null;
      }
    } else {
      // For invalid types, we don't store locally
      console.log(`[BlobService] Skipping local storage for ${blobType} task ${taskId}`);
      return null;
    }

    // Store BOTH blobs in IndexedDB
    const updates = {
      file_blob: thumbnailBlob,
      blob_stored_at: new Date().toISOString(),
    };

    // Only store full blob for images (not videos)
    if (fullBlob) {
      updates.file_blob_full = fullBlob;
      updates.blob_full_stored_at = new Date().toISOString();
    }

    await db.tasks.update(taskId, updates);

    console.log(`[BlobService] ✅ Stored blobs for task ${taskId}:`, {
      thumbnail: thumbnailBlob ? `${(thumbnailBlob.size / 1024).toFixed(1)}KB` : 'N/A',
      full: fullBlob ? `${(fullBlob.size / 1024 / 1024).toFixed(2)}MB` : 'N/A'
    });

    // ✅ Auto-cleanup: Keep only last 10 videos to save space
    if (type === 'video' && fullBlob) {
      // Run cleanup in background (no await to avoid blocking)
      cleanupOldVideoBlobs(10).catch(err =>
        console.error('[BlobService] Video cleanup failed:', err)
      );
    }

    return thumbnailBlob;
  } catch (error) {
    console.error(`[BlobService] ❌ Error downloading/storing blob for task ${taskId}:`, error);
    throw error;
  }
};

/**
 * Gets a blob URL from IndexedDB if available
 * @param {Blob} blob - The blob object
 * @returns {string|null} - Object URL or null
 */
export const createBlobUrl = (blob) => {
  if (!blob) return null;

  try {
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('[BlobService] Error creating object URL:', error);
    return null;
  }
};

/**
 * Checks if a task needs blob download
 * @param {object} task - The task object
 * @returns {boolean}
 */
export const needsBlobDownload = (task) => {
  return (
    task?.status === 'completed' &&
    task?.asset_url &&
    !task?.file_blob
  );
};

/**
 * Determines media type from model_family or file extension
 * @param {object} task - The task object
 * @returns {string} - 'image' or 'video'
 */
export const getMediaType = (task) => {
  // Check model_family first (most reliable)
  const family = task?.model_family?.toLowerCase();
  if (family === 'veo' || family === 'video') return 'video';
  if (family === 'imagen' || family === 'gemini' || family === 'stable-diffusion') return 'image';

  // Fallback: check URL extension (ignoring query params)
  const url = task?.asset_url || task?.thumbnail_url || '';
  const cleanUrl = url.split('?')[0].toLowerCase();
  const ext = cleanUrl.split('.').pop();

  if (['mp4', 'mov', 'avi', 'webm', 'mkv'].includes(ext)) return 'video';

  // Default to image
  return 'image';
};

/**
 * Cleans up old blobs to save space
 * Keeps only the most recent N blobs
 * @param {number} keepCount - Number of recent blobs to keep (default: 100)
 */
export const cleanupOldBlobs = async (keepCount = 100) => {
  try {
    // Quick check: if DB is empty, skip entirely
    const totalTasks = await db.tasks.count();
    if (totalTasks === 0) {
      return; // ✅ Silent return - no blobs on empty DB
    }

    // Get all tasks with blobs, sorted by creation date (newest first)
    const tasksWithBlobs = await db.tasks
      .where('blob_stored_at')
      .above('')
      .reverse()
      .sortBy('blob_stored_at');

    if (tasksWithBlobs.length <= keepCount) {
      // ✅ Silent return - not enough blobs to warrant cleanup
      return;
    }

    console.log(`[BlobService] Cleaning ${tasksWithBlobs.length - keepCount} old blobs (keeping ${keepCount})...`);

    // Get tasks to clean (older than keepCount)
    const tasksToClean = tasksWithBlobs.slice(keepCount);

    console.log(`[BlobService] Cleaning ${tasksToClean.length} old blobs...`);

    // Remove blobs from old tasks
    const updates = tasksToClean.map(task =>
      db.tasks.update(task.id, {
        file_blob: undefined,
        blob_stored_at: undefined,
      })
    );

    await Promise.all(updates);

    console.log(`[BlobService] ✅ Cleaned ${tasksToClean.length} old blobs`);
  } catch (error) {
    console.error('[BlobService] Error during cleanup:', error);
  }
};

/**
 * Cleans up old video blobs to save space
 * Keeps only the most recent N full video blobs, but preserves thumbnails
 * @param {number} keepCount - Number of recent video blobs to keep (default: 10)
 */
export const cleanupOldVideoBlobs = async (keepCount = 10) => {
  try {
    // Get all video tasks with full blobs, sorted by blob_full_stored_at (newest first)
    const videoTasksWithFullBlobs = await db.tasks
      .where('blob_full_stored_at')
      .above('')
      .filter(task => task.type === 'video' && task.file_blob_full)
      .reverse()
      .sortBy('blob_full_stored_at');

    if (videoTasksWithFullBlobs.length <= keepCount) {
      // Not enough videos to warrant cleanup
      return;
    }

    console.log(`[BlobService] Cleaning ${videoTasksWithFullBlobs.length - keepCount} old video blobs (keeping ${keepCount})...`);

    // Get videos to clean (older than keepCount)
    const videosToClean = videoTasksWithFullBlobs.slice(keepCount);

    console.log(`[BlobService] Removing full blobs from ${videosToClean.length} old videos (keeping thumbnails)...`);

    // Remove ONLY file_blob_full from old videos (keep file_blob for cards)
    const updates = videosToClean.map(task =>
      db.tasks.update(task.id, {
        file_blob_full: undefined,
        blob_full_stored_at: undefined,
      })
    );

    await Promise.all(updates);

    console.log(`[BlobService] ✅ Cleaned ${videosToClean.length} old video blobs (thumbnails preserved)`);
  } catch (error) {
    console.error('[BlobService] Error during video cleanup:', error);
  }
};

/**
 * Regenerates thumbnails for existing video tasks that don't have local blobs
 * Useful for migrating old videos to the new thumbnail system
 * @param {number} limit - Maximum number of videos to process (default: 20)
 * @returns {Promise<number>} - Number of thumbnails generated
 */
export const regenerateVideoThumbnails = async (limit = 20) => {
  try {
    console.log('[BlobService] Searching for videos without thumbnails...');

    // Find video tasks without local blobs
    const videoTasks = await db.tasks
      .where('model_family')
      .equals('veo')
      .and(task =>
        task.status === 'completed' &&
        task.asset_url &&
        !task.file_blob
      )
      .limit(limit)
      .toArray();

    if (videoTasks.length === 0) {
      console.log('[BlobService] No videos need thumbnail regeneration');
      return 0;
    }

    console.log(`[BlobService] Found ${videoTasks.length} videos to process`);

    let successCount = 0;
    for (const task of videoTasks) {
      try {
        await downloadAndStoreBlob(task.id, task.asset_url, 'video');
        successCount++;
      } catch (error) {
        console.error(`[BlobService] Failed to generate thumbnail for ${task.id}:`, error);
      }
    }

    console.log(`[BlobService] ✅ Generated ${successCount}/${videoTasks.length} video thumbnails`);
    return successCount;
  } catch (error) {
    console.error('[BlobService] Error in regenerateVideoThumbnails:', error);
    return 0;
  }
};

