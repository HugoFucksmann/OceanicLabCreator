import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getActiveSubscription, getTransactions, cancelSubscription } from '../../api/billing';
import { useUIStore } from '../../store/useUIStore';

/**
 * Hook de React Query para obtener la suscripción activa del usuario.
 * @returns {Object} Query object de React Query
 */
export const useSubscriptionQuery = () => {
  return useQuery({
    queryKey: ['subscription'],
    queryFn: getActiveSubscription,
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 1,
    // No mostrar error si no tiene suscripción
    onError: (error) => {
      if (!error.message.includes('not found')) {
        console.error('Error fetching subscription:', error);
      }
    },
  });
};

/**
 * Hook de React Query para obtener el historial de transacciones.
 * @param {Object} params - Parámetros de paginación
 * @param {number} [params.page=1] - Número de página
 * @param {number} [params.limit=10] - Resultados por página
 * @returns {Object} Query object de React Query
 */
export const useTransactionsQuery = ({ page = 1, limit = 10 } = {}) => {
  return useQuery({
    queryKey: ['transactions', page, limit],
    queryFn: () => getTransactions({ page, limit }),
    staleTime: 2 * 60 * 1000, // 2 minutos
    keepPreviousData: true, // Mantener datos previos durante paginación
  });
};

/**
 * Hook de React Query para cancelar suscripción.
 * @returns {Object} Mutation object de React Query
 */
export const useCancelSubscriptionMutation = () => {
  const queryClient = useQueryClient();
  const addToast = useUIStore((state) => state.addToast);

  return useMutation({
    mutationFn: cancelSubscription,
    onSuccess: () => {
      // Invalidar query de suscripción para refrescar
      queryClient.invalidateQueries(['subscription']);
      
      addToast({
        message: 'Suscripción cancelada exitosamente',
        type: 'success',
      });
    },
    onError: (error) => {
      console.error('Error canceling subscription:', error);
      addToast({
        message: error.message || 'Error al cancelar la suscripción',
        type: 'error',
      });
    },
  });
};
