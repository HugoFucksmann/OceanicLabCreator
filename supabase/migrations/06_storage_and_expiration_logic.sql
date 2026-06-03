-- MIGRATION 6: Storage Management and Task Expiration Logic

-- ========= NEW FUNCTIONS =========

-- 1. Secure RPC function to get the current user's storage usage.
-- This is callable by authenticated users from the frontend.
CREATE OR REPLACE FUNCTION public.get_user_storage_usage()
RETURNS TABLE(used_bytes BIGINT, total_bytes BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
BEGIN
    -- Note: The used_bytes is calculated from the 'tasks' table, which is the single source of truth.
    -- The 'storage_used_bytes' column in the 'profiles' table is planned for deprecation or to be maintained by triggers,
    -- but calculating it on-the-fly here is always accurate.
    RETURN QUERY
    SELECT
        (SELECT COALESCE(SUM(t.file_size_bytes), 0) FROM public.tasks t WHERE t.user_id = auth.uid()) AS used_bytes,
        (p.storage_limit_gb * 1024 * 1024 * 1024)::BIGINT AS total_bytes
    FROM public.profiles p
    WHERE p.id = auth.uid();
END;
$$;
COMMENT ON FUNCTION public.get_user_storage_usage() IS 'Calculates and returns the storage used and total storage quota for the currently authenticated user.';


-- 2. Task cleanup function for cron job.
-- This function is more robust: it finds tasks older than 72 hours from users WITHOUT an active subscription
-- and correctly deletes the associated file from storage before deleting the database record.
CREATE OR REPLACE FUNCTION public.cleanup_expired_free_tasks()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    task_to_delete RECORD;
BEGIN
    -- Loop through tasks older than 72 hours from users who do not have an active subscription.
    FOR task_to_delete IN
        SELECT t.id, t.storage_path
        FROM public.tasks t
        WHERE t.created_at < NOW() - INTERVAL '72 hours'
          AND NOT EXISTS (
              SELECT 1
              FROM public.subscriptions s
              WHERE s.user_id = t.user_id AND s.status = 'active'
          )
    LOOP
        -- If a storage path exists, attempt to delete the object from the 'generations' bucket.
        IF task_to_delete.storage_path IS NOT NULL THEN
            PERFORM storage.delete_object('generations', task_to_delete.storage_path);
        END IF;

        -- Finally, delete the task record itself.
        DELETE FROM public.tasks WHERE id = task_to_delete.id;

        RAISE NOTICE 'Deleted expired task ID: %', task_to_delete.id;
    END LOOP;
END;
$$;
COMMENT ON FUNCTION public.cleanup_expired_free_tasks() IS 'Scheduled job to delete tasks and associated storage objects for non-subscribed users after 72 hours.';


-- ========= CRON JOB UPDATE =========
-- Unschedules the old job and schedules the new, correct cleanup function to run hourly.
DO $$
BEGIN
    -- Ensure pg_cron is available before attempting to schedule jobs.
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        -- Remove the old job to avoid conflicts or duplicate runs safely.
        BEGIN
            PERFORM cron.unschedule('hourly-task-cleanup');
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Old cron job "hourly-task-cleanup" not found.';
        END;

        -- Schedule the new, correct function to run at the start of every hour.
        PERFORM cron.schedule(
            'hourly-expired-task-cleanup', -- New, more descriptive name
            '0 * * * *',                   -- Runs every hour at minute 0
            'SELECT public.cleanup_expired_free_tasks()'
        );
        RAISE NOTICE 'pg_cron job "hourly-expired-task-cleanup" scheduled successfully.';
    ELSE
        RAISE NOTICE 'pg_cron extension not found. Job scheduling skipped.';
    END IF;
END;
$$;


-- ========= PERMISSIONS =========
-- Grant execution permission on the new RPC function to authenticated users.
GRANT EXECUTE ON FUNCTION public.get_user_storage_usage() TO authenticated;

-- The cleanup function is executed by the superuser running the cron job, so it doesn't need grants.
