-- MIGRATION 08: Public Access for Plans and Models
-- Ensure that plans and ai_models are accessible to everyone (authenticated and anonymous).

-- Plans Table
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to plans" ON public.plans;

CREATE POLICY "Allow public read access to plans"
ON public.plans FOR SELECT
TO anon, authenticated
USING (true);

-- AI Models Table
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to ai_models" ON public.ai_models;

CREATE POLICY "Allow public read access to ai_models"
ON public.ai_models FOR SELECT
TO anon, authenticated
USING (true);
