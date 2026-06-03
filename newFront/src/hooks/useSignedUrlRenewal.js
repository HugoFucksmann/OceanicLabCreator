import { useEffect, useRef } from 'react';
import { db } from '../db';
import { getSignedUrlsBatch } from '../api/storage';
import { cleanupOldBlobs } from '../services/blobService';

/**
 * Hook that automatically renews signed URLs before they expire.
 * Also performs periodic cleanup of old blobs to save space.
 * Runs in the background and updates Dexie with fresh URLs.
 * ✅ OPTIMIZACIÓN #4: Proper cleanup to prevent memory leaks
 */
export const useSignedUrlRenewal = () => {
  // ✅ OPTIMIZACIÓN #4: useRef para tracking de mounted state
  const isMountedRef = useRef(true);

  useEffect(() => {
    const RENEWAL_INTERVAL = 6 * 60 * 60 * 1000; // Check every 6 hours (URLs last 12h)
    const EXPIRATION_THRESHOLD = 2 * 60 * 60 * 1000; // Renew if expires in less than 2 hours
    const CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // Cleanup once per day
    const KEEP_BLOB_COUNT = 100; // Keep 100 most recent blobs

    const renewExpiredUrls = async () => {
      // ✅ OPTIMIZACIÓN #4: Check if still mounted before async operations
      if (!isMountedRef.current) return;

      try {
        // Get all completed tasks from Dexie
        const tasks = await db.tasks
          .where('status')
          .equals('completed')
          .toArray();

        if (!isMountedRef.current) return; // Check again after async

        if (tasks.length === 0) {
          // ✅ Silent return - no need to log on empty DB
          return;
        }

        console.log('[SignedUrlRenewal] Checking for URLs that need renewal...');

        // Filter tasks that need URL renewal
        const now = new Date();
        const tasksNeedingRenewal = tasks.filter(task => {
          // 1. If task has a local blob (and is image), we DON'T need to renew the remote URL
          // The local blob is the source of truth for display.
          // For videos, we might not have the full blob, so we might still need renewal.
          if (task.file_blob) {
             return false; 
          }

          // 2. Check expiration
          if (!task.results?.expiresAt) return false;
          
          const expiresAt = new Date(task.results.expiresAt);
          const timeUntilExpiration = expiresAt.getTime() - now.getTime();
          
          return timeUntilExpiration < EXPIRATION_THRESHOLD;
        });

        if (!isMountedRef.current) return;

        if (tasksNeedingRenewal.length === 0) {
          console.log('[SignedUrlRenewal] No URLs need renewal');
          return;
        }

        console.log(`[SignedUrlRenewal] Renewing ${tasksNeedingRenewal.length} URLs...`);

        // Extract GCS paths
        const gcsPaths = tasksNeedingRenewal
          .map(task => task.results?.gcs_path)
          .filter(Boolean);

        if (gcsPaths.length === 0) {
          console.log('[SignedUrlRenewal] No valid GCS paths found');
          return;
        }

        // Batch request for new signed URLs
        const signedUrlsData = await getSignedUrlsBatch(gcsPaths);

        if (!isMountedRef.current) return; // Check again after async

        // Update tasks in Dexie
        const updates = signedUrlsData.map(({ gcsPath, signedUrl, expiresAt }) => {
          const task = tasksNeedingRenewal.find(t => t.results?.gcs_path === gcsPath);
          if (!task) return null;

          return db.tasks.update(task.id, {
            asset_url: signedUrl,
            results: {
              ...task.results,
              asset_url: signedUrl,
              expiresAt: expiresAt,
              signedUrls: [signedUrl], // Update signedUrls array too
            },
          });
        }).filter(Boolean);

        await Promise.all(updates);

        if (isMountedRef.current) {
          console.log(`[SignedUrlRenewal] Successfully renewed ${updates.length} URLs`);
        }
      } catch (error) {
        if (isMountedRef.current) {
          console.error('[SignedUrlRenewal] Error renewing URLs:', error);
        }
      }
    };

    // Run immediately on mount
    renewExpiredUrls();

    // Set up renewal interval
    const renewalIntervalId = setInterval(renewExpiredUrls, RENEWAL_INTERVAL);

    // Set up cleanup interval (runs once per day)
    const cleanupIntervalId = setInterval(() => {
      if (isMountedRef.current) {
        console.log('[SignedUrlRenewal] Running periodic blob cleanup...');
        cleanupOldBlobs(KEEP_BLOB_COUNT);
      }
    }, CLEANUP_INTERVAL);

    // Run cleanup once on mount
    cleanupOldBlobs(KEEP_BLOB_COUNT);

    // ✅ OPTIMIZACIÓN #4: Proper cleanup
    return () => {
      console.log('[SignedUrlRenewal] Cleaning up intervals');
      isMountedRef.current = false; // Mark as unmounted
      clearInterval(renewalIntervalId);
      clearInterval(cleanupIntervalId);
    };
  }, []); // Empty deps - only run on mount/unmount
};
