import React from 'react';
import { X, Check } from 'lucide-react';
import { useImageEditStore } from '../../store/useImageEditStore';

// Este es un componente de panel de herramientas para la función de dibujo.
// Recibirá una prop `onClose` para cerrarse.
export const DrawPanel = ({ onClose, canvasRef }) => {
  const { 
    brushColor, 
    setBrushColor, 
    brushSize, 
    setBrushSize,
    undo,
    setActiveImage,
    activeImage,
  } = useImageEditStore();

  const handleApply = async () => {
    if (canvasRef.current?.exportComposition) {
      const newImageData = await canvasRef.current.exportComposition();
      // Create a new unique ID for the updated image
      const newId = `${activeImage.id}-draw-${Date.now()}`;
      setActiveImage({ ...activeImage, publicUrl: newImageData, id: newId });
    }
    console.log('Aplicando dibujo...');
    if (onClose) onClose();
  };

  const handleCancel = () => {
    // Revert the drawing by using the undo functionality
    undo();
    console.log('Cancelando dibujo...');
    if (onClose) onClose();
  };

  return (
    <div className="absolute top-20 left-4 bg-background-secondary rounded-lg shadow-lg p-4 w-64 z-30">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold">Herramienta Dibujar</h3>
        <button onClick={handleCancel} className="text-gray-400 hover:text-white">
          <X size={20} />
        </button>
      </div>

      {/* Controles de la herramienta */}
      <div className="space-y-4">
        <div>
          <label htmlFor="brush-color" className="block text-sm font-medium text-gray-300">Color del Pincel</label>
          <input
            id="brush-color"
            type="color"
            value={brushColor}
            onChange={(e) => setBrushColor(e.target.value)}
            className="mt-1 block w-full h-8 border-gray-600 rounded-md"
          />
        </div>
        <div>
          <label htmlFor="brush-size" className="block text-sm font-medium text-gray-300">Tamaño del Pincel: {brushSize}px</label>
          <input
            id="brush-size"
            type="range"
            min="1"
            max="50"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="mt-1 block w-full"
          />
        </div>
        {/* Aquí se pueden añadir más controles como 'Borrador' */}
      </div>

      {/* Acciones */}
      <div className="flex justify-end space-x-2 mt-6">
        <button
          onClick={handleCancel}
          className="px-4 py-2 text-sm font-medium rounded-md text-white bg-gray-600 hover:bg-gray-500"
        >
          Cancelar
        </button>
        <button
          onClick={handleApply}
          className="px-4 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-500 flex items-center"
        >
          <Check size={16} className="mr-1" />
          Aplicar
        </button>
      </div>
    </div>
  );
};
