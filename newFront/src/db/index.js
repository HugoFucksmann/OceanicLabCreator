import Dexie from 'dexie';

/**
 * Define la estructura de la base de datos local usando Dexie.
 */
class OceanicDB extends Dexie {
  tasks; // Declaración de la tabla para que TypeScript la reconozca

  constructor() {
    super('oceanic-lab-v2');
    this.version(1).stores({
      tasks: 'id, created_at, status, projectId',
    });

    this.version(2).stores({
      tasks: 'id, created_at, status, projectId, storage_path, signed_asset_url_expires_at',
    });

    this.version(3).stores({
      tasks: 'id, created_at, status, projectId, storage_path, signed_asset_url_expires_at, [status+is_seen]',
    });

    this.version(4).stores({
      tasks: 'id, created_at, status, projectId, storage_path, signed_asset_url_expires_at, [status+is_seen]',
    });

    this.version(5).stores({
      tasks: 'id, created_at',
    });

    this.version(6).stores({
      tasks: 'id, created_at',
    });

    // Version 7: Add blob_stored_at index for local-first storage
    this.version(7).stores({
      tasks: 'id, created_at, status, blob_stored_at',
    });

    // ✅ FIX #3: Version 8 - Add missing indexes for better query performance
    // - projectId: Used for filtering by project
    // - [status+is_seen]: Compound index for activity queries
    this.version(8).stores({
      tasks: 'id, created_at, status, projectId, blob_stored_at, [status+is_seen]',
    });

    // ✅ Version 9 - Add user_id index for filtering by user
    this.version(9).stores({
      tasks: 'id, created_at, status, projectId, blob_stored_at, user_id, [status+is_seen]',
    });

    // ✅ Version 10 - Add blacklist table for failed sync items
    this.version(10).stores({
      tasks: 'id, created_at, status, projectId, blob_stored_at, user_id, [status+is_seen]',
      blacklist: 'id, reason, created_at',
    });

    // ✅ Version 11 - Add toolId index for granular tool filtering
    this.version(11).stores({
      tasks: 'id, created_at, status, projectId, blob_stored_at, user_id, toolId, [status+is_seen]',
      blacklist: 'id, reason, created_at',
    });

    // ✅ Version 12 - Add blob_full_stored_at index for full-quality blob storage
    // file_blob = thumbnail (for cards), file_blob_full = original (for modal)
    this.version(12).stores({
      tasks: 'id, created_at, status, projectId, blob_stored_at, blob_full_stored_at, user_id, toolId, [status+is_seen]',
      blacklist: 'id, reason, created_at',
    });

    this.tasks = this.table('tasks');
  }
}

export const db = new OceanicDB();

/**
 * Limpia todas las tareas de la base de datos.
 * Útil para el logout de usuario.
 */
export const clearAllTasks = async () => {
  await db.tasks.clear();
  console.log('Task store cleared.');
};

/**
 * Actualiza una tarea específica en la base de datos local.
 * @param {string} id - El ID de la tarea a actualizar.
 * @param {object} updates - Un objeto con los campos a actualizar.
 */
export const updateTask = async (id, updates) => {
  await db.tasks.update(id, updates);
};