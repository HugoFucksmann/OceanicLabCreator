-- MIGRATION 2: Auth-Dependent Schema (FINAL CORRECTED VERSION)
-- Creates all tables, functions, triggers, and policies that depend on auth.users.

-- ========= TABLES (Auth Dependencies) =========

-- User profiles and credits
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

-- User subscriptions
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
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE public.subscriptions IS 'Records each user''s subscription to a plan. Supports soft deletes.';

-- Generation tasks
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status public.task_status NOT NULL DEFAULT 'PENDING',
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

-- Saved library items
CREATE TABLE IF NOT EXISTS public.library_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID UNIQUE REFERENCES public.tasks(id) ON DELETE SET NULL,
    gcs_path TEXT NOT NULL UNIQUE,
    prompt TEXT,
    type public.library_item_type NOT NULL,
    size_bytes BIGINT,
    is_favorite BOOLEAN NOT NULL DEFAULT false,
    is_public BOOLEAN NOT NULL DEFAULT false,
    generation_params JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE public.library_items IS 'Stores metadata for user-saved creations. Supports soft deletes.';

-- Credit transactions ledger
CREATE TABLE IF NOT EXISTS public.credit_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    transaction_type public.credit_transaction_type NOT NULL,
    source_id TEXT,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.credit_ledger IS 'Immutable ledger for auditing all credit transactions.';

-- Free generations tracking
CREATE TABLE IF NOT EXISTS public.free_generations (
    user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    generation_count SMALLINT NOT NULL DEFAULT 0 CHECK (generation_count <= 3)
);
COMMENT ON TABLE public.free_generations IS 'Tracks the number of free image generations a user has consumed.';

-- User custom styles
CREATE TABLE IF NOT EXISTS public.user_styles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    prompt TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
COMMENT ON TABLE public.user_styles IS 'Stores reusable style prompts created by users. Supports soft deletes.';

