import React, { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown, Loader2, Sparkles } from 'lucide-react';
import { useToasts } from '../../hooks/useToasts';
import { upscaleImage } from '../../api/tasks';

/**
 * Download menu with upscale options for images
 */
export const DownloadMenu = ({ item, displayUrl, onClose, compact = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUpscaling, setIsUpscaling] = useState(false);
  const [upscaleFactor, setUpscaleFactor] = useState(null);
  const menuRef = useRef(null);
  const { addToast } = useToasts();

  const isImage = item.type === 'image';
  const isVideo = item.type === 'video';

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleDirectDownload = async (e) => {
    e.stopPropagation();

    const downloadUrl = item.asset_url || item.results?.asset_url || displayUrl;

    if (!downloadUrl) {
      addToast({ message: 'Media not available for download yet.', type: 'error' });
      return;
    }

    const extension = isVideo ? 'mp4' : 'jpg';
    const filename = `oceanic-${item.id.slice(0, 8)}.${extension}`;

    try {
      addToast({ message: 'Starting download...', type: 'loading' });

      // Fetch the file as a blob to force download (bypassing browser opening in new tab)
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Network response was not ok');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      addToast({ message: 'Download completed!', type: 'success' });
      setIsOpen(false);
    } catch (error) {
      console.error('Download failed:', error);
      addToast({ message: 'Download failed. Opening in new tab instead.', type: 'error' });

      // Fallback: Open in new tab if fetch fails (e.g. CORS strict)
      window.open(downloadUrl, '_blank');
    }
  };

  const handleUpscaleAndDownload = async (e, factor) => {
    e.stopPropagation();

    if (!displayUrl) {
      addToast({ message: 'Image not available for upscaling.', type: 'error' });
      return;
    }

    setIsUpscaling(true);
    setUpscaleFactor(factor);

    try {
      // Convert displayUrl to base64 if it's not already
      let imageData = displayUrl;

      if (!displayUrl.startsWith('data:image')) {
        // Fetch the image and convert to base64
        const response = await fetch(displayUrl);
        const blob = await response.blob();
        imageData = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
      }

      // Call upscale API
      const result = await upscaleImage({
        tool_id: 'upscale',
        model_id: 'imagen-3.0-generate-001', // Default model for upscale
        parts: [{
          type: 'image',
          data: imageData
        }],
        parameters: {
          factor: factor,
          source_item_id: item.id
        }
      });

      // Download the upscaled image directly
      if (result.results?.asset_url) {
        const filename = `oceanic-${item.id.slice(0, 8)}-upscaled-${factor}.jpg`;
        const link = document.createElement('a');
        link.href = result.results.asset_url;
        link.setAttribute('download', filename);
        link.setAttribute('target', '_blank');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        addToast({ message: `Upscaled ${factor} and downloaded!`, type: 'success' });
      } else {
        throw new Error('Upscaled image URL not available');
      }
    } catch (error) {
      console.error('[DownloadMenu] Error upscaling:', error);
      addToast({ message: 'Failed to upscale image', type: 'error' });
    } finally {
      setIsUpscaling(false);
      setUpscaleFactor(null);
      setIsOpen(false);
    }
  };

  // For videos, just show direct download button
  if (isVideo) {
    return (
      <button
        onClick={handleDirectDownload}
        className={compact
          ? "p-1.5 text-neutral-500 hover:text-primary-500 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-md transition-colors"
          : "p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
        }
        title="Download video"
      >
        <Download className={compact ? "w-4 h-4" : "w-4 h-4 text-neutral-600 dark:text-neutral-400"} />
      </button>
    );
  }

  // For images, show menu with upscale options
  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className={compact
          ? "flex items-center gap-1 p-1.5 text-neutral-500 hover:text-primary-500 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-md transition-colors"
          : "flex items-center gap-1 p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
        }
        title="Download options"
        disabled={isUpscaling}
      >
        {isUpscaling ? (
          <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
        ) : (
          <>
            <Download className={compact ? "w-4 h-4" : "w-4 h-4 text-neutral-600 dark:text-neutral-400"} />
            <ChevronDown className={compact ? "w-3 h-3" : "w-3 h-3 text-neutral-600 dark:text-neutral-400"} />
          </>
        )}
      </button>

      {isOpen && !isUpscaling && (
        <div className="absolute right-0 bottom-full mb-1 w-48 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-lg z-[100] py-1 animate-scale-in">

          {/* Direct Download */}
          <button
            onClick={handleDirectDownload}
            className="w-full px-4 py-2 text-left text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Original
          </button>

          <div className="h-px bg-neutral-200 dark:bg-neutral-700 my-1" />

          {/* Upscale x2 */}
          <button
            onClick={(e) => handleUpscaleAndDownload(e, 'x2')}
            className="w-full px-4 py-2 text-left text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-primary-500" />
            <div className="flex-1">
              <div>Upscale 2x</div>
              <div className="text-xs text-neutral-500">5 credits</div>
            </div>
          </button>

          {/* Upscale x4 */}
          <button
            onClick={(e) => handleUpscaleAndDownload(e, 'x4')}
            className="w-full px-4 py-2 text-left text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-primary-600" />
            <div className="flex-1">
              <div>Upscale 4x</div>
              <div className="text-xs text-neutral-500">10 credits</div>
            </div>
          </button>
        </div>
      )}

      {/* Upscaling indicator */}
      {isUpscaling && (
        <div className="absolute right-0 bottom-full mb-1 w-48 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-lg z-50 p-4 animate-scale-in">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
            <div className="text-sm text-neutral-700 dark:text-neutral-300">
              Upscaling {upscaleFactor}...
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
