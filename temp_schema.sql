-- Migration: 01_initial_schema.sql
-- Description: Creates all tables, indexes, and constraints for the final schema.

-- ========= EXTENSIONS =========
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- ========= TABLES =========

-- Stores user profile information, balances, and storage details.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    purchased_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits_expires_at TIMESTAMPTZ,
    storage_limit_gb NUMERIC(10, 2) NOT NULL DEFAULT 0,
    storage_used_bytes BIGINT NOT NULL DEFAULT 0,
    paddle_customer_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
COMMENT ON TABLE public.profiles IS 'Stores user profile information, credit/storage balances, and payment provider IDs.';

-- Defines available subscription plans, including main subscriptions and storage-only plans.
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
    plan_type TEXT NOT NULL DEFAULT 'subscription', -- Differentiates 'subscription' from 'storage'
    mp_preapproval_plan_id TEXT,
    metadata JSONB
);
COMMENT ON TABLE public.plans IS 'Defines available subscription plans (e.g., monthly/annual subscriptions, storage packs).';
COMMENT ON COLUMN public.plans.plan_type IS 'Defines if the plan is a main subscription or a storage-only add-on.';

-- Tracks user subscriptions to plans.
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL REFERENCES public.plans(id),
    status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'cancelled', 'past_due', 'incomplete')),
    billing_interval TEXT NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    provider TEXT,
    provider_subscription_id TEXT UNIQUE,
    paddle_subscription_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.subscriptions IS 'Records each user''s subscription to a plan.';

-- Tracks temporary generation tasks before they are saved to the library.
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    task_type TEXT NOT NULL,
    task_data JSONB,
    results JSONB,
    cost INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    is_saved BOOLEAN NOT NULL DEFAULT false,
    storage_path TEXT,
    file_size_bytes BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.tasks IS 'Records each generation or editing task requested by a user. Unsaved tasks are ephemeral.';

-- Stores metadata for user-saved creations permanently.
CREATE TABLE IF NOT EXISTS public.library_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID UNIQUE,
    gcs_path TEXT NOT NULL UNIQUE,
    prompt TEXT,
    type TEXT NOT NULL,
    size_bytes BIGINT,
    is_favorite BOOLEAN NOT NULL DEFAULT false,
    is_public BOOLEAN NOT NULL DEFAULT false,
    generation_params JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.library_items IS 'Stores metadata for user-saved creations permanently stored in GCS.';

-- An immutable ledger for all credit transactions, ensuring auditability.
CREATE TABLE IF NOT EXISTS public.credit_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    transaction_type TEXT NOT NULL,
    source_id TEXT,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.credit_ledger IS 'Immutable ledger for auditing all credit transactions.';

-- Tracks free image generations for new users.
CREATE TABLE IF NOT EXISTS public.free_generations (
    user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    generation_count SMALLINT NOT NULL DEFAULT 0 CHECK (generation_count <= 3)
);
COMMENT ON TABLE public.free_generations IS 'Tracks the number of free image generations a user has consumed.';
ALTER TABLE public.free_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own free generation count" ON public.free_generations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage free generation data" ON public.free_generations FOR SELECT TO service_role USING (true);

-- Central source of truth for AI models, their costs, and parameters.
CREATE TABLE public.ai_models (
    id TEXT PRIMARY KEY,
    family TEXT NOT NULL,
    display_name TEXT NOT NULL,
    cost INTEGER NOT NULL DEFAULT 0,
    provider TEXT NOT NULL DEFAULT 'google',
    parameters JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    recommendation_chip TEXT, -- Added for UI recommendation chip
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.ai_models IS 'Source of truth for AI models, their costs, families, and configurable parameters.';

-- Stores user-defined style prompts for reuse.
CREATE TABLE IF NOT EXISTS public.user_styles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    prompt TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.user_styles IS 'Stores reusable style prompts created by users.';

-- Tracks payment provider webhook events to prevent duplicate processing.
CREATE TABLE IF NOT EXISTS public.processed_webhook_events (
    id TEXT NOT NULL,
    provider TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, provider)
);
COMMENT ON TABLE public.processed_webhook_events IS 'Ensures payment webhooks are processed only once.';

-- Tracks the status of individual payment sessions for frontend polling.
CREATE TABLE IF NOT EXISTS public.payment_sessions (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
    provider TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.payment_sessions IS 'Tracks the status of individual payment sessions for frontend polling.';

-- Tracks credit balance for third-party AI providers.
CREATE TABLE IF NOT EXISTS public.provider_credits (
    provider_name TEXT PRIMARY KEY,
    balance NUMERIC(12, 4) NOT NULL DEFAULT 0.0,
    alert_threshold NUMERIC(12, 4) NOT NULL DEFAULT 25000.0,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_manual_update_at TIMESTAMPTZ
);
COMMENT ON TABLE public.provider_credits IS 'Tracks credit balance for third-party AI providers.';


-- ========= INDEXES =========
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_subscription_per_user ON public.subscriptions (user_id) WHERE (status = 'active');
CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_id ON public.credit_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_id ON public.payment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_library_items_user_id ON public.library_items(user_id);
CREATE INDEX IF NOT EXISTS idx_library_items_type ON public.library_items(type);
CREATE INDEX IF NOT EXISTS idx_library_items_is_public ON public.library_items(is_public);

-- ========= RLS POLICIES FOR PUBLIC READ ACCESS =========

-- ========= FIX AI MODELS POLICIES =========
-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Allow public read access to AI models" ON public.ai_models;

-- Create new policy that works for both authenticated and anonymous users
CREATE POLICY "Allow public read access to AI models"
ON public.ai_models
FOR SELECT
TO authenticated, anon
USING (true);


-- ========= ENABLE RLS =========
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

-- ========= FIX PLANS POLICIES =========
-- Drop existing policy if it exists  
DROP POLICY IF EXISTS "Allow public read access to plans" ON public.plans;

-- Create new policy that works for both authenticated and anonymous users
CREATE POLICY "Allow public read access to plans"
ON public.plans
FOR SELECT
TO authenticated, anon
USING (true);

-- ========= GRANT PERMISSIONS =========
-- Ensure anon role can select from these tables
GRANT SELECT ON public.ai_models TO anon;
GRANT SELECT ON public.plans TO anon;

-- Ensure authenticated users can also select (they should already have this)
GRANT SELECT ON public.ai_models TO authenticated;
GRANT SELECT ON public.plans TO authenticated;