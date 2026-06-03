import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../store/useUserStore';

import { authService } from '../services/authService';

/**
 * Hook that manages the core Supabase authentication state.
 * It listens for auth state changes and updates the user store with the session.
 * It does NOT fetch profile data, which is handled separately.
 */
export const useSupabaseAuthListener = () => {
  const setSession = useUserStore((state) => state.setSession);
  const setAuthLoading = useUserStore((state) => state.setAuthLoading);
  const logout = useUserStore((state) => state.logout);
  const queryClient = useQueryClient();

  const handleAuthStateChange = useCallback(
    (event, session) => {
      console.log(`[AuthListener] Auth Event: ${event}`);

      // Set the session for all sign-in events
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
        setSession(session);
      }

      // Clear local data on sign out
      if (event === 'SIGNED_OUT') {
        logout();
        queryClient.clear(); // Clear all react-query caches
      }

      // The first event on load is either INITIAL_SESSION or SIGNED_OUT.
      // After either of these, the initial auth check is complete.
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
        setAuthLoading(false);
      }
    },
    [setSession, logout, setAuthLoading, queryClient]
  );

  useEffect(() => {
    const { data: authListener } = authService.onAuthStateChange(handleAuthStateChange);

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [handleAuthStateChange]);
};

