import React, { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { MediaCard } from './MediaCard'; // Unified component
import { useLibraryStore } from '../../store/useLibraryStore';
import { useModelsStore } from '../../store/useModelsStore';
import { GenerationEmptyState } from './GenerationEmptyState';

/**
 * Simplified GenerationGrid without virtualization.
 * ✅ Uses Unified MediaCard to prevent re-mounts on view switch
 * ✅ Just renders the grid/list - pagination is handled by PaginatedLibraryGrid
 */
const GenerationGrid = React.memo(({ tasks = [], isLoading = false, onCardClick = null }) => {
  const view = useLibraryStore((state) => state.view);
  const selectedIds = useLibraryStore((state) => state.selectedIds);
  const isSelectionMode = useLibraryStore((state) => state.isSelectionMode);
  const toggleSelection = useLibraryStore((state) => state.toggleSelection);
  const models = useModelsStore((state) => state.models);

  // Create a map for faster model lookup
  const modelsMap = useMemo(() => {
    return new Map(models.map(m => [m.id, m.display_name]));
  }, [models]);

  // Loading state
  if (isLoading && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  // Empty state
  if (tasks.length === 0) {
    return <GenerationEmptyState />;
  }

  const containerClass = view === 'grid'
    ? "p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
    : "p-4 space-y-4";

  return (
    <div className="w-full h-full overflow-auto relative">
      <div className={containerClass}>
        {tasks.map((task, index) => {
          const modelId = task.model_id || task.payload?.model_id;
          const modelDisplayName = modelsMap.get(modelId) || modelId || 'Unknown';
          
          return (
            <MediaCard
              key={task.id}
              layout={view}
              item={task}
              itemIndex={index}
              modelDisplayName={modelDisplayName}
              overrideOnClick={onCardClick}
              isSelected={selectedIds.has(task.id)}
              isSelectionMode={isSelectionMode}
              toggleSelection={toggleSelection}
            />
          );
        })}
      </div>

      {/* Bottom fade gradient (only visible in grid view and when content overflows) */}
      {view === 'grid' && tasks.length > 8 && (
        <div className="sticky bottom-0 left-0 right-0 h-16 pointer-events-none 
          bg-gradient-to-t from-white dark:from-zinc-900 via-white/80 dark:via-zinc-900/80 to-transparent"
        />
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Optimized memo comparison
  if (!prevProps.tasks || !nextProps.tasks) {
    return prevProps.tasks === nextProps.tasks;
  }

  if (prevProps.tasks.length !== nextProps.tasks.length) return false;
  if (prevProps.isLoading !== nextProps.isLoading) return false;
  if (prevProps.onCardClick !== nextProps.onCardClick) return false;

  // Check if task IDs or statuses changed
  for (let i = 0; i < prevProps.tasks.length; i++) {
    const prevTask = prevProps.tasks[i];
    const nextTask = nextProps.tasks[i];

    if (!prevTask || !nextTask) return false;
    if (prevTask.id !== nextTask.id) return false;
    if (prevTask.status !== nextTask.status) return false;

    // Check blob stability using timestamp if available, otherwise reference
    const prevBlob = prevTask.file_blob;
    const nextBlob = nextTask.file_blob;
    if (prevBlob !== nextBlob) {
      // If references differ, check if they are logically the same via timestamp
      if (!prevTask.blob_stored_at || !nextTask.blob_stored_at || prevTask.blob_stored_at !== nextTask.blob_stored_at) {
        return false;
      }
    }
  }

  return true;
});

GenerationGrid.displayName = 'GenerationGrid';

export default GenerationGrid;
