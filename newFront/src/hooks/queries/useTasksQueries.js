import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';

const TASK_QUERIES = {
  taskList: 'taskList',
};

/**
 * Hook de React Query para obtener la lista paginada de tareas.
 * @param {{ page: number, pageSize: number, filters: object }} options - Opciones de paginación y filtros.
 */
export const useListTasks = ({ page = 1, pageSize = 20, filters = {} }) => {
  return useQuery({
    queryKey: [TASK_QUERIES.taskList, { page, pageSize, filters }],
    queryFn: async () => {
      const queryParams = new URLSearchParams({
        page,
        pageSize,
        ...filters,
      });
      return apiClient(`/tasks?${queryParams.toString()}`);
    },
    keepPreviousData: true, // Útil para paginación infinita o "cargar más"
  });
};

/**
 * Hook de React Query para la mutación de crear una nueva tarea.
 */
export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, family }) => {
      let endpoint = '/tasks'; // Default fallback

      switch (family) {
        case 'gemini':
          endpoint = '/generation/gemini';
          break;
        case 'imagen':
          endpoint = '/generation/imagen';
          break;
        case 'veo':
          endpoint = '/generation/veo';
          break;
        case 'upscale':
          endpoint = '/image/upscale';
          break;
        default:
          console.warn(`Unknown family '${family}', falling back to /tasks`);
      }

      return apiClient(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      // Invalidar la caché de la lista de tareas para forzar una recarga.
      queryClient.invalidateQueries([TASK_QUERIES.taskList]);
    },
  });
};
