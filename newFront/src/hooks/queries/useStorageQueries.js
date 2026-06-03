import { useMutation } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { db } from '../../db';

/**
 * Hook de React Query para la mutación que renueva una URL firmada.
 *
 * @returns La mutación de React Query.
 */
export const useRenewSignedUrl = () => {
  return useMutation({
    mutationFn: async ({ taskId, storagePath }) => {
      if (!storagePath) {
        throw new Error('No se proporcionó una ruta de almacenamiento (storagePath).');
      }
      // Llamamos al nuevo endpoint del backend
      const response = await apiClient('/storage/renew-url', {
        method: 'POST',
        body: JSON.stringify({ storagePath }),
      });
      return { taskId, ...response }; // response debe incluir { signed_asset_url, signed_asset_url_expires_at }
    },
    onSuccess: (data) => {
      // En caso de éxito, actualizamos la tarea en nuestra base de datos local (Dexie)
      // con la nueva URL firmada y su fecha de expiración.
      const { taskId, signed_asset_url, signed_asset_url_expires_at } = data;
      db.tasks.update(taskId, {
        signed_asset_url,
        signed_asset_url_expires_at,
      }).then(() => {
        console.log(`URL renovada para la tarea ${taskId}`);
      });
    },
    onError: (error) => {
      console.error('Error al renovar la URL firmada:', error);
      // Aquí se podría añadir una notificación al usuario
    },
  });
};
