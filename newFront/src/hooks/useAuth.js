import { useState } from 'react';
import { useToasts } from './useToasts';
import { useUserStore, selectIsAuthenticated, selectUserProfile } from '../store/useUserStore';
import { authService } from '../services/authService';

/**
 * Hook to manage authentication operations (login, signup, logout).
 * The user's session and profile state are managed by other hooks (useSupabaseAuthListener, useProfile)
 * and this hook reads that state from the central store.
 *
 * @returns {{
 *   profile: object | null,
 *   isAuthenticated: boolean,
 *   login: (credentials: {email, password}) => Promise<void>,
 *   signup: (credentials: {email, password}) => Promise<void>,
 *   logout: () => Promise<void>,
 *   loading: boolean,
 *   error: Error | null
 * }}
 */
export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { addToast } = useToasts();

  // Read state from the central store using selectors
  const isAuthenticated = useUserStore(selectIsAuthenticated);
  const profile = useUserStore(selectUserProfile);

  const login = async ({ email, password }) => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await authService.login(email, password);
      if (error) throw error;
      // The auth listener will handle the rest
    } catch (err) {
      setError(err);
      addToast({ message: err.message, type: 'error' });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async ({ email, password }) => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await authService.signup(email, password);
      if (error) throw error;
      addToast({ message: '¡Cuenta creada! Revisa tu email para confirmar.', type: 'success' });
    } catch (err) {
      setError(err);
      addToast({ message: err.message, type: 'error' });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await authService.logout();
      if (error) throw error;
      // The auth listener will handle clearing the store
    } catch (err) {
      setError(err);
      addToast({ message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return { profile, isAuthenticated, login, signup, logout, loading, error };
};

