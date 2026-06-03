import React from 'react';
import { ZoomIn, ZoomOut, LocateFixed } from 'lucide-react';

const ControlButton = ({ onClick, title, children }) => (
  <button
    onClick={onClick}
    title={title}
    className="p-1.5 bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-md shadow-lg backdrop-blur-sm transition-colors border border-neutral-700/50"
  >
    {children}
  </button>
);

export const VideoCanvasControls = ({ onZoomIn, onZoomOut, onCenter }) => {
  return (
    <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5">
      <ControlButton onClick={onZoomIn} title="Zoom In">
        <ZoomIn size={16} />
      </ControlButton>
      <ControlButton onClick={onZoomOut} title="Zoom Out">
        <ZoomOut size={16} />
      </ControlButton>
      <ControlButton onClick={onCenter} title="Center View">
        <LocateFixed size={16} />
      </ControlButton>
    </div>
  );
};
