import { supabase } from '../lib/supabase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/**
 * Cliente de fetch personalizado que gestiona la autenticación y los errores.
 *
 * @param {string} endpoint - El endpoint de la API al que llamar (ej. '/tasks').
 * @param {object} [options={}] - Opciones de fetch (method, body, etc.).
 * @returns {Promise<any>} Los datos de la respuesta en formato JSON.
 * @throws {Error} Si la respuesta de la red no es 'ok'.
 */
export const apiClient = async (endpoint, options = {}) => {
  const { data: { session } } = await supabase.auth.getSession();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(errorData.message || 'Ocurrió un error en la solicitud a la API.');
  }

  return response.json();
};
