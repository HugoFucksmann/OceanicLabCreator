-- MIGRATION 1: Initial Schema (No Auth Dependencies)
-- Creates extensions, ENUM types, and tables that do not reference auth.users.

-- ========= EXTENSIONS =========
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- ========= ENUM TYPES =========
-- Defines custom types for columns with a fixed set of values.
-- This improves data integrity and performance over TEXT with CHECK constraints.

CREATE TYPE public.subscription_status AS ENUM ('pending', 'active', 'cancelled', 'past_due', 'incomplete');
CREATE TYPE public.task_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE public.payment_session_status AS ENUM ('pending', 'succeeded', 'failed');
CREATE TYPE public.credit_transaction_type AS ENUM ('subscription_grant', 'one_time_purchase', 'task_debit', 'refund', 'manual_adjustment');
CREATE TYPE public.plan_type AS ENUM ('subscription', 'storage_pack', 'credit_pack');
-- NOTA: Personaliza los valores de 'library_item_type' según los tipos de archivo que manejes (ej: 'image', 'video', 'audio').
CREATE TYPE public.library_item_type AS ENUM ('image', 'video');


-- ========= TABLES (No Auth Dependencies) =========

-- Subscription plans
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
    plan_type public.plan_type NOT NULL DEFAULT 'subscription', -- CORREGIDO: Usando ENUM
    mp_preapproval_plan_id TEXT,
    metadata JSONB
);
COMMENT ON TABLE public.plans IS 'Defines available subscription plans (e.g., monthly/annual subscriptions, storage packs).';

-- AI models catalog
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
COMMENT ON TABLE public.ai_models IS 'Source of truth for AI models, their costs, families, and configurable parameters.';

-- Webhook event tracking
CREATE TABLE IF NOT EXISTS public.processed_webhook_events (
    event_uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id TEXT NOT NULL,
    provider TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (id, provider)
);
COMMENT ON TABLE public.processed_webhook_events IS 'Ensures payment webhooks are processed only once.';

-- Provider credits tracking
CREATE TABLE IF NOT EXISTS public.provider_credits (
    provider_name TEXT PRIMARY KEY,
    balance NUMERIC(12, 4) NOT NULL DEFAULT 0.0,
    alert_threshold NUMERIC(12, 4) NOT NULL DEFAULT 25000.0,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_manual_update_at TIMESTAMPTZ
);
COMMENT ON TABLE public.provider_credits IS 'Tracks credit balance for third-party AI providers (e.g., Google Cloud).';


-- ========= FUNCTIONS (No Auth Dependencies) =========

-- Generic function to automate `updated_at` timestamps
CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ========= RLS & PERMISSIONS (No Auth Dependencies) =========

ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to AI models" ON public.ai_models FOR SELECT TO authenticated, anon USING (true);
GRANT SELECT ON public.ai_models TO anon, authenticated, service_role;

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to plans" ON public.plans FOR SELECT TO authenticated, anon USING (active = true);
GRANT SELECT ON public.plans TO anon, authenticated, service_role;


