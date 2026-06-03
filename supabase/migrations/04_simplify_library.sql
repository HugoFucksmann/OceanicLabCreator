-- MIGRATION 04: Simplify Library and Task Schema
-- This migration removes the redundant `library_items` table and simplifies the `tasks` table.
-- The `tasks` table will now be the single source of truth for a user's generation history,
-- making the `is_saved` flag and a separate library table unnecessary.

-- Step 1: Drop the foreign key constraint from tasks to library_items if it exists,
-- and any other dependent objects. The initial schema shows the dependency from library_items to tasks.
-- We will first drop the library_items table which should cascade dependencies.

DROP TABLE IF EXISTS public.library_items;

-- Step 2: Remove the now-unnecessary columns from the tasks table.
-- `is_saved` is removed because all completed tasks are now considered part of the user's history.
-- `storage_path` is redundant as this information is stored within the `results` JSONB field.

ALTER TABLE public.tasks
DROP COLUMN IF EXISTS is_saved,
DROP COLUMN IF EXISTS storage_path;
