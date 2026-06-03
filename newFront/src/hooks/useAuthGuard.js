import { useCallback } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useUIStore } from '../store/useUIStore';

/**
 * Hook para proteger acciones que requieren autenticación.
 * Si el usuario no está autenticado, abre el modal de login.
 * 
 * @returns {Function} guardAction - Función que ejecuta una acción solo si el usuario está autenticado
 */
export const useAuthGuard = () => {
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const openLoginModal = useUIStore((state) => state.openLoginModal);

  /**
   * Ejecuta una acción solo si el usuario está autenticado.
   * Si no está autenticado, abre el modal de login.
   * 
   * @param {Function} action - La acción a ejecutar si está autenticado
   * @returns {*} El resultado de la acción, o undefined si no está autenticado
   */
  const guardAction = useCallback(
    (action) => {
      if (isAuthenticated) {
        return action();
      } else {
        openLoginModal();
        return undefined;
      }
    },
    [isAuthenticated, openLoginModal]
  );

  return { guardAction, isAuthenticated };
};
