import { supabase } from '../lib/supabase';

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

export async function createTask(payload) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to create task');
    }

    return response.json();
  } catch (error) {
    console.error('Error creating task:', error);
    throw error;
  }
}

export async function getTasks({ page = 1, pageSize = 20 } = {}) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/tasks?page=${page}&pageSize=${pageSize}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch tasks');
    }

    return response.json(); // Debería devolver un objeto paginado, ej: { items: [], hasNextPage: true }
  } catch (error) {
    console.error('Error fetching tasks:', error);
    throw error;
  }
}

export async function getTaskById(taskId) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Failed to fetch task ${taskId}`);
    }

    return response.json();
  } catch (error) {
    console.error(`Error fetching task ${taskId}:`, error);
    throw error;
  }
}

export async function deleteTask(taskId) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Failed to delete task ${taskId}`);
    }

    // DELETE puede no devolver un cuerpo, o devolver un objeto de éxito
    return response.status === 204 ? { success: true } : response.json();
  } catch (error) {
    console.error(`Error deleting task ${taskId}:`, error);
    throw error;
  }
}

export async function getSignedUrl(taskId) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/signed-url`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Failed to get signed URL for task ${taskId}`);
    }

    return response.json(); // Should return { signedUrl: '...' }
  } catch (error) {
    console.error(`Error getting signed URL for task ${taskId}:`, error);
    throw error;
  }
}

/**
 * Upscale an image
 * @param {Object} payload - Upscale payload with tool_id, model_id, parts, and parameters
 * @returns {Promise<Object>} - Upscaled image result
 */
export async function upscaleImage(payload) {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE_URL}/image/upscale`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to upscale image');
    }

    return response.json();
  } catch (error) {
    console.error('Error upscaling image:', error);
    throw error;
  }
}