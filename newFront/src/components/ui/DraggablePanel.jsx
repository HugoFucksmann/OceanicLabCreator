import React, { useRef, useState, useEffect } from 'react';
import { X, GripVertical } from 'lucide-react';

export const DraggablePanel = ({ 
  title, 
  icon: Icon, 
  onClose, 
  children,
  defaultPosition = { x: 'auto', y: 'auto' },
  className = ''
}) => {
  const panelRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(defaultPosition);
  const dragStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!panelRef.current) return;
    
    const handleMouseMove = (e) => {
      if (!isDragging) return;
      
      const deltaX = e.clientX - dragStart.current.x;
      const deltaY = e.clientY - dragStart.current.y;
      
      setPosition(prev => ({
        x: (typeof prev.x === 'number' ? prev.x : 0) + deltaX,
        y: (typeof prev.y === 'number' ? prev.y : 0) + deltaY,
      }));
      
      dragStart.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleMouseDown = (e) => {
    if (e.target.closest('button, input, select')) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    
    // Initialize position if it's 'auto'
    if (position.x === 'auto' || position.y === 'auto') {
      const rect = panelRef.current.getBoundingClientRect();
      setPosition({
        x: rect.left,
        y: rect.top,
      });
    }
  };

  const positionStyle = position.x !== 'auto' && position.y !== 'auto'
    ? { left: `${position.x}px`, top: `${position.y}px`, right: 'auto' }
    : {};

  return (
    <div
      ref={panelRef}
      className={`absolute bg-background-secondary/95 backdrop-blur-md rounded-lg border border-white/10 shadow-xl z-30 min-w-[250px] ${
        isDragging ? 'cursor-grabbing' : ''
      } ${className}`}
      style={{
        top: position.y === 'auto' ? '1rem' : undefined,
        right: position.x === 'auto' ? '1rem' : undefined,
        ...positionStyle,
      }}
    >
      {/* Draggable Header */}
      <div
        className={`flex items-center justify-between px-4 py-3 border-b border-white/10 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <GripVertical size={16} className="text-neutral-500" />
          {Icon && <Icon size={16} className="text-primary-400" />}
          <h3 className="text-sm font-semibold text-white">{title}</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded transition-colors"
        >
          <X size={16} className="text-neutral-400 hover:text-white" />
        </button>
      </div>

      {/* Panel Content */}
      <div className="p-4">
        {children}
      </div>
    </div>
  );
};
