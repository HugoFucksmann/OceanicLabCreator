import React, { useState } from 'react';
import { useUIStore } from '../../store/useUIStore';
import { useLibraryQuery } from '../../hooks/useLibraryQuery';
import GenerationGrid from '../generations/GenerationGrid';
import { X, Filter } from 'lucide-react';
import { FilterSidebar } from '../layout/FilterSidebar';
import { useLibraryStore } from '../../store/useLibraryStore';

const LibrarySelectorModal = () => {
  const {
    isLibrarySelectorOpen,
    closeLibrarySelector,
    librarySelectorConfig
  } = useUIStore();

  const { filterStatus, filterProjectId, filterMediaType } = useLibraryStore();
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);

  const configFilter = librarySelectorConfig.filter;
  const isMediaType = configFilter === 'image' || configFilter === 'video';

  const { tasks, isLoading } = useLibraryQuery({
    // If config filter is a media type (image/video), use filterMediaType. 
    // Otherwise treat it as a specific model family filter.
    filterModelFamily: isMediaType ? undefined : configFilter,
    filterMediaType: isMediaType ? configFilter : filterMediaType,
    filterStatus: filterStatus || 'completed', // Default to completed if no status filter
    filterProjectId,
  });

  const handleSelect = (item) => {
    if (librarySelectorConfig.onSelect) {
      librarySelectorConfig.onSelect(item);
    }
    closeLibrarySelector();
  };

  if (!isLibrarySelectorOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col relative overflow-hidden">

        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-neutral-200 dark:border-neutral-700">
          <h2 className="text-lg font-semibold">Select from Library</h2>
          <div className="flex items-center gap-2">
            {/* Upload Local Button */}
            <label className="cursor-pointer px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md text-sm font-medium flex items-center gap-2 transition-colors">
              <input
                type="file"
                className="hidden"
                accept={configFilter === 'video' ? "video/*" : "image/*"}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const objectUrl = URL.createObjectURL(file);
                    handleSelect({
                      url: objectUrl,
                      asset_url: objectUrl,
                      type: 'local_upload',
                      file: file // Pass file object for further processing if needed
                    });
                  }
                }}
              />
              <span>Upload from Device</span>
            </label>

            <button
              onClick={() => setIsFilterSidebarOpen(true)}
              className="p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center gap-2"
            >
              <Filter size={20} />
              <span className="text-sm font-medium hidden sm:inline">Filters</span>
            </button>
            <button
              onClick={closeLibrarySelector}
              className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-700"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-grow overflow-auto relative">
          <GenerationGrid
            tasks={tasks}
            isLoading={isLoading}
            onCardClick={handleSelect}
          />
        </div>

        {/* Filter Sidebar (Absolute within modal) */}
        <div className={`absolute inset-y-0 right-0 z-10 w-80 transform transition-transform duration-300 ease-in-out ${isFilterSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <FilterSidebar isOpen={isFilterSidebarOpen} onClose={() => setIsFilterSidebarOpen(false)} />
        </div>
      </div>
    </div>
  );
};

export default LibrarySelectorModal;
