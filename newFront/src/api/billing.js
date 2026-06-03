import { apiClient } from './client';
import { supabase } from '../lib/supabase';

/**
 * Obtiene la suscripción activa del usuario actual.
 * @returns {Promise<Object|null>} Suscripción activa con datos del plan, o null si no tiene.
 */
export const getActiveSubscription = async () => {
  try {
    const data = await apiClient('/billing/subscription');
    return data;
  } catch (error) {
    // Si no tiene suscripción, devolver null en lugar de error
    if (error.message.includes('not found') || error.message.includes('404')) {
      return null;
    }
    throw error;
  }
};

/**
 * Obtiene el historial de transacciones de créditos del usuario.
 * @param {Object} params - Parámetros de paginación
 * @param {number} [params.page=1] - Número de página
 * @param {number} [params.limit=10] - Cantidad de resultados por página
 * @returns {Promise<Array>} Lista de transacciones
 */
export const getTransactions = async ({ page = 1, limit = 10 } = {}) => {
  const data = await apiClient(`/billing/transactions?page=${page}&limit=${limit}`);
  return data;
};

/**
 * Cancela la suscripción activa del usuario.
 * @param {string} subscriptionId - ID de la suscripción a cancelar
 * @returns {Promise<Object>} Resultado de la cancelación
 */
export const cancelSubscription = async (subscriptionId) => {
  const data = await apiClient('/billing/subscription/cancel', {
    method: 'POST',
    body: JSON.stringify({ subscriptionId }),
  });
  return data;
};

/**
 * Obtiene todos los planes de suscripción disponibles desde Supabase.
 * @returns {Promise<Array>} Lista de planes
 */
export const getSubscriptionPlans = async () => {
  const { data, error } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .order('price_monthly', { ascending: true });

  if (error) {
    console.error('Error fetching subscription plans:', error);
    throw new Error('Failed to fetch subscription plans');
  }

  return data || [];
};

/**
 * Obtiene todos los paquetes de créditos disponibles desde Supabase.
 * @returns {Promise<Array>} Lista de paquetes de créditos
 */
export const getCreditPacks = async () => {
  const { data, error } = await supabase
    .from('credit_packs')
    .select('*')
    .eq('is_active', true)
    .order('price', { ascending: true });

  if (error) {
    console.error('Error fetching credit packs:', error);
    throw new Error('Failed to fetch credit packs');
  }

  return data || [];
};

/**
 * Crea una sesión de pago para una suscripción.
 * @param {Object} payload - Datos de la suscripción
 * @param {string} payload.planId - ID del plan
 * @param {string} payload.provider - Proveedor de pago (mercadopago, paddle)
 * @param {string} payload.billingCycle - Ciclo de facturación (monthly, yearly)
 * @returns {Promise<Object>} Datos de la sesión de pago
 */
export const createSubscriptionSession = async (payload) => {
  const data = await apiClient('/payment/subscriptions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data;
};

/**
 * Crea una sesión de pago para una compra única de créditos.
 * @param {Object} payload - Datos de la compra
 * @param {string} payload.packId - ID del paquete de créditos
 * @param {string} payload.provider - Proveedor de pago (mercadopago, paddle)
 * @returns {Promise<Object>} Datos de la sesión de pago
 */
export const createOnetimePurchaseSession = async (payload) => {
  const data = await apiClient('/payment/one-time-purchase', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data;
};

/**
 * Obtiene el estado de una sesión de pago.
 * @param {string} sessionId - ID de la sesión
 * @returns {Promise<Object>} Estado de la sesión
 */
export const getPaymentStatus = async (sessionId) => {
  const data = await apiClient(`/payment/status/${sessionId}`);
  return data;
};
