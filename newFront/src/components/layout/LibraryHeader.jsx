import React from 'react';
import { useLibraryStore } from '../../store/useLibraryStore';
import { LayoutGrid, List, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const LibraryHeader = ({ onToggleFilters }) => {
  const { t } = useTranslation('library');
  const {
    view,
    toggleView,
    filterStatus,
    filterProjectId,
    filterMediaType
  } = useLibraryStore();

  // Helper to count active filters
  const activeFiltersCount = [
    filterStatus,
    filterProjectId,
    filterMediaType
  ].filter(Boolean).length;

  return (
    <div className="p-4 flex items-center justify-between bg-transparent">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">{t('title')}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* View Toggler */}
        <div className="flex items-center bg-neutral-100 dark:bg-neutral-800/50 rounded-md p-1">
          <button
            onClick={() => view !== 'grid' && toggleView()}
            className={`p-1.5 rounded-sm transition-all ${view === 'grid' 
              ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'}`}
            aria-label={t('view.grid')}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            onClick={() => view !== 'list' && toggleView()}
            className={`p-1.5 rounded-sm transition-all ${view === 'list' 
              ? 'bg-white dark:bg-neutral-700 shadow-sm text-primary-500' 
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'}`}
            aria-label={t('view.list')}
          >
            <List size={18} />
          </button>
        </div>

        {/* Filter Toggle Button */}
        <button
          onClick={onToggleFilters}
          className={`relative flex items-center gap-2 px-3 py-2 rounded-md border transition-colors ${
            activeFiltersCount > 0 
              ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300'
              : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700'
          }`}
        >
          <Filter size={18} />
          <span className="text-sm font-medium">{t('filters.title')}</span>
          {activeFiltersCount > 0 && (
            <span className="flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primary-500 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};



export default LibraryHeader;
