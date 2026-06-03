import React, { useCallback } from 'react';
import {
  X,
  Wand2,
  Film,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Eye,
  Trash2,
  LogIn,
} from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useMediaViewerStore } from '../../store/useMediaViewerStore';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, updateTask } from '../../db';
import { useUserStore } from '../../store/useUserStore';

const ACTIVITY_LIMIT = 12;

/**
 * Individual activity item component
 */
const ActivityItem = React.memo(({ item, onViewDetails }) => {
  const { displayUrl, isLoading, isError } = useMediaUrl(item);

  const toolIcons = {
    video: Film,
    image: Wand2,
    default: Wand2,
  };

  const Icon = toolIcons[item.type] || toolIcons.default;

  const handleViewDetails = useCallback(() => {
    if (item) onViewDetails(item);
  }, [item, onViewDetails]);

  // Extract prompt from text part specifically
  const prompt = React.useMemo(() => {
    const parts = item?.payload?.parts;
    if (Array.isArray(parts)) {
      const textPart = parts.find(p => p.type === 'text');
      if (textPart?.data && typeof textPart.data === 'string') {
        return textPart.data.length > 100
          ? textPart.data.substring(0, 100) + '...'
          : textPart.data;
      }
    }
    const fallback = item?.prompt || 'No prompt';
    return typeof fallback === 'string' && fallback.length > 100
      ? fallback.substring(0, 100) + '...'
      : fallback;
  }, [item?.payload?.parts, item?.prompt]);

  return (
    <div className="flex items-start gap-3 p-3 bg-neutral-100 dark:bg-neutral-800/50 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700/50 transition-colors">
      {/* Thumbnail */}
      <div className="flex-shrink-0 w-14 h-14 rounded-md bg-neutral-200 dark:bg-neutral-900 flex items-center justify-center relative overflow-hidden">
        {item.status === 'processing' && (
          <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
        )}
        {item.status === 'failed' && (
          <AlertTriangle className="w-6 h-6 text-red-500" />
        )}
        {item.status === 'completed' && (
          <>
            {isLoading && (
              <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
            )}
            {isError && (
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            )}
            {!isLoading && !isError && displayUrl && (
              <>
                {item.type === 'video' ? (
                  <video
                    src={displayUrl}
                    className="w-full h-full object-cover"
                    muted
                    loop
                    playsInline
                  />
                ) : (
                  <img
                    src={displayUrl}
                    alt={prompt}
                    className="w-full h-full object-cover"
                  />
                )}
              </>
            )}
          </>
        )}
        {(item.status === 'pending' || item.status === 'local') && (
          <Icon className="w-6 h-6 text-neutral-500" />
        )}
      </div>

      {/* Content */}
      <div className="flex-grow min-w-0">
        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">
          {prompt}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-neutral-500 dark:text-neutral-400 capitalize">
            {item.type || 'Unknown'}
          </p>
        </div>

        {/* Status */}
        <div className="mt-1.5">
          {(item.status === 'pending' || item.status === 'local') && (
            <span className="text-xs font-semibold text-neutral-400">
              Pending
            </span>
          )}
          {item.status === 'processing' && (
            <span className="text-xs font-semibold text-primary-500">
              Processing
            </span>
          )}
          {item.status === 'completed' && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-green-500 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Completed
              </span>
              <button
                onClick={handleViewDetails}
                className="flex items-center gap-1 text-xs font-semibold bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-200 px-2 py-0.5 rounded transition-colors"
              >
                <Eye className="w-3 h-3" />
                View
              </button>
            </div>
          )}
          {item.status === 'failed' && (
            <span className="text-xs font-semibold text-red-400">
              Failed: {item.error_message || 'Unknown error'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

ActivityItem.displayName = 'ActivityItem';

/**
 * ActivityCenter - Right sidebar showing recent generation activity
 */
export const ActivityCenter = React.memo(() => {
  const isOpen = useUIStore((state) => state.isActivityCenterOpen);
  const toggleActivityCenter = useUIStore((state) => state.toggleActivityCenter);
  const openLoginModal = useUIStore((state) => state.openLoginModal);
  const { openViewer } = useMediaViewerStore();

  // Get authentication state and user info
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const user = useUserStore((state) => state.user);
  const userId = user?.id;

  // Fetch recent unseen tasks from IndexedDB - ALWAYS runs (not conditional on isOpen)
  const activityItems = useLiveQuery(
    async () => {
      // Don't fetch if not authenticated
      if (!isAuthenticated || !userId) {
        console.log('[ActivityCenter] Not authenticated, skipping query');
        return [];
      }

      console.log('[ActivityCenter] Running query for user:', userId);

      const tasks = await db.tasks
        .orderBy('created_at')
        .reverse()
        .filter(task =>
          // Filter by user_id AND is_seen status
          task.user_id === userId &&
          (task.is_seen === 0 || task.is_seen === undefined)
        )
        .limit(ACTIVITY_LIMIT)
        .toArray();

      console.log('[ActivityCenter] Unseen tasks:', tasks.length, tasks.map(t => ({ id: t.id, status: t.status, is_seen: t.is_seen, created_at: t.created_at })));
      return tasks;
    },
    [isAuthenticated, userId] // Re-run when auth state or user changes
  );

  const handleViewDetails = useCallback((item) => {
    openViewer([item], 0);
    toggleActivityCenter(); // Close activity center after opening viewer
  }, [openViewer, toggleActivityCenter]);

  const handleClose = useCallback(() => {
    toggleActivityCenter();
  }, [toggleActivityCenter]);

  const handleClearCompleted = useCallback(async () => {
    if (!userId) return; // Don't clear if no user

    // Mark all completed tasks as seen instead of deleting them (only for current user)
    const completedTasks = await db.tasks
      .filter(task =>
        task.user_id === userId &&
        task.status === 'completed' &&
        (task.is_seen === 0 || task.is_seen === undefined)
      )
      .toArray();

    const completedIds = completedTasks.map(task => task.id);

    if (completedIds.length > 0) {
      // Batch update for better performance
      await Promise.all(
        completedIds.map(id => updateTask(id, { is_seen: 1 }))
      );
    }
  }, [userId]);

  const isLoading = !activityItems;
  const hasItems = activityItems && activityItems.length > 0;
  const hasCompletedItems = activityItems?.some(item => item.status === 'completed');

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={handleClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 right-0 h-full z-50 transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-center-title"
      >
        <div className="relative w-screen max-w-md h-full bg-[rgb(var(--background-secondary))] border-l border-neutral-200 dark:border-neutral-800 flex flex-col shadow-2xl">
          {/* Header */}
          <header className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800 flex-shrink-0">
            <h2
              id="activity-center-title"
              className="text-lg font-bold text-neutral-900 dark:text-white"
            >
              Activity Center
            </h2>
            <div className="flex items-center gap-2">
              {hasCompletedItems && (
                <button
                  onClick={handleClearCompleted}
                  className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-red-500 dark:hover:text-red-400 transition-colors px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title="Clear completed tasks"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear
                </button>
              )}
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Close activity center"
              >
                <X className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>
          </header>

          {/* Content */}
          <div className="flex-grow p-4 space-y-3 overflow-y-auto">
            {!isAuthenticated ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 dark:text-neutral-400 px-4">
                <LogIn className="w-12 h-12 mb-3 opacity-50" />
                <p className="font-medium text-neutral-700 dark:text-neutral-300">Inicia sesión para ver tu actividad</p>
                <p className="text-sm mt-1 mb-4">Tus generaciones aparecerán aquí</p>
                <button
                  onClick={() => {
                    openLoginModal();
                    handleClose();
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all shadow-lg shadow-cyan-500/20"
                >
                  Iniciar Sesión
                </button>
              </div>
            ) : isLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              </div>
            ) : hasItems ? (
              activityItems.map((item) => (
                <ActivityItem
                  key={item.id}
                  item={item}
                  onViewDetails={handleViewDetails}
                />
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 dark:text-neutral-400 px-4">
                <Wand2 className="w-12 h-12 mb-3 opacity-50" />
                <p className="font-medium">No recent activity</p>
                <p className="text-sm mt-1">Your generations will appear here</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
});

ActivityCenter.displayName = 'ActivityCenter';