-- ========= SEED DATA (No Auth Dependencies) =========
INSERT INTO public.plans (id, name, price_monthly, price_annually, credits_monthly, credits_annually, storage_gb, concurrent_generations_limit, active, plan_type, mp_preapproval_plan_id, metadata) VALUES ('plan_starter', 'Starter', 15, 144, 750, 7200, 5, 1, true, 'subscription', 'mp_plan_starter_id', '{"mp_preapproval_plan_id": "mp_plan_starter_id"}'), ('plan_pro', 'Pro', 40, 384, 2100, 20160, 10, 3, true, 'subscription', 'mp_plan_pro_id', '{"mp_preapproval_plan_id": "mp_plan_pro_id"}'), ('plan_creator', 'Creator', 120, 1152, 6600, 63360, 20, 5, true, 'subscription', 'mp_plan_creator_id', '{"mp_preapproval_plan_id": "mp_plan_creator_id"}'), ('plan_studio', 'Studio', 260, 2496, 14950, 143520, 50, 10, true, 'subscription', 'mp_plan_studio_id', '{"mp_preapproval_plan_id": "mp_plan_studio_id"}') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, price_monthly = EXCLUDED.price_monthly, price_annually = EXCLUDED.price_annually, credits_monthly = EXCLUDED.credits_monthly, credits_annually = EXCLUDED.credits_annually, storage_gb = EXCLUDED.storage_gb, concurrent_generations_limit = EXCLUDED.concurrent_generations_limit, active = EXCLUDED.active, plan_type = EXCLUDED.plan_type, mp_preapproval_plan_id = EXCLUDED.mp_preapproval_plan_id, metadata = EXCLUDED.metadata;
INSERT INTO public.ai_models (id, family, display_name, cost, provider, parameters, recommendation_chip, is_active) VALUES ('gemini-2.5-flash-image-preview', 'gemini', 'Gemini 2.5 Flash', 4, 'google', '{"aspectRatio": {"values": ["1:1", "16:9", "9:16", "3:4", "4:3"], "default": "1:1"}, "maxInputImages": 3}', 'recomendado', true), ('gemini-2.0-flash-image-preview', 'gemini', 'Gemini 2.0 Flash', 3, 'google', '{"aspectRatio": {"values": ["1:1", "16:9", "9:16", "3:4", "4:3"], "default": "1:1"}, "maxInputImages": 3}', '', true), ('imagen-4.0-ultra-generate-001', 'imagen', 'Imagen 4.0 Ultra', 10, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}, "sampleImageSize": {"values": ["1K", "2K"], "default": "1K"}, "personGeneration": "allow_adult"}', '', true), ('imagen-4.0-generate-001', 'imagen', 'Imagen 4.0 Standard', 7, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}, "personGeneration": "allow_adult"}', 'recomendado', true), ('imagen-4.0-fast-generate-001', 'imagen', 'Imagen 4.0 Fast', 5, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}, "personGeneration": "allow_adult"}', '', true), ('imagen-3.0-capability-001', 'imagen', 'Imagen 3.0 Capability', 15, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}, "language": {"values": ["auto", "en", "es", "hi", "ja", "ko", "pt", "zh-TW", "zh"], "default": "auto"}, "referenceTypes": {"SUBJECT": {"subjectType": {"values": ["PERSON", "ANIMAL", "PRODUCT", "DEFAULT"], "default": "DEFAULT"}}, "STYLE": {"styleDescription": true}, "MASK": {"maskMode": {"values": ["USER_PROVIDED", "BACKGROUND", "FOREGROUND", "SEMANTIC"]}}, "CONTROL": {"controlType": {"values": ["FACE_MESH", "CANNY", "SCRIBBLE"]}}}}', '', true), ('imagen-3.0-generate-002', 'imagen', 'Imagen 3.0 Generate', 9, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}}', '', true), ('imagen-3.0-fast-generate-001', 'imagen', 'Imagen 3.0 Fast', 6, 'google', '{"numberOfImages": {"values": [1, 2, 3, 4], "default": 1}, "aspectRatio": {"values": ["1:1", "3:4", "4:3", "9:16", "16:9"], "default": "1:1"}}', '', true), ('veo-3.0-generate-001', 'veo', 'Veo 3.0 Standard', 25, 'google', '{"description": "Google''s flagship model for the highest definition cinematic video generation.", "aspectRatio": {"values": ["16:9", "9:16"], "default": "16:9"}, "resolution": {"values": ["720p", "1080p"], "default": "720p"}, "personGeneration": {"values": ["allow_all", "allow_adult", "dont_allow"], "default": "allow_all"}}', '', true), ('veo-3.0-fast-generate-001', 'veo', 'Veo 3.0 Fast', 20, 'google', '{"description": "A faster and more efficient version of the Veo 3 model.", "aspectRatio": {"values": ["16:9", "9:16"], "default": "16:9"}, "resolution": {"values": ["720p"], "default": "720p"}, "personGeneration": {"values": ["allow_all", "allow_adult", "dont_allow"], "default": "allow_all"}}', '', true), ('veo-2.0-generate-001', 'veo', 'Veo 2.0 Standard', 22, 'google', '{"description": "High-quality model for cinematic video generation.", "durationSeconds": {"min": 5, "max": 8, "default": 8}, "aspectRatio": {"values": ["16:9", "9:16"], "default": "16:9"}, "sampleCount": {"min": 1, "max": 4, "default": 1}, "seed": {"min": 0, "max": 4294967295}, "negativePrompt": true, "personGeneration": {"values": ["allow_adult", "disallow"], "default": "allow_adult"}}', '', true) ON CONFLICT (id) DO UPDATE SET family = EXCLUDED.family, display_name = EXCLUDED.display_name, cost = EXCLUDED.cost, provider = EXCLUDED.provider, parameters = EXCLUDED.parameters, recommendation_chip = EXCLUDED.recommendation_chip, is_active = EXCLUDED.is_active;