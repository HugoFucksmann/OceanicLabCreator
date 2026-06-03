import { supabase } from '../lib/supabase';

/**
 * Fetches the user's storage usage data via a Supabase RPC call.
 * 
 * @returns {Promise<{usedBytes: number, totalBytes: number}>}
 *          An object containing the used and total storage in bytes.
 * @throws {Error} If the RPC call fails or returns no data.
 */
export const getStorageUsage = async () => {
  const { data, error } = await supabase.rpc('get_user_storage_usage');

  if (error) {
    console.error('Error fetching storage usage:', error);
    throw new Error('No se pudo obtener la información de almacenamiento.');
  }

  // The RPC function returns an array with a single object
  if (!data || data.length === 0) {
    console.warn('Storage usage RPC returned no data.');
    // Return a default state if no data is found (e.g., for a new user)
    return { usedBytes: 0, totalBytes: 0 };
  }

  return {
    usedBytes: data[0].used_bytes,
    totalBytes: data[0].total_bytes,
  };
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Helper para obtener las cabeceras de autenticación
const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  return headers;
};

/**
 * Get signed URLs for multiple GCS paths in a single batch request
 * @param {string[]} gcsPaths - Array of GCS paths
 * @returns {Promise<Array>} - Array of { gcsPath, signedUrl, expiresAt }
 */
export async function getSignedUrlsBatch(gcsPaths) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/storage/signed-url-for-object`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ gcsPaths }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to get signed URLs');
    }

    return response.json();
  } catch (error) {
    console.error('Error getting signed URLs batch:', error);
    throw error;
  }
}