-- Payment sessions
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
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON public.tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id ON public.subscriptions(plan_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_provider_sub_id ON public.subscriptions(provider_subscription_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_subscription_per_user ON public.subscriptions(user_id) WHERE (status = 'active' AND deleted_at IS NULL);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_id ON public.credit_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_created_at ON public.credit_ledger(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_id ON public.payment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_library_items_user_id ON public.library_items(user_id);
CREATE INDEX IF NOT EXISTS idx_library_items_task_id ON public.library_items(task_id) WHERE task_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_library_items_type ON public.library_items(type);
CREATE INDEX IF NOT EXISTS idx_library_items_is_public ON public.library_items(is_public);
CREATE INDEX IF NOT EXISTS idx_user_styles_user_id ON public.user_styles(user_id);
CREATE INDEX IF NOT EXISTS idx_processed_webhook_events_created_at ON public.processed_webhook_events(created_at);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id_created_at ON public.tasks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_id_created_at ON public.credit_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_library_items_user_id_type_not_deleted ON public.library_items(user_id, type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_user_styles_user_id_not_deleted ON public.user_styles(user_id) WHERE deleted_at IS NULL;


-- ========= FUNCTIONS (Auth Dependencies) =========

-- Setup new user profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  INSERT INTO public.free_generations (user_id, generation_count)
  VALUES (new.id, 0);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic credit debit
CREATE OR REPLACE FUNCTION public.atomic_debit(p_user_id uuid, p_cost integer, p_task_id uuid)
RETURNS boolean AS $$
DECLARE
  v_purchased_balance int;
  v_subscription_balance int;
  v_subscription_expires_at timestamptz;
  cost_to_debit int := p_cost;
BEGIN
  SELECT purchased_credits, subscription_credits, subscription_credits_expires_at
  INTO v_purchased_balance, v_subscription_balance, v_subscription_expires_at
  FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  IF v_subscription_balance > 0 AND v_subscription_expires_at > NOW() THEN
    IF v_subscription_balance >= cost_to_debit THEN
      UPDATE public.profiles SET subscription_credits = subscription_credits - cost_to_debit WHERE id = p_user_id;
      cost_to_debit := 0;
    ELSE
      cost_to_debit := cost_to_debit - v_subscription_balance;
      UPDATE public.profiles SET subscription_credits = 0 WHERE id = p_user_id;
    END IF;
  END IF;

  IF cost_to_debit > 0 THEN
    IF v_purchased_balance >= cost_to_debit THEN
      UPDATE public.profiles SET purchased_credits = purchased_credits - cost_to_debit WHERE id = p_user_id;
      cost_to_debit := 0;
    END IF;
  END IF;

  IF cost_to_debit > 0 THEN
    RAISE EXCEPTION 'InsufficientCredits'
        USING ERRCODE = 'P0001',
              DETAIL = 'User ' || p_user_id || ' does not have enough credits for a task costing ' || p_cost,
              HINT = 'The user needs to purchase more credits or subscribe.';
    RETURN false;
  ELSE
    INSERT INTO public.credit_ledger(user_id, amount, transaction_type, source_id)
    VALUES (p_user_id, -p_cost, 'task_debit', p_task_id::text);
    RETURN true;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Refund credits intelligently
CREATE OR REPLACE FUNCTION public.refund_credits(p_user_id uuid, p_amount integer, p_task_id uuid)
RETURNS void AS $$
DECLARE
  v_debit_time timestamptz;
  v_subscription_expires_at timestamptz;
BEGIN
  SELECT cl.created_at INTO v_debit_time
  FROM public.credit_ledger cl
  WHERE cl.user_id = p_user_id AND cl.source_id = p_task_id::text AND cl.transaction_type = 'task_debit'
  ORDER BY cl.created_at DESC LIMIT 1;

  SELECT subscription_credits_expires_at INTO v_subscription_expires_at
  FROM public.profiles WHERE id = p_user_id;

  IF v_debit_time IS NOT NULL AND v_debit_time > NOW() - INTERVAL '30 days' AND v_subscription_expires_at IS NOT NULL AND v_subscription_expires_at > NOW() THEN
    UPDATE public.profiles SET subscription_credits = subscription_credits + p_amount WHERE id = p_user_id;
  ELSE
    UPDATE public.profiles SET purchased_credits = purchased_credits + p_amount WHERE id = p_user_id;
  END IF;

  INSERT INTO public.credit_ledger(user_id, amount, transaction_type, source_id, description)
  VALUES (p_user_id, p_amount, 'refund', p_task_id::text, 'Refund for failed task');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Other functions
CREATE OR REPLACE FUNCTION public.handle_mp_subscription_activation(p_user_id uuid, p_plan_id text, p_provider_subscription_id text, p_provider_event_id text) RETURNS void AS $$ DECLARE v_subscription_id uuid; v_credits_to_add integer; v_storage_to_set integer; BEGIN IF NOT EXISTS (SELECT 1 FROM public.plans WHERE id = p_plan_id) THEN RAISE EXCEPTION 'Plan % does not exist', p_plan_id; END IF; SELECT id INTO v_subscription_id FROM public.subscriptions WHERE user_id = p_user_id AND plan_id = p_plan_id AND status = 'pending' ORDER BY created_at DESC LIMIT 1; IF v_subscription_id IS NULL THEN RAISE WARNING 'No pending subscription found for user % and plan %', p_user_id, p_plan_id; RETURN; END IF; SELECT credits_monthly, storage_gb INTO v_credits_to_add, v_storage_to_set FROM public.plans WHERE id = p_plan_id; UPDATE public.subscriptions SET status = 'active', provider_subscription_id = p_provider_subscription_id, current_period_end = NOW() + interval '1 month' WHERE id = v_subscription_id; UPDATE public.profiles SET subscription_credits = subscription_credits + v_credits_to_add, subscription_credits_expires_at = NOW() + interval '1 month', storage_limit_gb = v_storage_to_set WHERE id = p_user_id; INSERT INTO public.credit_ledger(user_id, amount, transaction_type, source_id) VALUES (p_user_id, v_credits_to_add, 'subscription_grant', p_plan_id); INSERT INTO public.processed_webhook_events(id, provider) VALUES (p_provider_event_id, 'mercadopago'); END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.handle_successful_storage_purchase(p_user_id UUID, p_storage_gb_to_add INTEGER) RETURNS VOID AS $$ BEGIN UPDATE public.profiles SET storage_limit_gb = storage_limit_gb + p_storage_gb_to_add WHERE id = p_user_id; END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.increment_free_generation_count(p_user_id uuid) RETURNS void AS $$ BEGIN INSERT INTO public.free_generations (user_id, generation_count) VALUES (p_user_id, 1) ON CONFLICT (user_id) DO UPDATE SET generation_count = LEAST(free_generations.generation_count + 1, 3); END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.get_my_free_generation_count() RETURNS smallint AS $$ DECLARE count smallint; BEGIN SELECT generation_count INTO count FROM public.free_generations WHERE user_id = auth.uid(); RETURN COALESCE(count, 0); END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.cleanup_old_tasks() RETURNS void AS $$ BEGIN DELETE FROM public.tasks WHERE is_saved = false AND status IN ('COMPLETED', 'FAILED') AND created_at < NOW() - INTERVAL '7 days'; END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.admin_adjust_credits(p_user_id UUID, p_amount INTEGER, p_credit_type TEXT, p_reason TEXT) RETURNS VOID AS $$ BEGIN IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN RAISE EXCEPTION 'User % does not exist', p_user_id; END IF; IF p_credit_type NOT IN ('purchased_credits', 'subscription_credits') THEN RAISE EXCEPTION 'Invalid credit type: %. Must be purchased_credits or subscription_credits', p_credit_type; END IF; EXECUTE format('UPDATE public.profiles SET %I = %I + %s WHERE id = %L', p_credit_type, p_credit_type, p_amount, p_user_id); INSERT INTO public.credit_ledger (user_id, transaction_type, amount, description, metadata) VALUES (p_user_id, 'manual_adjustment', p_amount, p_reason, jsonb_build_object('credit_type', p_credit_type)); END; $$ LANGUAGE plpgsql SECURITY DEFINER;
CREATE OR REPLACE FUNCTION public.admin_get_users(p_page integer, p_limit integer, p_search text, p_sort_by text, p_sort_order text) RETURNS TABLE (user_id uuid, email text, created_at timestamptz, plan_name text, subscription_status text, purchased_credits integer, subscription_credits integer, last_sign_in_at timestamptz, total_count bigint) LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN RETURN QUERY SELECT p.id as user_id, p.email, u.created_at, pl.name as plan_name, s.status::text as subscription_status, p.purchased_credits, p.subscription_credits, u.last_sign_in_at, COUNT(*) OVER() as total_count FROM public.profiles p JOIN auth.users u ON p.id = u.id LEFT JOIN public.subscriptions s ON p.id = s.user_id AND s.status = 'active' AND s.deleted_at IS NULL LEFT JOIN public.plans pl ON s.plan_id = pl.id WHERE (p_search IS NULL OR p.email ILIKE '%' || p_search || '%') ORDER BY CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'desc' THEN u.created_at END DESC, CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'asc' THEN u.created_at END ASC, u.created_at DESC LIMIT p_limit OFFSET (p_page - 1) * p_limit; END; $$;
CREATE OR REPLACE FUNCTION public.admin_get_user_details(p_user_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$ DECLARE v_result jsonb; BEGIN SELECT jsonb_build_object( 'user_profile', to_jsonb(p.*), 'auth_details', jsonb_build_object('last_sign_in_at', u.last_sign_in_at, 'created_at', u.created_at), 'subscription', (SELECT to_jsonb(s.*) FROM public.subscriptions s WHERE s.user_id = p_user_id AND s.status = 'active' AND s.deleted_at IS NULL LIMIT 1), 'recent_tasks', (SELECT jsonb_agg(t.* ORDER BY t.created_at DESC) FROM (SELECT * FROM public.tasks WHERE user_id = p_user_id ORDER BY created_at DESC LIMIT 10) t), 'recent_transactions', (SELECT jsonb_agg(cl.* ORDER BY cl.created_at DESC) FROM (SELECT * FROM public.credit_ledger WHERE user_id = p_user_id ORDER BY created_at DESC LIMIT 10) cl) ) INTO v_result FROM public.profiles p JOIN auth.users u ON p.id = u.id WHERE p.id = p_user_id; RETURN v_result; END; $$;
CREATE OR REPLACE FUNCTION public.admin_get_tasks(p_page integer, p_limit integer, p_status text, p_sort_by text, p_sort_order text) RETURNS TABLE (task_id uuid, user_email text, task_type text, status text, cost integer, created_at timestamptz, error_details jsonb, provider_name text, model_used text, prompt_text text, processing_duration_ms bigint, total_count bigint) LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN RETURN QUERY SELECT t.id as task_id, p.email as user_email, t.task_type, t.status::text, t.cost, t.created_at, CASE WHEN t.error_message IS NOT NULL THEN jsonb_build_object('error', t.error_message) ELSE NULL END as error_details, t.task_data->>'provider' as provider_name, t.task_data->>'model' as model_used, t.task_data->>'prompt' as prompt_text, CASE WHEN t.updated_at IS NOT NULL AND t.created_at IS NOT NULL THEN (EXTRACT(EPOCH FROM (t.updated_at - t.created_at)) * 1000)::bigint ELSE NULL END as processing_duration_ms, COUNT(*) OVER() as total_count FROM public.tasks t LEFT JOIN public.profiles p ON t.user_id = p.id WHERE (p_status IS NULL OR t.status::text = p_status) ORDER BY CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'asc' THEN t.created_at END ASC, CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'desc' THEN t.created_at END DESC LIMIT p_limit OFFSET (p_page - 1) * p_limit; END; $$;
CREATE OR REPLACE FUNCTION public.admin_get_transactions(p_page integer, p_limit integer, p_sort_by text, p_sort_order text) RETURNS TABLE (transaction_id uuid, user_email text, transaction_type text, amount integer, date timestamptz, source_id text, total_count bigint) LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN RETURN QUERY SELECT cl.id as transaction_id, p.email as user_email, cl.transaction_type::text, cl.amount, cl.created_at as date, cl.source_id, COUNT(*) OVER() as total_count FROM public.credit_ledger cl LEFT JOIN public.profiles p ON cl.user_id = p.id ORDER BY CASE WHEN p_sort_by = 'date' AND p_sort_order = 'asc' THEN cl.created_at END ASC, CASE WHEN p_sort_by = 'date' AND p_sort_order = 'desc' THEN cl.created_at END DESC LIMIT p_limit OFFSET (p_page - 1) * p_limit; END; $$;
DROP FUNCTION IF EXISTS public.admin_get_overview_metrics();
CREATE OR REPLACE FUNCTION public.admin_get_overview_metrics() RETURNS TABLE (total_active_users bigint, total_active_subscriptions bigint, purchased_credits_in_circulation bigint, subscription_credits_in_circulation bigint, total_credits_in_circulation bigint, credits_consumed_last_30d bigint) LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT (SELECT COUNT(*) FROM auth.users WHERE last_sign_in_at > NOW() - INTERVAL '30 days') as total_active_users, (SELECT COUNT(*) FROM public.subscriptions WHERE status = 'active' AND deleted_at IS NULL) as total_active_subscriptions, (SELECT COALESCE(SUM(purchased_credits), 0) FROM public.profiles)::bigint as purchased_credits_in_circulation, (SELECT COALESCE(SUM(subscription_credits), 0) FROM public.profiles)::bigint as subscription_credits_in_circulation, (SELECT COALESCE(SUM(purchased_credits + subscription_credits), 0) FROM public.profiles)::bigint as total_credits_in_circulation, (SELECT COALESCE(-SUM(amount), 0) FROM public.credit_ledger WHERE transaction_type = 'task_debit' AND created_at > NOW() - INTERVAL '30 days')::bigint as credits_consumed_last_30d $$;


-- ========= RLS POLICIES (Auth Dependencies) =========
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.free_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_styles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can manage their own free generation count" ON public.free_generations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own tasks" ON public.tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own subscriptions" ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);
CREATE POLICY "Users can update their own subscriptions" ON public.subscriptions FOR UPDATE TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);
CREATE POLICY "Users can view their own library items" ON public.library_items FOR SELECT TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);
CREATE POLICY "Users can insert their own library items" ON public.library_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own library items" ON public.library_items FOR UPDATE TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);
CREATE POLICY "Users can view their own styles" ON public.user_styles FOR SELECT TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);
CREATE POLICY "Users can insert their own styles" ON public.user_styles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own styles" ON public.user_styles FOR UPDATE TO authenticated USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Allow service_role all access" ON public.profiles FOR ALL TO service_role USING (true);
CREATE POLICY "Allow service_role all access" ON public.free_generations FOR SELECT TO service_role USING (true);
CREATE POLICY "Allow service_role all access" ON public.tasks FOR ALL TO service_role USING (true);
CREATE POLICY "Allow service_role all access" ON public.subscriptions FOR ALL TO service_role USING (true);
CREATE POLICY "Allow service_role all access" ON public.library_items FOR ALL TO service_role USING (true);
CREATE POLICY "Allow service_role all access" ON public.user_styles FOR ALL TO service_role USING (true);

-- Add after the RLS policies for profiles
GRANT SELECT ON public.profiles TO authenticated;

-- ========= PERMISSIONS (Auth Dependencies) =========
GRANT EXECUTE ON FUNCTION public.get_my_free_generation_count() TO authenticated;

-- Grant broad permissions to service_role for backend operations
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.tasks TO service_role;
GRANT ALL ON TABLE public.subscriptions TO service_role;
GRANT ALL ON TABLE public.library_items TO service_role;
GRANT ALL ON TABLE public.user_styles TO service_role;
GRANT ALL ON TABLE public.free_generations TO service_role;
GRANT ALL ON TABLE public.credit_ledger TO service_role;
GRANT ALL ON TABLE public.payment_sessions TO service_role;


-- ========= TRIGGERS =========
-- Trigger for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Triggers to automate `updated_at`
DROP TRIGGER IF EXISTS set_timestamp ON public.profiles;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
DROP TRIGGER IF EXISTS set_timestamp ON public.subscriptions;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
DROP TRIGGER IF EXISTS set_timestamp ON public.tasks;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
DROP TRIGGER IF EXISTS set_timestamp ON public.payment_sessions;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.payment_sessions FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
DROP TRIGGER IF EXISTS set_timestamp ON public.library_items;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.library_items FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();
DROP TRIGGER IF EXISTS set_timestamp ON public.user_styles;
CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.user_styles FOR EACH ROW EXECUTE PROCEDURE public.trigger_set_timestamp();


-- ========= REALTIME =========
DO $$ 
BEGIN 
    ALTER PUBLICATION supabase_realtime DROP TABLE public.tasks; 
EXCEPTION 
    WHEN undefined_object THEN NULL; 
END $$;

DO $$ 
BEGIN 
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks; 
EXCEPTION 
    WHEN duplicate_object THEN NULL; 
END $$;