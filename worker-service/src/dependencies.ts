// src/dependencies.ts
import { getSupabaseClient, SupabaseClientType } from '@oceaniclab/shared';

/**
 * This is a simple dependency container for the worker-service.
 * It initializes and holds instances of clients (like Supabase)
 * so they can be shared across the application without being re-initialized.
 */
export interface AppDependencies {
  supabase: SupabaseClientType;
}

// Create a single instance of the dependencies for the entire service.
export const createDependencies = (): AppDependencies => ({
  supabase: getSupabaseClient(),
});