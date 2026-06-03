-- MIGRATION 07: New Front Schema Fixes
-- Adds missing RPC function required by the new frontend authentication flow.
-- 
-- ANALYSIS:
-- The newFront expects a simplified user object with the following structure:
-- {
--   id: UUID,
--   email: string,
--   credits: number (total available credits),
--   plan_type: string (optional),
--   has_paid_storage: boolean (optional)
-- }
--
-- The current database schema in profiles table has:
-- - id, email
-- - purchased_credits, subscription_credits (separate)
-- - storage_limit_gb, storage_used_bytes
-- - subscription info (via subscriptions table)
--
-- This migration creates a function that returns a unified profile view
-- combining purchased and subscription credits into a single 'credits' field.

-- ========= RPC FUNCTION: get_my_profile =========

CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE(
  id UUID,
  email TEXT,
  credits INTEGER,
  purchased_credits INTEGER,
  subscription_credits INTEGER,
  subscription_credits_expires_at TIMESTAMPTZ,
  storage_limit_gb NUMERIC(10, 2),
  storage_used_bytes BIGINT,
  plan_type TEXT,
  has_paid_storage BOOLEAN,
  subscription JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_user_id UUID;
  v_profile RECORD;
  v_subscription RECORD;
  v_total_credits INTEGER;
  v_plan_type TEXT;
  v_has_paid_storage BOOLEAN;
  v_subscription_json JSONB;
BEGIN
  -- Get the authenticated user's ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Fetch the user's profile
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE public.profiles.id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found for user %', v_user_id;
  END IF;

  -- Calculate total available credits
  v_total_credits := COALESCE(v_profile.purchased_credits, 0) + COALESCE(v_profile.subscription_credits, 0);

  -- Fetch active subscription if exists
  SELECT 
    s.id,
    s.plan_id,
    s.status,
    s.billing_interval,
    s.current_period_end,
    p.name as plan_name
  INTO v_subscription
  FROM public.subscriptions s
  LEFT JOIN public.plans p ON s.plan_id = p.id
  WHERE s.user_id = v_user_id 
    AND s.status = 'active' 
    AND s.deleted_at IS NULL
  LIMIT 1;

  -- Determine plan_type
  IF v_subscription.plan_id IS NOT NULL THEN
    v_plan_type := v_subscription.plan_id;
  ELSE
    v_plan_type := 'free';
  END IF;

  -- Determine if user has paid storage (storage_limit_gb > 0)
  v_has_paid_storage := COALESCE(v_profile.storage_limit_gb, 0) > 0;

  -- Build subscription JSON object
  IF v_subscription.id IS NOT NULL THEN
    v_subscription_json := jsonb_build_object(
      'plan_id', v_subscription.plan_id,
      'plan_name', v_subscription.plan_name,
      'status', v_subscription.status,
      'billing_interval', v_subscription.billing_interval,
      'current_period_end', v_subscription.current_period_end
    );
  ELSE
    v_subscription_json := NULL;
  END IF;

  -- Return the unified profile
  RETURN QUERY SELECT
    v_profile.id,
    v_profile.email,
    v_total_credits as credits,
    v_profile.purchased_credits,
    v_profile.subscription_credits,
    v_profile.subscription_credits_expires_at,
    v_profile.storage_limit_gb,
    v_profile.storage_used_bytes,
    v_plan_type as plan_type,
    v_has_paid_storage as has_paid_storage,
    v_subscription_json as subscription;
END;
$$;

COMMENT ON FUNCTION public.get_my_profile() IS 'Returns the complete profile of the currently authenticated user with unified credits field.';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
