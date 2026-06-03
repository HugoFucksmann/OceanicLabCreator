import React, { useCallback, useMemo } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { useMediaViewerStore } from '../../store/useMediaViewerStore';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { DownloadMenu } from '../ui/DownloadMenu';
import { MediaDisplay } from './MediaDisplay';

// ============= LIST VIEW METADATA (Memoized) =============
const ListMetadata = React.memo(({ item, modelDisplayName }) => {
  const statusLabels = {
    completed: 'Synced',
    pending: 'Pending',
    processing: 'Processing',
    failed: 'Failed',
  };




  const statusColors = {
    completed: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
    pending: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20',
    processing: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
    failed: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
  };

  const params = item?.payload?.parameters || {};
  const aspectRatio = params?.aspect_ratio || params?.aspectRatio;
  const numberOfImages = params?.numberOfImages || params?.sampleCount;

  // ✅ Memoize date formatting
  const formattedDate = useMemo(() =>
    new Date(item.created_at).toLocaleDateString()
    , [item.created_at]);

  return (
    <>
      <div>
        <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 line-clamp-1 mb-1">
          {(() => {
            const parts = item?.payload?.parts;
            if (Array.isArray(parts)) {
              const textPart = parts.find(p => p.type === 'text');
              if (textPart) return textPart.data;
            }
            return item?.prompt || 'Untitled';
          })()}
        </h4>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
          {modelDisplayName}
        </p>
        {(aspectRatio || numberOfImages > 1) && (
          <div className="flex items-center gap-2 mt-1.5">
            {aspectRatio && (
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700/50 px-2 py-0.5 rounded-md">
                {aspectRatio}
              </span>
            )}
            {numberOfImages > 1 && (
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700/50 px-2 py-0.5 rounded-md">
                {numberOfImages} images
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2 py-1 rounded-md font-medium ${statusColors[item.status]}`}>
            {statusLabels[item.status]}
          </span>
          <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
            <Clock className="w-3 h-3" />
            {formattedDate}
          </div>
        </div>
      </div>
    </>
  );
}, (prev, next) => (
  prev.item.status === next.item.status &&
  prev.item.created_at === next.item.created_at &&
  prev.item.payload === next.item.payload &&
  prev.modelDisplayName === next.modelDisplayName
));

ListMetadata.displayName = 'ListMetadata';

// ============= UNIFIED MEDIA CARD =============
export const MediaCard = React.memo(({
  layout = 'grid',
  item,
  itemIndex,
  modelDisplayName,
  overrideOnClick,
  isSelectionMode,
  isSelected,
  toggleSelection
}) => {
  const openViewer = useMediaViewerStore(state => state.openViewer);
  // ✅ Only run one useMediaUrl per item, persisting across layout changes
  const { displayUrl, isLoading, isError } = useMediaUrl(item, true);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const handleCardClick = useCallback((e) => {
    if (e.target.closest('button')) return;

    if (isSelectionMode) {
      toggleSelection(item.id);
    } else if (overrideOnClick) {
      overrideOnClick(item, itemIndex);
    } else {
      openViewer([item], 0);
    }
  }, [isSelectionMode, toggleSelection, item, itemIndex, overrideOnClick, openViewer]);

  const handleDelete = useCallback((e) => {
    e.stopPropagation();
    toggleSelection(item.id);
  }, [toggleSelection, item.id]);

  // ✅ Extract prompt correctly: Find the first 'text' part, ignoring 'image' parts (base64)
  const prompt = useMemo(() => {
    const parts = item?.payload?.parts;
    if (Array.isArray(parts)) {
      const textPart = parts.find(p => p.type === 'text');
      if (textPart?.data && typeof textPart.data === 'string') {
        // Limit to 200 characters for card display
        return textPart.data.length > 200
          ? textPart.data.substring(0, 200) + '...'
          : textPart.data;
      }
    }
    // Fallback
    const fallback = item?.prompt || 'Untitled';
    return typeof fallback === 'string' && fallback.length > 200
      ? fallback.substring(0, 200) + '...'
      : fallback;
  }, [item?.payload?.parts, item?.prompt]);

  // === GRID LAYOUT STYLES ===
  if (layout === 'grid') {
    return (
      <div
        className={`group relative rounded-md shadow-lg cursor-pointer overflow-hidden transition-all duration-200
          ${isSelected
            ? 'ring-4 ring-primary-500 transform scale-[0.98] bg-primary-50 dark:bg-primary-900/20'
            : 'bg-white dark:bg-zinc-800 hover:shadow-xl'
          }
        `}
        onClick={handleCardClick}
        style={{ contain: 'layout style paint' }}
      >
        <MediaDisplay item={item} displayUrl={displayUrl} isLoading={isLoading} isError={isError} layout="grid" />

        {/* Selection Checkbox */}
        {(isSelectionMode || isSelected) && (
          <div className="absolute top-2 left-2 z-30">
            <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${isSelected
              ? 'bg-primary-500 border-primary-500 text-white'
              : 'bg-black/40 border-white/70 text-transparent hover:bg-black/60'
              }`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}

        {/* Hover Overlay with Actions */}
        <div
          className={`absolute inset-0 z-20 pointer-events-none bg-gradient-to-b from-black/80 via-transparent to-transparent 
            ${isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} 
            transition-opacity flex flex-col justify-between p-4`}
        >
          <p className="text-white text-sm font-medium line-clamp-3 pointer-events-none">
            {prompt}
          </p>
          <div className="flex justify-end gap-2 pointer-events-auto">
            {!isSelectionMode && (
              <>
                <DownloadMenu item={item} displayUrl={displayUrl} compact />
                <button
                  onClick={handleDelete}
                  className="p-2 bg-black/50 hover:bg-red-500/80 text-white rounded-lg transition-all backdrop-blur-sm"
                  title="Select to Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // === LIST LAYOUT STYLES ===
  return (
    <div
      onClick={handleCardClick}
      className={`group flex gap-4 p-4 rounded-xl border cursor-pointer transition-colors duration-150
        ${isSelected
          ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 ring-1 ring-primary-500'
          : 'bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700/50 border-zinc-200 dark:border-zinc-700'
        }
      `}
      style={{ contain: 'layout style paint' }}
    >
      {/* Selection Checkbox */}
      {(isSelectionMode || isSelected) && (
        <div className="flex items-center justify-center flex-shrink-0">
          <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected
            ? 'bg-primary-500 border-primary-500 text-white'
            : 'bg-white dark:bg-zinc-700 border-zinc-300 dark:border-zinc-600'
            }`}>
            {isSelected && (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Thumbnail */}
      <div className="flex-shrink-0">
        <MediaDisplay item={item} displayUrl={displayUrl} isLoading={isLoading} isError={isError} layout="list" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <ListMetadata item={item} modelDisplayName={modelDisplayName} />
      </div>

      {/* Actions */}
      <div className="flex items-end gap-2 flex-shrink-0">
        {!isSelectionMode && (
          <>
            <DownloadMenu item={item} displayUrl={displayUrl} compact />
            <button
              onClick={handleDelete}
              className="p-2 text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-lg transition-colors"
              title="Select to Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // ✅ OPTIMIZED Comparison
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.blob_stored_at === nextProps.item.blob_stored_at &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isSelectionMode === nextProps.isSelectionMode &&
    prevProps.itemIndex === nextProps.itemIndex &&
    prevProps.layout === nextProps.layout && // Check layout change
    prevProps.modelDisplayName === nextProps.modelDisplayName
  );
});

MediaCard.displayName = 'MediaCard';
