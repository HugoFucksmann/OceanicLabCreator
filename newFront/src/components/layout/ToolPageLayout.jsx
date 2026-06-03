import React from 'react';
import { useUIStore } from '../../store/useUIStore';

/**
 * A responsive two-column layout for tool pages.
 * @param {object} props
 * @param {React.ReactNode} props.controls - The component to render in the left control panel.
 * @param {React.ReactNode} props.output - The component to render in the main output area.
 */
export const ToolPageLayout = ({ controls, output }) => {
  const { isToolOutputVisibleOnMobile } = useUIStore();
  const combineClasses = (...classes) => classes.filter(Boolean).join(' ');

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:gap-6 lg:px-6 lg:pb-6 relative overflow-hidden">
      {/* Left Sidebar with Controls */}
      <div
        className={combineClasses(
          // Desktop: Fixed width, scrollable
          'lg:w-[400px] xl:w-[480px]',
          'flex-1 lg:flex-none min-h-0 flex flex-col overflow-y-auto px-4 lg:px-0 pb-20 lg:pb-0', // Added padding bottom for mobile fab/nav
          'scrollbar-thin scrollbar-thumb-neutral-200 dark:scrollbar-thumb-neutral-800'
        )}
      >
        {controls}
      </div>

      {/* Right Output Area */}
      <div
        className={combineClasses(
          // Desktop: Flex grow, takes remaining space
          'lg:flex-1 lg:min-w-0 lg:flex lg:flex-col lg:relative lg:translate-y-0 lg:h-auto lg:bg-transparent lg:shadow-none lg:z-auto',
          
          // Mobile: Fixed bottom sheet behavior
          'fixed inset-x-0 bottom-0 z-40 bg-background-secondary lg:bg-transparent',
          'rounded-t-3xl lg:rounded-none shadow-[0_-4px_20px_rgba(0,0,0,0.1)] lg:shadow-none',
          'transition-transform duration-300 ease-in-out',
          'h-[85vh] lg:h-auto', // Mobile height
          
          // Mobile Visibility Toggle
          isToolOutputVisibleOnMobile ? 'translate-y-0' : 'translate-y-[110%]'
        )}
      >
        {/* Mobile Handle */}
        <div className="lg:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer" onClick={() => useUIStore.getState().toggleToolOutputOnMobile()}>
          <div className="w-12 h-1.5 bg-neutral-300 dark:bg-neutral-700 rounded-full" />
        </div>

        <div className="w-full h-full flex flex-col min-h-0 px-4 lg:px-0 pb-4 lg:pb-0 overflow-hidden">
          {output}
        </div>
      </div>
      
      {/* Mobile Backdrop for Output */}
      {isToolOutputVisibleOnMobile && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-30 backdrop-blur-sm transition-opacity duration-300"
          onClick={() => useUIStore.getState().toggleToolOutputOnMobile()}
        />
      )}
    </div>
  );
};
