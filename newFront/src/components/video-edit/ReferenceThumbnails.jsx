import React from 'react';
import { Plus, X } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';

const ReferenceThumbnail = ({ image, onRemove }) => {
  const { displayUrl } = useMediaUrl(image);
  // Fallback to direct properties if useMediaUrl returns null (e.g. for simple objects)
  const finalUrl = displayUrl || image.url || image.asset_url;

  return (
    <div className="relative w-16 h-16 rounded-md overflow-hidden border border-border flex-shrink-0 group bg-background-secondary">
      {finalUrl ? (
        <img
          src={finalUrl}
          alt="Reference"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 text-xs text-text-secondary">
          No Img
        </div>
      )}
      <button
        onClick={() => onRemove(image.id)}
        className="absolute top-1 right-1 p-0.5 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <X size={12} className="text-white" />
      </button>
    </div>
  );
};

export const ReferenceThumbnails = ({ images, selectedTool, onRemove, onAdd }) => {
  const maxImages = selectedTool === 'images' ? 4 : 2;
  const canAddMore = images.length < maxImages;

  return (
    <div className="flex items-center gap-2">
      {images.map((image) => (
        <ReferenceThumbnail key={image.id} image={image} onRemove={onRemove} />
      ))}

      {canAddMore && (
        <button
          onClick={() => onAdd(selectedTool === 'images' ? 'reference' : 'ingredient')}
          className="w-16 h-16 rounded-md border-2 border-dashed border-neutral-300 dark:border-white/20 hover:border-primary-500/50 flex items-center justify-center transition-colors flex-shrink-0"
        >
          <Plus size={20} className="text-neutral-400" />
        </button>
      )}
    </div>
  );
};
