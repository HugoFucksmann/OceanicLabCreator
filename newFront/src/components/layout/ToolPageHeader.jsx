import React, { useCallback } from 'react';
import { ArrowLeft, LayoutGrid, List } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProjectSelector } from './ProjectSelector';
import { useLibraryStore } from '../../store/useLibraryStore';

export const ToolPageHeader = ({ mobileResultControls, showViewSwitcher = true }) => {
  const navigate = useNavigate();
  const { view, toggleView } = useLibraryStore();

  const handleBack = useCallback(
    (e) => {
      e?.stopPropagation();
      navigate('/dashboard');
    },
    [navigate],
  );

  return (
    <>
      {/* Top Bar for navigation and project selection - DESKTOP */}
      <div className="hidden lg:flex items-center justify-between px-6 py-4 flex-shrink-0 bg-transparent">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-base font-semibold text-neutral-600 dark:text-neutral-400 hover:text-primary-500 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <div className="flex items-center gap-3">
          {/* View Toggler */}
          {showViewSwitcher && (
            <div className="flex items-center bg-neutral-100 dark:bg-neutral-800/50 rounded-md p-1 mr-2">
              <button
                onClick={() => view !== 'grid' && toggleView()}
                className={`p-1.5 rounded-sm transition-all ${view === 'grid' 
                  ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
                  : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'}`}
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => view !== 'list' && toggleView()}
                className={`p-1.5 rounded-sm transition-all ${view === 'list' 
                  ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
                  : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'}`}
                aria-label="List view"
              >
                <List size={16} />
              </button>
            </div>
          )}
          <ProjectSelector />
        </div>
      </div>

      {/* Mobile Top Bar - Back and Project Selector */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-transparent flex-shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={handleBack}
            className="p-1.5 -ml-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
          </button>
          {mobileResultControls}
        </div>
        <div className="flex-shrink-0 flex items-center gap-2">
          {/* Mobile View Toggler */}
          {showViewSwitcher && (
            <div className="flex items-center bg-neutral-100 dark:bg-neutral-800/50 rounded-md p-0.5">
              <button
                onClick={() => view !== 'grid' && toggleView()}
                className={`p-1 rounded-sm transition-all ${view === 'grid' 
                  ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
                  : 'text-neutral-500'}`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                onClick={() => view !== 'list' && toggleView()}
                className={`p-1 rounded-sm transition-all ${view === 'list' 
                  ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
                  : 'text-neutral-500'}`}
              >
                <List size={14} />
              </button>
            </div>
          )}
          <ProjectSelector />
        </div>
      </div>
    </>
  );
};
