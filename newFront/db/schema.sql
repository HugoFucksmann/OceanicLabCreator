-- OceanicLab - newFront Consolidated Schema
-- Version: 1.0
-- Description: This single, idempotent script creates the entire database schema
-- required for the newFront application. It replaces the multiple incremental
-- migration files with a single, optimized source of truth.

-- ========= SETUP: DROP EXISTING OBJECTS (for clean reset) =========
-- This block ensures that running the script multiple times is safe by
-- starting with a clean slate.

DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all triggers on all tables in the public schema
    FOR r IN (SELECT event_object_table, trigger_name FROM information_schema.triggers WHERE trigger_schema = 'public') LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(r.trigger_name) || ' ON ' || quote_ident(r.event_object_table) || ' CASCADE';
    END LOOP;
END $$;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.atomic_debit(uuid, integer, uuid);
DROP FUNCTION IF EXISTS public.refund_credits(uuid, integer, uuid);
DROP FUNCTION IF EXISTS public.cleanup_old_tasks();
DROP FUNCTION IF EXISTS public.get_user_storage_usage();
DROP FUNCTION IF EXISTS public.trigger_set_timestamp();

-- Drop tables, cascading to dependent objects like policies and indexes
DROP TABLE IF EXISTS public.credit_ledger;
DROP TABLE IF EXISTS public.library_items; -- Ensure old table is gone
DROP TABLE IF EXISTS public.tasks;
DROP TABLE IF EXISTS public.subscriptions;
DROP TABLE IF EXISTS public.user_styles;
DROP TABLE IF EXISTS public.profiles;
DROP TABLE IF EXISTS public.plans;
DROP TABLE IF EXISTS public.ai_models;
DROP TABLE IF EXISTS public.processed_webhook_events;
DROP TABLE IF EXISTS public.payment_sessions;
DROP TABLE IF EXISTS public.free_generations;
DROP TABLE IF EXISTS public.provider_credits;

-- Drop ENUM types
DROP TYPE IF EXISTS public.subscription_status;
DROP TYPE IF EXISTS public.task_status;
DROP TYPE IF EXISTS public.payment_session_status;
DROP TYPE IF EXISTS public.credit_transaction_type;
DROP TYPE IF EXISTS public.plan_type;
DROP TYPE IF EXISTS public.library_item_type;

-- ========= EXTENSIONS =========
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;


-- ========= ENUM TYPES =========
CREATE TYPE public.subscription_status AS ENUM ('pending', 'active', 'cancelled', 'past_due', 'incomplete');
CREATE TYPE public.task_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE public.payment_session_status AS ENUM ('pending', 'succeeded', 'failed');
CREATE TYPE public.credit_transaction_type AS ENUM ('subscription_grant', 'one_time_purchase', 'task_debit', 'refund', 'manual_adjustment');
CREATE TYPE public.plan_type AS ENUM ('subscription', 'storage_pack', 'credit_pack');
CREATE TYPE public.library_item_type AS ENUM ('image', 'video'); -- Corresponds to task_type in the new schema


-- ========= TABLES =========

-- Plans Table
CREATE TABLE IF NOT EXISTS public.plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price_monthly NUMERIC(10, 2) NOT NULL,
    price_annually NUMERIC(10, 2) NOT NULL,
    credits_monthly INTEGER NOT NULL,
    credits_annually INTEGER NOT NULL,
    storage_gb INTEGER NOT NULL DEFAULT 0,
    concurrent_generations_limit INTEGER NOT NULL DEFAULT 1,
    active BOOLEAN NOT NULL DEFAULT true,
    plan_type public.plan_type NOT NULL DEFAULT 'subscription',
    mp_preapproval_plan_id TEXT,
    metadata JSONB
);
COMMENT ON TABLE public.plans IS 'Defines available subscription plans, storage, and credit packs.';

