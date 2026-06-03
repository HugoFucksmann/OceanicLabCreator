import { createClient, SupabaseClient } from '@supabase/supabase-js';

export { createClient };

// Define a type for our Supabase client to ensure consistency.
export type SupabaseClientType = SupabaseClient;

let supabaseInstance: SupabaseClientType | null = null;

/**
 * Creates and returns a singleton instance of the Supabase client.
 * This ensures that only one connection pool is created per service.
 * @returns An instance of the Supabase client.
 */
export const getSupabaseClient = (): SupabaseClientType => {
    if (supabaseInstance) {
        return supabaseInstance;
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // --- Temporary Debugging ---
    console.log("--- [SHARED-LIB] Supabase Client Initialization ---");
    console.log(`[SHARED-LIB] Attempting to connect to SUPABASE_URL: "${supabaseUrl}"`);
    console.log(`[SHARED-LIB] Using SUPABASE_SERVICE_ROLE_KEY ending with: "...${supabaseKey ? supabaseKey.slice(-6) : 'NOT_FOUND'}"`);
    console.log("-------------------------------------------------");
    // --- End Temporary Debugging ---

    if (!supabaseUrl) {
        throw new Error('Supabase URL is not defined. Please check your .env file.');
    }
    if (!supabaseKey) {
        throw new Error('Supabase service role key is not defined. Please check your .env file.');
    }

    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
      },
      db: {
        schema: 'public'
      }
    });
    
    return supabaseInstance;
};


