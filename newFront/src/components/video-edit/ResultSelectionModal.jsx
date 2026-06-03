import React from 'react';
import { X, Check } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';

const ResultCard = ({ result, onSelect }) => {
  const { displayUrl } = useMediaUrl(result);

  return (
    <div
      onClick={() => onSelect(result)}
      className="relative aspect-video rounded-lg overflow-hidden border-2 border-white/10 hover:border-primary-500 cursor-pointer transition-all group"
    >
      <video
        src={displayUrl}
        className="w-full h-full object-cover"
        muted
        loop
        onMouseOver={(e) => e.target.play()}
        onMouseOut={(e) => e.target.pause()}
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
        <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Check size={24} className="text-white" />
        </div>
      </div>
    </div>
  );
};

export const ResultSelectionModal = ({ isOpen, results, onSelect, onClose }) => {
  if (!isOpen || !results || results.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-background-secondary border border-white/10 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white">
            Select a Result ({results.length} generated)
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X size={20} className="text-neutral-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {results.map((result) => (
              <ResultCard key={result.id} result={result} onSelect={onSelect} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
