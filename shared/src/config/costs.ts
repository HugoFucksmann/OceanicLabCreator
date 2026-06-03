// src/config/costs.ts
import { SupabaseClientType } from "../lib/supabaseClient";

const RETRY_INTERVAL_MS = 3000; // 3 seconds

/**
 * @description
 * This file is the single source of truth for the credit cost of every operation in the system.
 */

export const taskCostMap = new Map<string, number>();
let isLoaded = false;

/**
 * Checks if the task costs have been successfully loaded from the database.
 * @returns {boolean} True if costs are loaded, false otherwise.
 */
export function areTaskCostsLoaded(): boolean {
    return isLoaded;
}

/**
 * Loads all task costs from the database into the in-memory map.
 * This should be called at application startup.
 * @param supabase The Supabase client instance.
 */
async function loadTaskCosts(supabase: SupabaseClientType): Promise<void> {
    const { data, error } = await supabase.from('ai_models').select('id, cost');

    if (error) {
        // We wrap the original Supabase error for better context
        throw new Error(`Failed to fetch task costs from database: ${error.message}`);
    }

    if (data) {
        taskCostMap.clear();
        for (const record of data) {
            taskCostMap.set(record.id, record.cost);
        }
        isLoaded = true;
        console.log(`Successfully loaded ${taskCostMap.size} task costs into memory.`);
    }
}

/**
 * Initializes the task cost loading process with infinite retry logic.
 * It will continuously try to load the costs until it succeeds.
 * @param supabase The Supabase client instance.
 * @returns A promise that resolves only upon successful loading.
 */
export function initializeTaskCosts(supabase: SupabaseClientType): Promise<void> {
    return new Promise((resolve) => {
        let attemptCount = 0;

        const attemptLoad = async () => {
            attemptCount++;
            console.log(`Attempting to load task costs (Attempt ${attemptCount})...`);

            try {
                await loadTaskCosts(supabase);
                resolve(); // Success
            } catch (error) {
                const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred";
                console.warn(`[Worker] Failed to load task costs: "${errorMessage}". Retrying in ${RETRY_INTERVAL_MS / 1000} seconds...`);
                setTimeout(() => void attemptLoad(), RETRY_INTERVAL_MS);
            }
        };

        void attemptLoad();
    });
}


/**
 * Retrieves the cost of a specific task from the in-memory map.
 * @param modelIdentifier The unique identifier for the model/task.
 * @returns The cost in credits (points).
 * @throws Error if the model identifier is not found in the map.
 */
export function getTaskCost(modelIdentifier: string): number {
    if (!isLoaded) {
        // This check is a safeguard. In the new flow, the server won't start
        // if costs aren't loaded, so this error should ideally not be reached.
        throw new Error("Task costs have not been loaded into memory.");
    }
    const cost = taskCostMap.get(modelIdentifier);
    if (cost === undefined) {
        // TODO: Consider a default cost or a more graceful error handling
        throw new Error(`Cost not defined for model: ${modelIdentifier}`);
    }
    return cost;
}