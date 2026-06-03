import React, { useState, useCallback, useMemo, memo } from 'react';
import { useMediaViewerStore } from '../../store/useMediaViewerStore';
import { X, ChevronLeft, ChevronRight, Trash2, Eye, EyeOff, Clipboard, Check } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useLibraryActions } from '../../hooks/useLibraryActions';
import { DownloadMenu } from '../ui/DownloadMenu';
import { useModelsStore } from '../../store/useModelsStore';
import { useToasts } from '../../hooks/useToasts';

const MediaDisplay = memo(({ item, displayUrl, isLoading, isError }) => {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-white text-lg">Cargando...</div>
      </div>
    );
  }

  if (isError || !displayUrl) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-red-400 text-lg">Error al cargar</div>
      </div>
    );
  }

  // Extract prompt safely for alt text
  const getAltText = () => {
    const parts = item?.payload?.parts;
    if (Array.isArray(parts)) {
      const textPart = parts.find(p => p.type === 'text');
      if (textPart?.data && typeof textPart.data === 'string') {
        return textPart.data.substring(0, 100);
      }
    }
    if (item?.prompt && typeof item.prompt === 'string') {
      return item.prompt.substring(0, 100);
    }
    return 'Contenido generado';
  };

  if (item.type === 'video') {
    return (
      <video
        src={displayUrl}
        controls
        autoPlay
        loop
        crossOrigin="anonymous"
        className="max-h-[85vh] max-w-full object-contain rounded-lg"
      />
    );
  }

  return (
    <img
      src={displayUrl}
      alt={getAltText()}
      crossOrigin="anonymous"
      className="max-h-[85vh] max-w-full object-contain rounded-lg"
    />
  );
});

