import { supabase } from '../lib/supabase';

/**
 * Service to handle all authentication-related interactions with Supabase.
 * Decouples auth logic from React components and hooks.
 */
export const authService = {
    /**
     * Logs in a user with email and password.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<{data, error}>}
     */
    login: async (email, password) => {
        return await supabase.auth.signInWithPassword({ email, password });
    },

    /**
     * Signs up a new user with email and password.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<{data, error}>}
     */
    signup: async (email, password) => {
        return await supabase.auth.signUp({ email, password });
    },

    /**
     * Logs out the current user.
     * @returns {Promise<{error}>}
     */
    logout: async () => {
        return await supabase.auth.signOut();
    },

    /**
     * Gets the current session.
     * @returns {Promise<{data: {session}, error}>}
     */
    getSession: async () => {
        return await supabase.auth.getSession();
    },

    /**
     * Configures the authentication token for Supabase Realtime subscriptions.
     * @param {string|null} token - The access token, or null to clear/use anon.
     */
    setRealtimeAuth: (token) => {
        if (token) {
            supabase.realtime.setAuth(token);
        } else {
            // Use anon key or allow expiration
            supabase.realtime.setAuth(import.meta.env.VITE_SUPABASE_ANON_KEY);
        }
    },

    /**
     * Subscribes to authentication state changes.
     * @param {function} callback - Function to handle auth state changes.
     * @returns {{data: {subscription}}}
     */
    onAuthStateChange: (callback) => {
        return supabase.auth.onAuthStateChange(callback);
    }
};
