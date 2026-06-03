import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Type, Image, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const TOOLS = (t) => [
  { value: 'text', label: t('tools.textToVideo'), icon: Type },
  { value: 'images', label: t('tools.imagesToVideo'), icon: Image },
  { value: 'ingredients', label: t('tools.ingredientsToVideo'), icon: Video },
];

export const ToolSelector = ({ selectedTool, setSelectedTool }) => {
  const { t } = useTranslation('videoEdit');
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      // Check if click is outside dropdown AND outside button
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
        buttonRef.current && !buttonRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    // Handle scroll/resize to close dropdown or update position (simpler to close)
    const handleScroll = () => setIsOpen(false);
    const handleResize = () => setIsOpen(false);

    // Add a small delay to prevent immediate closing from the triggering click
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
    }, 10);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && buttonRef.current && dropdownRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const dropdownRect = dropdownRef.current.getBoundingClientRect();

      setDropdownPosition({
        top: buttonRect.top - dropdownRect.height - 8, // Position above button with 8px gap
        left: buttonRect.left,
      });
    }
  }, [isOpen]); // Depend on isOpen to recalculate when opening

  const selectedToolConfig = TOOLS(t).find((t) => t.value === selectedTool);
  const SelectedIcon = selectedToolConfig?.icon;

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-1 py-1 text-xs text-text-primary hover:text-primary-500 transition-colors"
      >
        {SelectedIcon && <SelectedIcon size={14} />}
        <span className="font-medium">{selectedToolConfig?.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-text-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed min-w-[200px] bg-background-secondary border border-border rounded-md shadow-xl overflow-hidden z-[9999]"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
          }}
        >
          {TOOLS(t).map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.value}
                onClick={() => {
                  setSelectedTool(tool.value);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-sm transition-colors flex items-center gap-2 ${selectedTool === tool.value
                    ? 'bg-primary-500 text-white'
                    : 'text-text-primary hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
              >
                <Icon size={14} />
                {tool.label}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
};
