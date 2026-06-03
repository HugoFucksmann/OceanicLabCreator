import { create } from 'zustand';

/**
 * Store to manage the user's session (from Supabase Auth) and their detailed profile (from the 'profiles' table).
 */
export const useUserStore = create((set) => ({
  // The Supabase session object. Presence indicates the user is logged in.
  session: null,
  // The user's detailed profile from the 'profiles' table.
  profile: null,
  // Tracks the initial auth check on app load.
  isAuthLoading: true,
  // Derived authentication state for easier access
  isAuthenticated: false,

  // Action to set the session.
  setSession: (session) => set({ session, isAuthenticated: !!session }),

  // Action to set the detailed profile data.
  setProfile: (profile) => set({ profile }),

  // Action to update the loading state.
  setAuthLoading: (loading) => set({ isAuthLoading: loading }),

  // Action to clear everything on logout.
  logout: () => set({ session: null, profile: null, isAuthenticated: false }),
}));

// ===== SELECTORS =====
// Selectors prevent unnecessary re-renders by allowing components to subscribe only to the state they need.

/**
 * Is the user currently authenticated?
 * @returns {boolean}
 */
export const selectIsAuthenticated = (state) => state.isAuthenticated;

/**
 * Is the initial authentication check still running?
 * @returns {boolean}
 */
export const selectIsAuthLoading = (state) => state.isAuthLoading;

/**
 * Get the full Supabase user object from the session.
 * @returns {object|null}
 */
export const selectUser = (state) => state.session?.user ?? null;

/**
 * Get the user's ID.
 * @returns {string|null}
 */
export const selectUserId = (state) => state.session?.user?.id ?? null;

/**
 * Get the detailed user profile data.
 * @returns {object|null}
 */
export const selectUserProfile = (state) => state.profile;

/**
 * Get the user's total available credits.
 * @returns {number}
 */
export const selectUserCredits = (state) => {
  if (!state.profile) return 0;
  return (state.profile.purchased_credits || 0) + (state.profile.subscription_credits || 0);
};

