import React from 'react';
import { Video, RefreshCw } from 'lucide-react';
import { isVideoTask, isVideoUrl as checkIsVideoUrl } from '../../utils/mediaUtils';

// ============= SHARED MEDIA DISPLAY =============
export const MediaDisplay = React.memo(({ item, displayUrl, isLoading, isError, layout }) => {
  // Debug Log
  if (item?.model_family === 'veo' || item?.type === 'video') {
    console.log(`[MediaDisplay] Rendering Video Task ${item.id}`, {
      displayUrl: displayUrl?.substring(0, 50) + '...',
      thumbnailUrl: item.thumbnail_url?.substring(0, 20) + '...',
      isLoading,
      isError
    });
  }
  if (isLoading) {
    const containerClass = layout === 'list'
      ? 'w-24 h-24 rounded-md'
      : 'aspect-square w-full';

    return (
      <div className={`${containerClass} bg-zinc-100 dark:bg-zinc-900 flex flex-col items-center justify-center gap-2`}>
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
        {layout === 'grid' && (
          <div className="px-3 py-1 rounded-full bg-black/10 dark:bg-white/10 backdrop-blur-md text-xs font-medium text-zinc-600 dark:text-zinc-300 capitalize">
            {item.status || 'Pending'}
          </div>
        )}
      </div>
    );
  }

  if (isError || (!displayUrl && !item.thumbnail_url)) {
    const containerClass = layout === 'list'
      ? 'w-24 h-24 rounded-md'
      : 'aspect-square w-full';

    return (
      <div className={`${containerClass} bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center`}>
        <div className="text-red-400 text-xs">Failed</div>
      </div>
    );
  }

  const imageClass = layout === 'list'
    ? 'w-24 h-24 rounded-md object-cover'
    : 'w-full aspect-square object-cover';

  // ✅ Use centralized utility
  const isVideo = isVideoTask(item);

  // ✅ ALWAYS render image/thumbnail for cards (Performance Optimization)
  // The full video player is ONLY shown in the MediaViewerModal
  const [imgError, setImgError] = React.useState(false);

  if (isVideo) {
    const thumbSrc = displayUrl || item.thumbnail_url;

    // Check if thumbnail is actually a video file (invalid for img tag)
    // This happens because useDataSyncer currently sets thumbnail_url = asset_url
    const isVideoUrl = thumbSrc && (
      checkIsVideoUrl(thumbSrc) ||
      (item.asset_url && thumbSrc === item.asset_url) // It's the main video asset
    );

    const isValidThumbnail = thumbSrc && !isVideoUrl && !imgError;

    return (
      <div className="relative w-full h-full bg-zinc-900 flex items-center justify-center overflow-hidden rounded-md">
        {isValidThumbnail ? (
          <img
            src={thumbSrc}
            alt="Video thumbnail"
            className={imageClass}
            crossOrigin="anonymous"
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
          />
        ) : isVideoUrl && !imgError ? (
          // Use video tag ONLY to extract first frame as poster (no playback in cards)
          <video
            src={thumbSrc}
            className={imageClass}
            preload="metadata"
            muted
            playsInline
            poster="" // Browser will show first frame
            // ✅ NO onMouseOver/onMouseOut - Videos only play in MediaViewerModal
            onError={() => setImgError(true)}
          />
        ) : (
          // Fallback: Elegant Video Placeholder
          <div className={`${imageClass} bg-zinc-800 flex items-center justify-center`}>
            <Video className="w-8 h-8 text-zinc-600" />
          </div>
        )}

        {/* Video Icon Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="p-2 bg-black/40 backdrop-blur-sm rounded-full">
            <Video className="w-6 h-6 text-white opacity-90" />
          </div>
        </div>

        {/* Manual Renewal Trigger if Error */}
        {(imgError || (!isValidThumbnail && !isVideoUrl)) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-center">
            <p className="text-white text-xs mb-2">Preview unavailable</p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Trigger renewal logic here - for now we can force a re-check by invalidating the task or calling a service
                // A simple way is to clear the expiresAt in Dexie to force the hook to pick it up, 
                // but for immediate feedback we might want a direct service call.
                // For this iteration, we will just log. Ideally, we inject a renewal function.
                console.log('Triggering manual renewal for', item.id);
                // We can emit a custom event that the renewal hook listens to, or update Dexie directly
                import('../../db').then(({ db }) => {
                  db.tasks.update(item.id, {
                    results: { ...item.results, expiresAt: new Date(0).toISOString() }
                  });
                });
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs rounded-full transition-colors pointer-events-auto"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Refresh</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={displayUrl}
      alt=""
      className={imageClass}
      crossOrigin="anonymous"
      loading="lazy"
      decoding="async"
    />
  );
}, (prev, next) => (
  prev.displayUrl === next.displayUrl &&
  prev.isLoading === next.isLoading &&
  prev.isError === next.isError &&
  prev.layout === next.layout &&
  prev.item.thumbnail_url === next.item.thumbnail_url &&
  prev.item.model_family === next.item.model_family // Add model_family check
));

MediaDisplay.displayName = 'MediaDisplay';
