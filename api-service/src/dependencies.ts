// src/dependencies.ts
import { createClient, SupabaseClientType } from '@oceaniclab/shared';

/**
 * This is a simple dependency container for the api-service.
 */
export interface AppDependencies {
  supabase: SupabaseClientType;
}

// Explicitly create a Supabase client with the service role key for the API service
// to ensure it has the necessary admin privileges.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// --- DEPURACIÓN: Verificar las variables de entorno cargadas ---
console.log('--- INICIALIZANDO CLIENTE SUPABASE (API Service) ---');
console.log(`URL: ${supabaseUrl}`);
console.log(`Service Key (primeros 5 caracteres): ${supabaseServiceKey?.substring(0, 5)}...`);
console.log('----------------------------------------------------');
// --- FIN DEPURACIÓN ---

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Supabase URL or Service Role Key is not defined in .env file');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  },
  db: {
    schema: 'public'
  }
});

export const dependencies: AppDependencies = {
  supabase: supabaseAdmin,
};
