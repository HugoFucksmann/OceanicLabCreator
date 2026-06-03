import React from 'react';
import { X, CheckSquare, Square, Trash2 } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { useLibraryActions } from '../hooks/useLibraryActions';
import { useLibraryQuery } from '../hooks/useLibraryQuery';
import { useTranslation } from 'react-i18next';

export const SelectionActionsBar = () => {
  const { t } = useTranslation('common');
  const { selectedIds, clearSelection, selectAll } = useLibraryStore();
  const { deleteSelectedTasks } = useLibraryActions();
  const { tasks } = useLibraryQuery();

  const selectedCount = selectedIds.size;
  const totalCount = tasks?.length || 0;
  const allSelected = selectedCount > 0 && selectedCount === totalCount;

  const handleToggleSelectAll = () => {
    if (allSelected) {
      clearSelection();
    } else {
      const allTaskIds = tasks.map(t => t.id);
      selectAll(allTaskIds);
    }
  };

  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className="absolute top-0 left-0 right-0 z-40 animate-fade-in-fast">
      <div className="bg-primary-500/10 backdrop-blur-sm border-b border-primary-500/20">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          {/* Left section: Close button and selection info */}
          <div className="flex items-center gap-3">
            <button
              onClick={clearSelection}
              className="flex items-center justify-center w-8 h-8 rounded-md hover:bg-primary-500/20 transition-colors"
              aria-label={t('actions.clearSelection')}
            >
              <X className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-primary-700 dark:text-primary-300">
                {selectedCount}
              </span>
              <span className="text-sm text-primary-600 dark:text-primary-400 hidden sm:inline">
                {selectedCount === 1 ? t('selection.itemSelected') : t('selection.itemsSelected')}
              </span>
            </div>
          </div>

          {/* Right section: Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleSelectAll}
              className="flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-md text-primary-700 dark:text-primary-300 hover:bg-primary-500/20 transition-colors"
              aria-label={allSelected ? t('actions.deselectAll') : t('actions.selectAll')}
            >
              {allSelected ? (
                <Square className="w-4 h-4" />
              ) : (
                <CheckSquare className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">
                {allSelected ? t('actions.deselectAll') : t('actions.selectAll')}
              </span>
            </button>

            <button
              onClick={deleteSelectedTasks}
              className="flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-md bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
              aria-label={t('actions.deleteSelected')}
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t('actions.delete')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
