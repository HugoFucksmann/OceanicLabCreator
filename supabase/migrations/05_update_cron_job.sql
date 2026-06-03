-- MIGRATION 05: Update Cron Job (v3 with Wrapper Function)
-- This version wraps the HTTP call in a dedicated function to avoid syntax errors in pg_cron.

DO $$
DECLARE
    project_ref TEXT := 'kcrqlogujcaqrssjvccr';
    cron_secret TEXT := 'aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789';
    api_url TEXT;
BEGIN
    -- Construct the API URL
    api_url := 'https://' || project_ref || '.supabase.co/functions/v1/api-service/tasks/cleanup';

    -- Grant pg_net access if needed
    BEGIN
        GRANT USAGE ON SCHEMA net TO postgres;
    EXCEPTION WHEN duplicate_object THEN
        RAISE NOTICE 'net schema usage already granted.';
    END;

    -- Create the wrapper function that will be called by the cron job.
    EXECUTE format(
        $func$
        CREATE OR REPLACE FUNCTION public.call_cleanup_endpoint()
        RETURNS void
        LANGUAGE plpgsql
        SECURITY DEFINER
        AS $inner$
        BEGIN
            PERFORM net.http_post(
                url:=%L,
                headers:=jsonb_build_object(
                    'Content-Type', 'application/json',
                    'Authorization', 'Bearer ' || %L
                )
            );
        END;
        $inner$;
        $func$,
        api_url,
        cron_secret
    );

    -- Unschedule old jobs to prevent duplicates
    BEGIN
        PERFORM cron.unschedule('hourly-task-cleanup');
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Old cron job "hourly-task-cleanup" not found.';
    END;
    BEGIN
        PERFORM cron.unschedule('hourly-task-cleanup-http');
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Old cron job "hourly-task-cleanup-http" not found.';
    END;

    -- Schedule the new job to call the simple wrapper function.
    PERFORM cron.schedule(
        'hourly-task-cleanup-http',
        '0 * * * *',
        'SELECT public.call_cleanup_endpoint();'
    );

    RAISE NOTICE 'Successfully scheduled new HTTP cron job via wrapper function.';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'An error occurred: %', SQLERRM;
END;
$$;

