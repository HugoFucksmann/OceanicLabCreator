import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useModelsStore, selectModels } from '../store/useModelsStore';
import { useUserStore, selectUserId } from '../store/useUserStore';

/**
 * Hook centralizado para consultar las tareas de la librería desde Dexie.
 *
 * @param {object} [filters] - Opciones para filtrar y ordenar.
 * @param {string} [filters.sortBy='created_at'] - Campo por el que ordenar.
 * @param {'asc' | 'desc'} [filters.order='desc'] - Dirección de la ordenación.
 * @param {string} [filters.filterStatus] - Filtra por el estado de la tarea.
 * @param {string} [filters.filterProjectId] - Filtra por el ID del proyecto.
 * @param {string|string[]} [filters.filterModelFamily] - Filtra por familia de modelo (e.g., 'imagen', ['imagen', 'gemini']). Se aplica en memoria.
 * @param {number} [filters.pageSize=20] - Items por página.
 * @param {number} [filters.page=1] - Número de página actual (1-based).
 * @returns {object} - { tasks: object[], totalCount: number, isLoading: boolean }
 */
export const useLibraryQuery = ({
  sortBy = 'created_at',
  order = 'desc',
  filterStatus,
  filterProjectId,
  filterModelFamily,
  filterMediaType,
  filterToolId,
  pageSize = 20,
  limit, // Alias for pageSize
  page = 1,
} = {}) => {
  const models = useModelsStore(selectModels);
  const userId = useUserStore(selectUserId);

  // Use limit if provided, otherwise fallback to pageSize
  const effectivePageSize = limit || pageSize;

  // Map model IDs to families for filtering
  const modelFamilyMap = useMemo(() => {
    const map = new Map();
    models.forEach(model => {
      map.set(model.id, model.family);
    });
    return map;
  }, [models]);

  const result = useLiveQuery(
    async () => {
      // If filtering by family but no models loaded, return empty (unless filter is optional/empty)
      if (filterModelFamily && modelFamilyMap.size === 0) {
        return { tasks: [], totalCount: 0 };
      }

      let collection = db.tasks.orderBy(sortBy);

      if (order === 'desc') {
        collection = collection.reverse();
      }

      // Apply filters
      collection = collection.filter(task => {
        // 1. User Filter
        if (userId && task.user_id !== userId) return false;
        if (!userId) return false; // Require login

        // 2. Status Filter
        if (filterStatus && task.status !== filterStatus) return false;

        // 3. Project Filter
        if (filterProjectId && task.projectId !== filterProjectId) return false;

        // 4. Model Family / Media Type Filter
        if (filterModelFamily || filterMediaType) {
          let family = task.model_family;

          // Try to deduce family if missing
          if (!family && modelFamilyMap.size > 0) {
            const modelId = task.payload?.model_id || task.model_id;
            family = modelFamilyMap.get(modelId);
          }

          if (!family) return false;

          // Check specific model family
          if (filterModelFamily) {
            if (Array.isArray(filterModelFamily)) {
              if (!filterModelFamily.includes(family)) return false;
            } else {
              if (family !== filterModelFamily) return false;
            }
          }

          // Check media type
          if (filterMediaType) {
            const isImage = ['imagen', 'gemini', 'stable-diffusion'].includes(family);
            const isVideo = ['veo', 'video'].includes(family);

            if (filterMediaType === 'image' && !isImage) return false;
            if (filterMediaType === 'video' && !isVideo) return false;
          }
        }

        // 5. Tool ID Filter
        if (filterToolId && task.toolId !== filterToolId) return false;

        return true;
      });

      // Get total count BEFORE pagination
      const totalCount = await collection.count();

      // Apply pagination
      const offset = (page - 1) * effectivePageSize;
      const tasks = await collection.offset(offset).limit(effectivePageSize).toArray();

      return { tasks, totalCount };
    },
    // Dependencies
    [sortBy, order, filterStatus, filterProjectId, filterModelFamily, filterMediaType, filterToolId, effectivePageSize, page, userId, modelFamilyMap.size] // modelFamilyMap.size is a stable proxy for models changing
  );

  return {
    tasks: result?.tasks || [],
    totalCount: result?.totalCount || 0,
    isLoading: !result,
  };
};
