import React from 'react';
import { X } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { useMediaUrl } from '../../hooks/useMediaUrl';

const InputThumbnail = ({ img, onRemove }) => {
  // Construct a task-like object for useMediaUrl
  // If img has 'src', we map it to 'asset_url' if not present
  const taskObject = {
    ...img,
    asset_url: img.asset_url || img.src,
    status: 'completed'
  };

  const { displayUrl } = useMediaUrl(taskObject);
  const finalUrl = displayUrl || img.src;

  return (
    <div className="relative group w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border border-white/10 bg-black/50">
      {finalUrl ? (
        <img src={finalUrl} alt="Input" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs text-neutral-500">
          Loading...
        </div>
      )}
      <button
        onClick={() => onRemove(img.id)}
        className="absolute top-1 right-1 p-1 bg-black/50 hover:bg-red-500/80 rounded-full text-white opacity-0 group-hover:opacity-100 transition-all"
      >
        <X size={12} />
      </button>
    </div>
  );
};

export const ExtraInputsPanel = () => {
  const { inputImages, removeInputImage } = useImageEditStore();

  if (inputImages.length === 0) return null;

  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {inputImages.map((img) => (
        <InputThumbnail key={img.id} img={img} onRemove={removeInputImage} />
      ))}
    </div>
  );
};
