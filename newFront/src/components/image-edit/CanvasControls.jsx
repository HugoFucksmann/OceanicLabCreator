import React from 'react';
import { ZoomIn, ZoomOut, LocateFixed } from 'lucide-react';
import { useCanvasZoom } from '../../hooks/image-edit/useCanvasZoom';

const ControlButton = ({ onClick, title, children }) => (
  <button
    onClick={onClick}
    title={title}
    className="p-2 bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg shadow-lg backdrop-blur-sm transition-colors border border-neutral-700/50"
  >
    {children}
  </button>
);

export const CanvasControls = ({ stageRef, onCenter }) => {
  const { handleZoom } = useCanvasZoom(stageRef);

  return (
    <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
      <ControlButton onClick={() => handleZoom({ direction: 'in' })} title="Zoom In">
        <ZoomIn size={20} />
      </ControlButton>
      <ControlButton onClick={() => handleZoom({ direction: 'out' })} title="Zoom Out">
        <ZoomOut size={20} />
      </ControlButton>
      <ControlButton onClick={onCenter} title="Center View">
        <LocateFixed size={20} />
      </ControlButton>
    </div>
  );
};
