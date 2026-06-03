import { useState } from 'react';
import { createPaymentSession } from '../api/payment';
import { useUIStore } from '../store/useUIStore';
import { useAuthGuard } from './useAuthGuard';

/**
 * Hook para gestionar el flujo de pago completo.
 * Maneja la inicialización de sesiones de pago y redirección a proveedores.
 */
export const usePaymentFlow = () => {
  const [paymentLoading, setPaymentLoading] = useState(null);
  const addToast = useUIStore((state) => state.addToast);
  const { guardAction } = useAuthGuard();

  /**
   * Inicia el proceso de pago.
   * Requiere que el usuario esté autenticado.
   * @param {Object} params - Parámetros del pago
   * @param {'subscription'|'pack'|'storage'} params.type - Tipo de compra
   * @param {string} params.itemId - ID del item a comprar
   * @param {string} [params.billingCycle] - Ciclo de facturación (para suscripciones)
   * @param {string} [params.provider='mercadopago'] - Proveedor de pago
   */
  const initiatePayment = async ({ type, itemId, billingCycle, provider = 'mercadopago' }) => {
    // Usar guardAction para asegurar que el usuario esté autenticado
    return guardAction(async () => {
      setPaymentLoading(itemId);
      
      try {
        console.log('[PaymentFlow] Initiating payment:', { type, itemId, billingCycle, provider });
        
        const response = await createPaymentSession({
          type,
          itemId,
          billingCycle,
          provider,
        });

        const { init_point, id: sessionId } = response;

        if (!init_point) {
          throw new Error('No se recibió URL de pago del servidor');
        }

      console.log('[PaymentFlow] Payment session created:', sessionId);
      console.log('[PaymentFlow] Redirecting to:', init_point);

      // Guardar sessionId en localStorage para tracking después de redirect
      localStorage.setItem('payment_session_id', sessionId);
      localStorage.setItem('payment_type', type);
      localStorage.setItem('payment_item_id', itemId);

      // Redirigir al proveedor de pago
      window.location.href = init_point;
    } catch (error) {
      console.error('[PaymentFlow] Payment initiation failed:', error);
      
      addToast({
        message: error.message || 'Error al iniciar el pago. Por favor, intenta de nuevo.',
        type: 'error',
      });
      
      setPaymentLoading(null);
    }
    }); // Close guardAction
  };

  /**
   * Verifica si hay un pago pendiente de procesar (después de redirect).
   * @returns {Object|null} Información del pago pendiente o null
   */
  const getPendingPayment = () => {
    const sessionId = localStorage.getItem('payment_session_id');
    const type = localStorage.getItem('payment_type');
    const itemId = localStorage.getItem('payment_item_id');

    if (sessionId && type && itemId) {
      return { sessionId, type, itemId };
    }

    return null;
  };

  /**
   * Limpia la información de pago pendiente.
   */
  const clearPendingPayment = () => {
    localStorage.removeItem('payment_session_id');
    localStorage.removeItem('payment_type');
    localStorage.removeItem('payment_item_id');
  };

  return {
    initiatePayment,
    paymentLoading,
    getPendingPayment,
    clearPendingPayment,
  };
};