const InfoRow = memo(({ label, value, copyable = false }) => {
  const [copied, setCopied] = useState(false);
  const { addToast } = useToasts();

  const handleCopy = useCallback(() => {
    const stringValue = String(value);
    navigator.clipboard.writeText(stringValue);
    addToast({ message: 'Copiado al portapapeles', type: 'success' });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [value, addToast]);

  if (value === null || value === undefined) return null;

  const stringValue = String(value);
  if (!stringValue && value !== 0 && value !== false) return null;

  return (
    <div className="group">
      <h4 className="text-xs font-medium text-zinc-500 mb-1">{label}</h4>
      <div className="flex items-start justify-between gap-2 bg-zinc-800/30 rounded-md px-3 py-2 border border-zinc-700/30 hover:border-zinc-600/50 transition-all">
        <p className="text-sm text-zinc-200 flex-grow break-words leading-relaxed">
          {stringValue}
        </p>
        {copyable && (
          <button
            onClick={handleCopy}
            className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded transition-all flex-shrink-0"
            title={`Copiar ${label}`}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Clipboard className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
});

const InfoPanel = memo(({ item }) => {
  const models = useModelsStore((state) => state.models);

  const infoData = useMemo(() => {
    // Extract prompt from text part specifically
    let prompt = null;
    const parts = item?.payload?.parts;
    if (Array.isArray(parts)) {
      const textPart = parts.find(p => p.type === 'text');
      if (textPart?.data && typeof textPart.data === 'string') {
        // Limit to 500 characters for display
        prompt = textPart.data.length > 500
          ? textPart.data.substring(0, 500) + '...'
          : textPart.data;
      }
    }
    // Fallback to item.prompt if no parts
    if (!prompt && item?.prompt && typeof item.prompt === 'string') {
      prompt = item.prompt.length > 500
        ? item.prompt.substring(0, 500) + '...'
        : item.prompt;
    }

    const modelId = item?.model_id || item?.payload?.model_id;
    const model = models.find(m => m.id === modelId);
    const modelName = model?.display_name || modelId;

    // Extract parameters
    const params = item?.payload?.parameters || {};
    const aspectRatio = params?.aspect_ratio || params?.aspectRatio;
    const numberOfImages = params?.numberOfImages || params?.sampleCount;
    const resolution = params?.resolution;
    const durationSeconds = params?.durationSeconds;

    return {
      prompt,
      modelName,
      aspectRatio,
      numberOfImages,
      resolution,
      durationSeconds,
      hasInfo: !!(prompt || modelName || aspectRatio || numberOfImages || resolution || durationSeconds)
    };
  }, [item, models]);

  return (
    <div className="w-full md:w-1/4 h-1/2 md:h-full flex flex-col bg-gradient-to-br from-zinc-900 via-zinc-900 to-black border-t md:border-t-0 md:border-l border-zinc-800/50">
      <div className="p-4 border-b border-zinc-800/50 bg-gradient-to-br from-zinc-900/90 to-transparent">
        <h3 className="text-base font-semibold text-white">
          Información
        </h3>
      </div>

      <div className="flex-grow overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {infoData.hasInfo ? (
          <>
            {infoData.prompt && <InfoRow label="Prompt" value={infoData.prompt} copyable />}
            {infoData.modelName && <InfoRow label="Modelo" value={infoData.modelName} />}
            {infoData.aspectRatio && <InfoRow label="Aspect Ratio" value={infoData.aspectRatio} />}
            {infoData.numberOfImages && infoData.numberOfImages > 1 && (
              <InfoRow label="Número de Imágenes" value={infoData.numberOfImages} />
            )}
            {infoData.resolution && <InfoRow label="Resolución" value={infoData.resolution} />}
            {infoData.durationSeconds && <InfoRow label="Duración" value={`${infoData.durationSeconds}s`} />}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-zinc-800/50 flex items-center justify-center mb-3">
              <Eye className="w-5 h-5 text-zinc-600" />
            </div>
            <p className="text-sm text-zinc-500">Sin información disponible</p>
          </div>
        )}
      </div>
    </div>
  );
});

export const MediaViewerModal = () => {
  // Use selectors to prevent unnecessary re-renders
  const isOpen = useMediaViewerStore((state) => state.isOpen);
  const items = useMediaViewerStore((state) => state.items);
  const currentIndex = useMediaViewerStore((state) => state.currentIndex);
  const closeViewer = useMediaViewerStore((state) => state.closeViewer);
  const nextItem = useMediaViewerStore((state) => state.nextItem);
  const prevItem = useMediaViewerStore((state) => state.prevItem);

  const { requestDelete } = useLibraryActions();
  const [showInfoPanel, setShowInfoPanel] = useState(true);

  const currentItem = (isOpen && items.length > 0) ? (items[currentIndex] || null) : null;

  // ✅ For modal: Use full quality blob when available, fallback to remote URL
  const itemForDisplay = useMemo(() => {
    if (!currentItem) return { id: 'placeholder', status: 'pending' };

    // For videos: Only use file_blob if we have the FULL video
    if (currentItem.type === 'video') {
      if (currentItem.file_blob_full) {
        // We have full video locally, use it
        return {
          ...currentItem,
          file_blob: currentItem.file_blob_full
        };
      } else {
        // No full video, remove file_blob (thumbnail) so useMediaUrl falls back to asset_url
        return {
          ...currentItem,
          file_blob: null
        };
      }
    }

    // For images: Use file_blob_full if available
    if (currentItem.type === 'image' && currentItem.file_blob_full) {
      return {
        ...currentItem,
        file_blob: currentItem.file_blob_full
      };
    }

    return currentItem;
  }, [currentItem]);

  // Use the modified item
  const { displayUrl, isLoading, isError } = useMediaUrl(itemForDisplay);

  const handleDelete = useCallback(() => {
    if (!currentItem) return;
    requestDelete(currentItem);
    // Close viewer if it was the last item, otherwise move to next
    if (items.length === 1) {
      closeViewer();
    } else {
      nextItem();
    }
  }, [currentItem, items.length, requestDelete, closeViewer, nextItem]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') closeViewer();
    if (e.key === 'ArrowLeft') prevItem();
    if (e.key === 'ArrowRight') nextItem();
  }, [closeViewer, prevItem, nextItem]);

  React.useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  // Conditional rendering after all hooks
  if (!isOpen || items.length === 0 || !currentItem) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-lg p-4 animate-fade-in">
      <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-black border border-zinc-800/50 rounded-2xl shadow-2xl w-full h-full flex flex-col md:flex-row relative overflow-hidden">

        {/* Close Button */}
        <button
          onClick={closeViewer}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-all z-20 bg-black/50 hover:bg-black/70 backdrop-blur-sm rounded-md p-2 hover:scale-105"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Toggle Info Panel Button */}
        <button
          onClick={() => setShowInfoPanel(!showInfoPanel)}
          className="absolute top-4 right-16 text-zinc-400 hover:text-white transition-all z-20 bg-black/50 hover:bg-black/70 backdrop-blur-sm rounded-md p-2 hover:scale-105"
          aria-label={showInfoPanel ? 'Ocultar información' : 'Mostrar información'}
          title={showInfoPanel ? 'Ocultar información' : 'Mostrar información'}
        >
          {showInfoPanel ? (
            <EyeOff className="w-5 h-5" />
          ) : (
            <Eye className="w-5 h-5" />
          )}
        </button>

        {/* Counter Badge */}
        {items.length > 1 && (
          <div className="absolute top-4 left-4 z-20 bg-black/50 backdrop-blur-sm rounded-md px-3 py-1.5 text-sm font-medium text-zinc-200 border border-zinc-700/50">
            {currentIndex + 1} / {items.length}
          </div>
        )}

        {/* Media Section */}
        <div className={`${showInfoPanel ? 'w-full md:w-3/4' : 'w-full'} h-1/2 md:h-full bg-gradient-to-br from-black to-zinc-950 flex items-center justify-center relative transition-all duration-300`}>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-800/10 via-transparent to-transparent pointer-events-none" />

          {/* Media Display */}
          <div className="relative z-0 max-w-full max-h-full p-4 sm:p-8">
            <MediaDisplay item={currentItem} displayUrl={displayUrl} isLoading={isLoading} isError={isError} />
          </div>

          {/* Navigation Buttons */}
          {items.length > 1 && (
            <>
              <button
                onClick={prevItem}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all z-10 hover:scale-110"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                onClick={nextItem}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all z-10 hover:scale-110"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </>
          )}

          {/* Actions Bar (bottom) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-lg p-2 border border-zinc-700/50">
            <DownloadMenu item={currentItem} displayUrl={displayUrl} />
            <button
              onClick={handleDelete}
              className="p-2 text-zinc-400 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors"
              title="Eliminar"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Info Panel */}
        {showInfoPanel && currentItem && (
          <InfoPanel item={currentItem} />
        )}
      </div>
    </div>
  );
};
