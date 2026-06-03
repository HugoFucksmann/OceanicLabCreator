-- ========= SCHEDULED JOBS =========
DO $$
BEGIN
    -- Verificar si pg_cron está disponible y listo
    IF EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
    ) AND EXISTS (
        SELECT 1 FROM pg_proc WHERE proname = 'schedule' AND pronamespace = (
            SELECT oid FROM pg_namespace WHERE nspname = 'cron'
        )
    ) THEN
        -- Limpiar jobs existentes (idempotencia)
        BEGIN
            PERFORM cron.unschedule('daily-task-cleanup');
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
        
        BEGIN
            PERFORM cron.unschedule('hourly-task-cleanup');
        EXCEPTION WHEN OTHERS THEN NULL;
        END;

        -- Programar el job
        PERFORM cron.schedule(
            'hourly-task-cleanup',
            '0 * * * *',
            'SELECT public.cleanup_old_tasks()'
        );
        
        RAISE NOTICE 'pg_cron job scheduled successfully';
    ELSE
        RAISE NOTICE 'pg_cron not ready yet. Job will be scheduled on next reset or in production.';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'pg_cron scheduling skipped: %', SQLERRM;
END;
$$;