-- AI Models Table
CREATE TABLE IF NOT EXISTS public.ai_models (
    id TEXT PRIMARY KEY,
    family TEXT NOT NULL,
    display_name TEXT NOT NULL,
    cost INTEGER NOT NULL DEFAULT 0,
    provider TEXT NOT NULL DEFAULT 'google',
    parameters JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    recommendation_chip TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.ai_models IS 'Catalog of AI models, their costs, families, and parameters.';

-- Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    purchased_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits_expires_at TIMESTAMPTZ,
    storage_limit_gb NUMERIC(10, 2) NOT NULL DEFAULT 5, -- Default storage for free plan
    storage_used_bytes BIGINT NOT NULL DEFAULT 0,
    paddle_customer_id TEXT, -- Example for a payment provider ID
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
COMMENT ON TABLE public.profiles IS 'Stores user-specific data like credits and storage, linked to auth.users.';

-- Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL REFERENCES public.plans(id),
    status public.subscription_status NOT NULL,
    billing_interval TEXT NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    provider TEXT,
    provider_subscription_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.subscriptions IS 'Records user subscriptions to plans.';

-- Tasks Table (Single Source of Truth for Generations)
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL DEFAULT 'default', -- Indexed for efficient filtering
    status public.task_status NOT NULL DEFAULT 'PENDING',
    task_type public.library_item_type NOT NULL,
    task_data JSONB, -- Includes prompt, model, user_parameters etc.
    results JSONB, -- Includes URLs to generated files in storage
    cost INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    file_size_bytes BIGINT, -- Total size of result files
    is_favorite BOOLEAN NOT NULL DEFAULT false, -- For easy filtering in the library
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.tasks IS 'Records all generation tasks. Acts as the user''s library/history.';

-- Credit Ledger Table
CREATE TABLE IF NOT EXISTS public.credit_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    transaction_type public.credit_transaction_type NOT NULL,
    source_id TEXT, -- e.g., task_id, plan_id. Kept as TEXT for flexibility.
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.credit_ledger IS 'Immutable audit log of all credit transactions.';

-- Webhook Event Tracking Table
CREATE TABLE IF NOT EXISTS public.processed_webhook_events (
    event_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id TEXT NOT NULL,
    provider TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (id, provider)
);
COMMENT ON TABLE public.processed_webhook_events IS 'Ensures payment webhooks are processed only once.';

-- Payment Sessions Table
CREATE TABLE IF NOT EXISTS public.payment_sessions (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status public.payment_session_status NOT NULL DEFAULT 'pending',
    provider TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.payment_sessions IS 'Tracks the status of individual payment sessions for frontend polling.';



-- ========= INDEXES =========
CREATE INDEX IF NOT EXISTS idx_tasks_user_id_created_at ON public.tasks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(user_id, project_id); -- Index for filtering by project
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_subscription_per_user ON public.subscriptions(user_id) WHERE (status = 'active');
CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_id ON public.credit_ledger(user_id);

-- Indexes for payment processing
CREATE INDEX IF NOT EXISTS idx_webhook_events_id_provider ON public.processed_webhook_events(provider, id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_id ON public.payment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_status ON public.payment_sessions(user_id, status);


-- ========= FUNCTIONS =========

-- Generic `updated_at` trigger function
CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- `handle_new_user` to create a profile when a new user signs up in `auth.users`
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- `atomic_debit` for safely debiting credits for a task
CREATE OR REPLACE FUNCTION public.atomic_debit(p_user_id uuid, p_cost integer, p_task_id uuid)
RETURNS boolean AS $$
DECLARE
  v_purchased_balance int;
  v_subscription_balance int;
  v_subscription_expires_at timestamptz;
  cost_to_debit int := p_cost;
BEGIN
  -- Validate input
  IF p_cost <= 0 THEN
    RAISE EXCEPTION 'InvalidCost: Cost must be a positive integer.';
  END IF;

  -- Select balances and lock the row for this transaction
  SELECT purchased_credits, subscription_credits, subscription_credits_expires_at
  INTO v_purchased_balance, v_subscription_balance, v_subscription_expires_at
  FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  -- Prioritize subscription credits if they are valid
  IF v_subscription_balance > 0 AND v_subscription_expires_at > NOW() THEN
    IF v_subscription_balance >= cost_to_debit THEN
      UPDATE public.profiles SET subscription_credits = subscription_credits - cost_to_debit WHERE id = p_user_id;
      cost_to_debit := 0;
    ELSE
      cost_to_debit := cost_to_debit - v_subscription_balance;
      UPDATE public.profiles SET subscription_credits = 0 WHERE id = p_user_id;
    END IF;
  END IF;

  -- Use purchased credits for the remainder
  IF cost_to_debit > 0 THEN
    IF v_purchased_balance >= cost_to_debit THEN
      UPDATE public.profiles SET purchased_credits = purchased_credits - cost_to_debit WHERE id = p_user_id;
      cost_to_debit := 0;
    END IF;
  END IF;

  -- If credits are still not covered, raise an exception
  IF cost_to_debit > 0 THEN
    RAISE EXCEPTION 'InsufficientCredits'
        USING ERRCODE = 'P0001',
              DETAIL = 'User ' || p_user_id || ' does not have enough credits for a task costing ' || p_cost;
    RETURN false;
  ELSE
    -- Log the successful transaction
    INSERT INTO public.credit_ledger(user_id, amount, transaction_type, source_id)
    VALUES (p_user_id, -p_cost, 'task_debit', p_task_id::text);
    RETURN true;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- `refund_credits` for refunding a failed task
CREATE OR REPLACE FUNCTION public.refund_credits(p_user_id uuid, p_amount integer, p_task_id uuid)
RETURNS void AS $$
DECLARE
  v_debit_time timestamptz;
  v_subscription_expires_at timestamptz;
BEGIN
  -- Check when the original debit was made
  SELECT cl.created_at INTO v_debit_time
  FROM public.credit_ledger cl
  WHERE cl.user_id = p_user_id AND cl.source_id = p_task_id::text AND cl.transaction_type = 'task_debit'
  ORDER BY cl.created_at DESC LIMIT 1;

  SELECT subscription_credits_expires_at INTO v_subscription_expires_at
  FROM public.profiles WHERE id = p_user_id;

  -- Refund to subscription credits if the debit was recent and subscription is active, else to purchased
  IF v_debit_time IS NOT NULL AND v_debit_time > NOW() - INTERVAL '30 days' AND v_subscription_expires_at IS NOT NULL AND v_subscription_expires_at > NOW() THEN
    UPDATE public.profiles SET subscription_credits = subscription_credits + p_amount WHERE id = p_user_id;
  ELSE
    UPDATE public.profiles SET purchased_credits = purchased_credits + p_amount WHERE id = p_user_id;
  END IF;

  -- Log the refund transaction
  INSERT INTO public.credit_ledger(user_id, amount, transaction_type, source_id, description)
  VALUES (p_user_id, p_amount, 'refund', p_task_id::text, 'Refund for failed task');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- `get_user_storage_usage` RPC function to get storage stats
CREATE OR REPLACE FUNCTION public.get_user_storage_usage()
RETURNS TABLE(used_bytes BIGINT, total_bytes BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.storage_used_bytes AS used_bytes,
        (p.storage_limit_gb * 1024 * 1024 * 1024)::BIGINT AS total_bytes
    FROM public.profiles p
    WHERE p.id = auth.uid();
END;
$$;

-- `cleanup_old_tasks` for scheduled cleanup
CREATE OR REPLACE FUNCTION public.cleanup_old_tasks()
RETURNS void AS $$
BEGIN
  -- Deletes tasks that are older than 7 days and were not saved as favorites.
  -- A more advanced version could also delete files from storage.
  DELETE FROM public.tasks
  WHERE is_favorite = false
    AND status IN ('COMPLETED', 'FAILED')
    AND created_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;



-- ========= TRIGGERS =========

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Triggers for `updated_at`
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();


-- ========= ROW LEVEL SECURITY (RLS) =========

-- Enable RLS on all relevant tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processed_webhook_events ENABLE ROW LEVEL SECURITY;

-- Policies for `profiles`
CREATE POLICY "Users can view and update their own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Policies for `tasks`
CREATE POLICY "Users can manage their own tasks" ON public.tasks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Policies for `subscriptions`
CREATE POLICY "Users can view their own subscriptions" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- Policies for `credit_ledger`
CREATE POLICY "Users can view their own credit transactions" ON public.credit_ledger
  FOR SELECT USING (auth.uid() = user_id);

-- Policies for `payment_sessions`
CREATE POLICY "Users can view their own payment sessions" ON public.payment_sessions
  FOR SELECT USING (auth.uid() = user_id);

-- Policies for `plans` and `ai_models` (public access)
-- The client-side queries are responsible for filtering by active/is_active.
CREATE POLICY "Allow public read access to plans" ON public.plans
  FOR SELECT TO anon, authenticated USING (true);
  
CREATE POLICY "Allow public read access to AI models" ON public.ai_models
  FOR SELECT TO anon, authenticated USING (true);


-- ========= PERMISSIONS =========
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT SELECT ON public.ai_models TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT SELECT ON public.credit_ledger TO authenticated;
GRANT SELECT ON public.payment_sessions TO authenticated;

-- Grant permissions for RPC functions
GRANT EXECUTE ON FUNCTION public.get_user_storage_usage() TO authenticated;

-- The following functions are sensitive and should only be called from a secure backend
GRANT EXECUTE ON FUNCTION public.atomic_debit(uuid, integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_credits(uuid, integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_old_tasks() TO service_role; -- Or to the user running the cron job



-- ========= SEED DATA =========

-- Seed `plans` table
INSERT INTO public.plans (id, name, price_monthly, price_annually, credits_monthly, credits_annually, storage_gb, concurrent_generations_limit, active, plan_type) VALUES
('plan_starter', 'Starter', 15, 144, 750, 7200, 5, 1, true, 'subscription'),
('plan_pro', 'Pro', 40, 384, 2100, 20160, 10, 3, true, 'subscription'),
('plan_creator', 'Creator', 120, 1152, 6600, 63360, 20, 5, true, 'subscription'),
('plan_studio', 'Studio', 260, 2496, 14950, 143520, 50, 10, true, 'subscription')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, price_monthly = EXCLUDED.price_monthly, price_annually = EXCLUDED.price_annually, credits_monthly = EXCLUDED.credits_monthly, credits_annually = EXCLUDED.credits_annually, storage_gb = EXCLUDED.storage_gb, concurrent_generations_limit = EXCLUDED.concurrent_generations_limit;

-- Seed `ai_models` table
INSERT INTO public.ai_models (id, family, display_name, cost, provider, parameters, is_active, recommendation_chip) VALUES
('gemini-2.5-flash-image-preview', 'gemini', 'Gem Image', 16, 'google', '{"aspectRatio":{"values":["1:1","16:9","9:16","3:4","4:3"],"default":"1:1"},"maxInputImages":4}', true, 'recomendado'),
('imagen-4.0-fast-generate-001', 'imagen', 'Imagen Fast', 8, 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"personGeneration":"allow_adult"}', true, ''),
('imagen-4.0-generate-001', 'imagen', 'Imagen Estandar', 12, 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"personGeneration":"allow_adult"}', true, 'recomendado'),
('imagen-4.0-ultra-generate-001', 'imagen', 'Imagen Pro', 16, 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"sampleImageSize":{"values":["1K","2K"],"default":"1K"},"personGeneration":"allow_adult"}', true, ''),
('veo-3.1-fast-generate-preview', 'veo', 'Video Fast', 30, 'google', '{"resolution":{"values":["720p","1080p"],"default":"720p"},"aspectRatio":{"values":["16:9","9:16"],"default":"16:9"},"durationSeconds":{"values":["4","6","8"],"default":"4"}}', true, null),
('veo-3.1-generate-preview', 'veo', 'Video Pro', 65, 'google', '{"resolution":{"values":["720p","1080p"],"default":"1080p"},"aspectRatio":{"values":["16:9","9:16"],"default":"16:9"},"durationSeconds":{"values":["4","6","8"],"default":"8"}}', true, null)
ON CONFLICT (id) DO UPDATE SET
  family = EXCLUDED.family, display_name = EXCLUDED.display_name, cost = EXCLUDED.cost, provider = EXCLUDED.provider, parameters = EXCLUDED.parameters, is_active = EXCLUDED.is_active, recommendation_chip = EXCLUDED.recommendation_chip;

-- ========= REALTIME (for Tasks) =========
-- This ensures the frontend can listen for real-time updates on the tasks table.
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.tasks;
EXCEPTION
    WHEN undefined_object THEN
        -- Do nothing if the table is not in the publication
        NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
EXCEPTION
    WHEN duplicate_object THEN
        -- Do nothing if the table is already in the publication
        RAISE NOTICE 'Table tasks is already part of supabase_realtime publication.';
END $$;


-- End of Script
