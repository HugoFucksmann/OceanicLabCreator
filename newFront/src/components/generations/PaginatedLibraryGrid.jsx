import React, { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLibraryQuery } from '../../hooks/useLibraryQuery';
import { useDataSyncer } from '../../hooks/useDataSyncer';
import GenerationGrid from './GenerationGrid';
import SyncButton from '../SyncButton';

/**
 * Wrapper component that adds pagination to GenerationGrid.
 * Handles all pagination logic internally, making it easy to reuse.
 * 
 * @param {object} props
 * @param {object} props.filters - Filters to apply (status, projectId, mediaType, etc.)
 * @param {number} [props.pageSize=20] - Items per page
 * @param {Function} [props.onCardClick] - Optional card click handler
 * @param {boolean} [props.showPagination=true] - Show/hide pagination controls
 * @param {'top' | 'bottom' | 'both'} [props.paginationPosition='bottom'] - Where to show controls
 */
const PaginatedLibraryGrid = ({
  filters = {},
  pageSize = 12,
  onCardClick,
  showPagination = true,
  paginationPosition = 'bottom',
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const { isSyncing, syncData, metadata } = useDataSyncer();

  // Query with pagination
  const { tasks, isLoading, totalCount } = useLibraryQuery({
    ...filters,
    pageSize,
    page: currentPage,
    sortBy: 'created_at',
    order: 'desc',
  });

  const totalPages = Math.ceil(totalCount / pageSize);
  const hasMore = currentPage < totalPages;

  // Handle next page
  const handleNextPage = useCallback(() => {
    if (!hasMore) return;
    setCurrentPage(prev => prev + 1);
  }, [hasMore]);

  // Handle previous page
  const handlePrevPage = useCallback(() => {
    if (currentPage <= 1) return;
    setCurrentPage(prev => prev - 1);
  }, [currentPage]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filters.filterStatus,
    filters.filterProjectId,
    filters.filterMediaType,
    filters.filterModelFamily,
  ]);

  // Pagination UI Component
  const PaginationControls = () => {
    if (!showPagination) return null;

    return (
      <div className="flex items-center justify-between py-4 px-4 border-t border-zinc-200 dark:border-zinc-800">
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          Página {currentPage} de {totalPages || 1}
        </div>

        <div className="flex items-center gap-2">
          {/* Sync Button */}
          <SyncButton
            onSync={syncData}
            isSyncing={isSyncing}
            metadata={metadata}
            compact
          />

          {/* Navigation Buttons */}
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg
              bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300
              hover:bg-zinc-200 dark:hover:bg-zinc-700
              disabled:opacity-40 disabled:cursor-not-allowed
              transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <button
            onClick={handleNextPage}
            disabled={!hasMore || isLoading}
            className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg
              bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300
              hover:bg-zinc-200 dark:hover:bg-zinc-700
              disabled:opacity-40 disabled:cursor-not-allowed
              transition-colors"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          {totalCount} items
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Pagination on top (optional) */}
      {(paginationPosition === 'top' || paginationPosition === 'both') && (
        <PaginationControls />
      )}

      {/* The actual grid - takes remaining space */}
      <div className="flex-1 overflow-hidden">
        <GenerationGrid
          tasks={tasks}
          isLoading={isLoading}
          onCardClick={onCardClick}
        />
      </div>

      {/* Pagination on bottom (default) - always visible when there are tasks */}
      {(paginationPosition === 'bottom' || paginationPosition === 'both') && (
        <PaginationControls />
      )}
    </div>
  );
};

export default PaginatedLibraryGrid;