import { create } from 'zustand';
import { supabase } from '../lib/supabase'; // Importa el cliente de Supabase

export const useModelsStore = create((set, get) => ({
  models: [], // Almacenará la lista de modelos de la API
  isLoading: true,
  error: null,

  setModels: (modelsData) => set({ models: modelsData, isLoading: false, error: null }),
  setLoading: () => set({ isLoading: true }),
  setError: (error) => set({ error, isLoading: false }),

  fetchModels: async (forceReload = false) => {
    const { models } = get();
    if (!forceReload && models.length > 0) {
      console.log('[useModelsStore] Models already loaded, skipping fetch.');
      return;
    }
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true);

      if (error) {
        throw error;
      }

      // Parsear el campo 'parameters' de forma segura
      const parsedModels = data.map(model => {
        let parameters = model.parameters;
        if (typeof parameters === 'string') {
          try {
            parameters = JSON.parse(parameters);
          } catch (e) {
            console.warn(`Failed to parse parameters for model ${model.id}`, e);
            parameters = {}; // Fallback to empty object
          }
        }
        return { ...model, parameters };
      });

      set({ models: parsedModels, isLoading: false });
    } catch (error) {
      console.error('Error fetching AI models:', error);
      set({ error: error.message, isLoading: false });
    }
  },
}));

// ===== OPTIMIZED SELECTORS =====
// These selectors help prevent unnecessary re-renders by allowing components
// to subscribe only to the specific data they need.

/**
 * Selector to get a specific model by ID.
 * @param {string} modelId - The model ID to find
 * @returns {function} Selector function
 */
export const selectModelById = (modelId) => (state) => {
  return state.models.find(m => m.id === modelId);
};

/**
 * Selector to get only active models.
 * @param {object} state - Zustand state
 * @returns {Array} Array of active models
 */
export const selectActiveModels = (state) => {
  return state.models.filter(m => m.is_active);
};

/**
 * Selector to get models count.
 * @param {object} state - Zustand state
 * @returns {number} Number of models
 */
export const selectModelsCount = (state) => state.models.length;

/**
 * Selector to get loading state.
 * @param {object} state - Zustand state
 * @returns {boolean} Loading state
 */
export const selectModelsLoading = (state) => state.isLoading;

/**
 * Selector to get error state.
 * @param {object} state - Zustand state
 * @returns {string|null} Error message
 */
export const selectModelsError = (state) => state.error;

/**
 * Selector to get just the models array.
 * Use this with shallow comparison to prevent unnecessary re-renders.
 * @param {object} state - Zustand state
 * @returns {Array} Models array
 */
export const selectModels = (state) => state.models;
