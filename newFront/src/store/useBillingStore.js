import { create } from 'zustand';
import {
  getActiveSubscription,
  getTransactions,
  cancelSubscription,
  getSubscriptionPlans,
  getCreditPacks
} from '../api/billing';

/**
 * Store de Zustand para gestionar el estado de billing y suscripciones.
 */
export const useBillingStore = create((set, get) => ({
  // State
  subscription: null,
  transactions: [],
  subscriptionPlans: [],
  creditPacks: [],
  isLoadingSubscription: false,
  isLoadingTransactions: false,
  isLoadingPlans: false,
  isLoadingPacks: false,
  error: null,

  // Actions
  setSubscription: (subscription) => set({ subscription }),

  setTransactions: (transactions) => set({ transactions }),

  /**
   * Obtiene la suscripción activa del usuario desde la API.
   */
  fetchSubscription: async () => {
    set({ isLoadingSubscription: true, error: null });
    try {
      const subscription = await getActiveSubscription();
      set({ subscription, isLoadingSubscription: false });
      return subscription;
    } catch (error) {
      console.error('Error fetching subscription:', error);
      set({ error: error.message, isLoadingSubscription: false });
      throw error;
    }
  },

  /**
   * Obtiene el historial de transacciones del usuario.
   * @param {Object} params - Parámetros de paginación
   */
  fetchTransactions: async (params = {}) => {
    set({ isLoadingTransactions: true, error: null });
    try {
      const transactions = await getTransactions(params);
      set({ transactions, isLoadingTransactions: false });
      return transactions;
    } catch (error) {
      console.error('Error fetching transactions:', error);
      set({ error: error.message, isLoadingTransactions: false });
      throw error;
    }
  },

  /**
   * Obtiene los planes de suscripción disponibles.
   */
  fetchPlans: async () => {
    set({ isLoadingPlans: true, error: null });
    try {
      const plans = await getSubscriptionPlans();
      set({ subscriptionPlans: plans, isLoadingPlans: false });
      return plans;
    } catch (error) {
      console.error('Error fetching plans:', error);
      set({ error: error.message, isLoadingPlans: false });
      throw error;
    }
  },

  /**
   * Obtiene los paquetes de créditos disponibles.
   */
  fetchPacks: async () => {
    set({ isLoadingPacks: true, error: null });
    try {
      const packs = await getCreditPacks();
      set({ creditPacks: packs, isLoadingPacks: false });
      return packs;
    } catch (error) {
      console.error('Error fetching packs:', error);
      set({ error: error.message, isLoadingPacks: false });
      throw error;
    }
  },

  /**
   * Cancela la suscripción activa del usuario.
   */
  cancelSubscription: async () => {
    const { subscription } = get();
    if (!subscription) {
      throw new Error('No active subscription to cancel');
    }

    set({ isLoadingSubscription: true, error: null });
    try {
      await cancelSubscription(subscription.id);
      // Refrescar datos
      await get().fetchSubscription();
      return true;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      set({ error: error.message, isLoadingSubscription: false });
      throw error;
    }
  },

  /**
   * Limpia el estado del store (útil para logout).
   */
  clearBillingData: () => set({
    subscription: null,
    transactions: [],
    isLoadingSubscription: false,
    isLoadingTransactions: false,
    error: null,
  }),
}));

// ===== OPTIMIZED SELECTORS =====

/**
 * Selector para obtener planes de suscripción.
 */
export const selectSubscriptionPlans = (state) => state.subscriptionPlans;

/**
 * Selector para obtener paquetes de créditos.
 */
export const selectCreditPacks = (state) => state.creditPacks;

/**
 * Selector para obtener estado de carga de planes.
 */
export const selectPlansLoading = (state) => state.isLoadingPlans;

/**
 * Selector para obtener estado de carga de packs.
 */
export const selectPacksLoading = (state) => state.isLoadingPacks;

/**
 * Selector para obtener suscripción activa.
 */
export const selectActiveSubscription = (state) => state.subscription;

/**
 * Selector para obtener transacciones.
 */
export const selectTransactions = (state) => state.transactions;
