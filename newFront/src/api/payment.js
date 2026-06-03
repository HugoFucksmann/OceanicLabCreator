import { apiClient } from './client';

/**
 * Crea una sesión de pago para suscripción o compra única.
 * @param {Object} params - Parámetros de la sesión de pago
 * @param {'subscription'|'pack'|'storage'} params.type - Tipo de compra
 * @param {string} params.itemId - ID del plan o pack
 * @param {string} [params.billingCycle] - 'monthly' o 'yearly' (solo para suscripciones)
 * @param {string} [params.provider='mercadopago'] - Proveedor de pago
 * @returns {Promise<Object>} Objeto con init_point y sessionId
 */
export const createPaymentSession = async ({
  type,
  itemId,
  billingCycle,
  provider = 'mercadopago'
}) => {
  const endpoint = type === 'subscription'
    ? '/payment/subscriptions'
    : '/payment/one-time-purchase';

  const payload = {
    provider,
    ...(type === 'subscription'
      ? { planId: itemId, billingCycle }
      : { amount: parseFloat(itemId) }  // ✅ itemId es el monto numérico para compras
    ),
  };

  const data = await apiClient(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return data;
};

/**
 * Obtiene el estado de una sesión de pago.
 * @param {string} sessionId - ID de la sesión de pago
 * @returns {Promise<Object>} Objeto con el status de la sesión
 */
export const getPaymentStatus = async (sessionId) => {
  const data = await apiClient(`/payment/status/${sessionId}`);
  return data;
};
