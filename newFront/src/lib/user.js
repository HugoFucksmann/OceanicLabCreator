import { supabase } from './supabase';

/**
 * Obtiene el perfil de un usuario desde la tabla 'profiles'.
 * @param {string} userId - El ID del usuario de Supabase.
 * @returns {Promise<object|null>} El perfil del usuario o null si no se encuentra.
 */
export const fetchUserProfile = async (userId) => {
  if (!userId) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single(); // .single() devuelve un objeto en lugar de un array y lanza un error si no hay exactamente una fila

    if (error) {
      // Si single() no encuentra una fila, lanza un error. Podemos manejarlo como un perfil no encontrado.
      console.error('Error fetching user profile:', error.message);
      return null;
    }

    return data;
  } catch (err) {
    console.error('An unexpected error occurred fetching user profile:', err);
    return null;
  }
};