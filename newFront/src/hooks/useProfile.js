import { useQuery } from '@tanstack/react-query';
import { useUserStore, selectUserId } from '../store/useUserStore';
import { supabase } from '../lib/supabase';
import { useEffect } from 'react';

/**
 * Fetches the user's detailed profile from the 'profiles' table.
 * @param {string} userId - The ID of the user to fetch the profile for.
 * @returns {Promise<object>} The user profile data.
 */
const fetchUserProfile = async (userId) => {
  console.log('[useProfile] Fetching profile for user:', userId);
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    // PGRST116: JSON object requested, multiple (or no) rows returned
    // This can happen if the profile hasn't been created yet (race condition on signup)
    // 406: Not Acceptable - also can happen when no rows are returned with .single() in some contexts
    if (error.code === 'PGRST116' || error.code === '406') {
      console.warn('[useProfile] Profile not found (PGRST116/406). Returning null.');
      return null;
    }
    
    console.error('[useProfile] Error fetching profile:', error);
    throw new Error(error.message);
  }

  console.log('[useProfile] Profile data received:', data);
  return data;
};

/**
 * Hook to get the current user's detailed profile.
 * It uses React Query to fetch, cache, and manage the profile data.
 * The query is only enabled when a user is logged in.
 * It also updates the Zustand store with the fetched profile.
 */
export const useProfile = () => {
  const userId = useUserStore(selectUserId);
  const setProfile = useUserStore((state) => state.setProfile);

  const {
    data: profile,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['userProfile', userId],
    queryFn: () => fetchUserProfile(userId),
    // The query will only run if a userId is available.
    enabled: !!userId,
    // Optional: Configure caching behavior
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes
  });

  // When the query is successful, update the central Zustand store.
  // This makes the profile data available to components that don't use this hook.
  useEffect(() => {
    if (profile) {
      setProfile(profile);
    }
  }, [profile, setProfile]);

  return { profile, isLoading, isError, error };
};
