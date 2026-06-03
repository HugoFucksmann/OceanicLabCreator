import React, { useEffect } from 'react';
import { Palette, Minus, Plus, Undo, Redo } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';
import { DraggablePanel } from '../ui/DraggablePanel';

const PRESET_COLORS = [
  '#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF',
  '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#800080'
];

export const BrushPanel = ({ onClose }) => {
  const { 
    brushSize, 
    brushColor, 
    setBrushSize, 
    setBrushColor,
    undo,
    redo,
    layerHistory,
    layerFuture,
    setActiveTool
  } = useImageEditStore();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const handleClose = () => {
    setActiveTool(null);
    onClose?.();
  };

  return (
    <DraggablePanel title="Brush Settings" icon={Palette} onClose={handleClose}>
      {/* Undo/Redo */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={undo}
          disabled={layerHistory.length === 0}
          className="flex-1 flex items-center justify-center p-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors text-white"
          title="Undo (Ctrl+Z)"
        >
          <Undo size={18} />
        </button>
        <button
          onClick={redo}
          disabled={layerFuture.length === 0}
          className="flex-1 flex items-center justify-center p-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors text-white"
          title="Redo (Ctrl+Y)"
        >
          <Redo size={18} />
        </button>
      </div>
      
      {/* Brush Size */}
      <div className="mb-4">
        <label className="text-xs text-neutral-400 mb-2 block">Size: {brushSize}px</label>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setBrushSize(Math.max(1, brushSize - 1))}
            className="p-1 bg-neutral-700 hover:bg-neutral-600 rounded transition-colors"
          >
            <Minus size={14} />
          </button>
          <input
            type="range"
            min="1"
            max="50"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="flex-1"
          />
          <button
            onClick={() => setBrushSize(Math.min(50, brushSize + 1))}
            className="p-1 bg-neutral-700 hover:bg-neutral-600 rounded transition-colors"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Color Picker */}
      <div>
        <label className="text-xs text-neutral-400 mb-2 block">Color</label>
        <div className="grid grid-cols-5 gap-2 mb-2">
          {PRESET_COLORS.map(color => (
            <button
              key={color}
              onClick={() => setBrushColor(color)}
              className={`w-8 h-8 rounded border-2 transition-all ${
                brushColor === color 
                  ? 'border-primary-500 scale-110' 
                  : 'border-neutral-600 hover:border-neutral-400'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
        <input
          type="color"
          value={brushColor}
          onChange={(e) => setBrushColor(e.target.value)}
          className="w-full h-8 rounded cursor-pointer"
        />
      </div>
    </DraggablePanel>
  );
};
