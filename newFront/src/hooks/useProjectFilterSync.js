import { useEffect } from 'react';
import { useProjectsStore } from '../store/useProjectsStore';
import { useLibraryStore } from '../store/useLibraryStore';

/**
 * Hook para sincronizar el `activeProjectId` del `useProjectsStore`
 * con el `filterProjectId` del `useLibraryStore`.
 * Se asegura de que la librería siempre muestre los items del proyecto activo.
 */
export const useProjectFilterSync = () => {
  useEffect(() => {
    // Suscribirse a los cambios en activeProjectId del useProjectsStore
    const unsubscribe = useProjectsStore.subscribe(
      (state) => state.activeProjectId,
      (activeProjectId) => {
        // Cuando activeProjectId cambie, actualizar filterProjectId en useLibraryStore
        useLibraryStore.getState().setFilterProjectId(activeProjectId);
      },
      {
        fireImmediately: true, // Ejecutar inmediatamente al suscribirse para establecer el valor inicial
      }
    );

    // Limpiar la suscripción al desmontar el componente
    return () => unsubscribe();
  }, []); // El array de dependencias vacío asegura que el efecto se ejecute una sola vez
};
