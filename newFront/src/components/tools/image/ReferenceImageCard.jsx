import React, { useCallback, memo } from 'react';
import { X } from 'lucide-react';

export const ReferenceImageCard = memo(({ image, onRemove }) => {
  const handleRemove = useCallback(() => {
    onRemove(image.id);
  }, [image.id, onRemove]);

  return (
    <div className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-2 bg-neutral-50 dark:bg-neutral-800/50">
      <div className="relative w-24 h-24 rounded-md overflow-hidden group">
        <img
          src={image.data}
          alt="Reference"
          className="w-full h-full object-contain bg-neutral-100 dark:bg-neutral-900"
        />
        <button
          onClick={handleRemove}
          className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center transition-all shadow-lg opacity-0 group-hover:opacity-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});
