import React, { useState } from 'react';
import { useLibraryStore } from '../store/useLibraryStore';
import PaginatedLibraryGrid from '../components/generations/PaginatedLibraryGrid';
import { SelectionActionsBar } from '../components/SelectionActionsBar';
import LibraryHeader from '../components/layout/LibraryHeader';
import { FilterSidebar } from '../components/layout/FilterSidebar';

const LibraryPage = () => {
  const { filterStatus, filterProjectId, filterMediaType } = useLibraryStore();
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);

  return (
    <div className="relative w-full h-screen flex flex-col px-4 sm:px-6 lg:px-8 pt-24 lg:pt-4 overflow-hidden">
      {/* Header section - fixed height */}
      <div className="flex-shrink-0">
        <SelectionActionsBar />
        <LibraryHeader onToggleFilters={() => setIsFilterSidebarOpen(true)} />
      </div>

      {/* Filter sidebar */}
      <FilterSidebar
        isOpen={isFilterSidebarOpen}
        onClose={() => setIsFilterSidebarOpen(false)}
      />

      {/* Main content area - takes remaining space */}
      <div className="flex-1 overflow-hidden">
        <PaginatedLibraryGrid
          filters={{
            filterStatus,
            filterProjectId,
            filterMediaType,
          }}
          pageSize={12}
          showPagination={true}
          paginationPosition="bottom"
        />
      </div>
    </div>
  );
};

export default LibraryPage;