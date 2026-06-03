import { create } from 'zustand';
import { supabase } from '../lib/supabase'; // Import supabase client

export const usePlansStore = create((set, get) => ({
  plans: [],
  isLoading: true,
  error: null,

  fetchPlans: async (forceReload = false) => {
    const { plans } = get();
    if (!forceReload && plans.length > 0) {
      console.log('[usePlansStore] Plans already loaded, skipping fetch.');
      return;
    }
    console.log('[usePlansStore] Fetching plans...');
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('price_monthly', { ascending: true });

      if (error) throw error;

      console.log('[usePlansStore] Successfully fetched plans:', data);
      set({
        plans: data || [],
        isLoading: false,
      });
    } catch (error) {
      console.error('[usePlansStore] Failed to fetch plans:', error);
      set({ error: error.message, isLoading: false });
    }
  },
}));
