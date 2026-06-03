-- ================================================
-- DIAGNÓSTICO PURO - Solo Consultas, No Crea Nada
-- ================================================

-- 1. ¿Existe la tabla plans?
SELECT 
  'TABLA PLANS' as diagnostico,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'plans';

-- 2. ¿Cuántos planes hay?
SELECT 
  'DATOS EN PLANS' as diagnostico,
  COUNT(*) as cantidad_planes,
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ VACÍA'
    ELSE '✅ CON DATOS'
  END as estado
FROM public.plans;

-- 3. ¿EXISTEN estos planes específicos que el frontend está pidiendo?
SELECT 
  'plan_starter' as plan_id,
  CASE 
    WHEN EXISTS (SELECT 1 FROM public.plans WHERE id = 'plan_starter') THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
UNION ALL
SELECT 
  'plan_pro' as plan_id,
  CASE 
    WHEN EXISTS (SELECT 1 FROM public.plans WHERE id = 'plan_pro') THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
UNION ALL
SELECT 
  'plan_creator' as plan_id,
  CASE 
    WHEN EXISTS (SELECT 1 FROM public.plans WHERE id = 'plan_creator') THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
UNION ALL
SELECT 
  'plan_studio' as plan_id,
  CASE 
    WHEN EXISTS (SELECT 1 FROM public.plans WHERE id = 'plan_studio') THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado;

-- 4. Mostrar TODOS los planes que SÍ existen
SELECT 
  id,
  name,
  price_monthly,
  price_annually,
  credits_monthly,
  mp_preapproval_plan_id,
  CASE 
    WHEN mp_preapproval_plan_id IS NOT NULL AND mp_preapproval_plan_id != 'mp_plan_starter_id' THEN '✅ ID Real MP'
    WHEN mp_preapproval_plan_id IS NOT NULL THEN '⚠️ ID de Prueba'
    ELSE '❌ Sin ID MP'
  END as mercadopago_status
FROM public.plans;

-- 5. ¿Existe la tabla credit_packs?
SELECT 
  'TABLA CREDIT_PACKS' as diagnostico,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'credit_packs';

-- 6. Si credit_packs existe, ¿tiene datos?
-- (Esta query fallará si la tabla no existe, comentar si da error)
/*
SELECT 
  'DATOS EN CREDIT_PACKS' as diagnostico,
  COUNT(*) as cantidad_packs,
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ VACÍA'
    ELSE '✅ CON DATOS'
  END as estado
FROM public.credit_packs;
*/

-- 7. ¿Existe la tabla payment_sessions?
SELECT 
  'TABLA PAYMENT_SESSIONS' as diagnostico,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ EXISTE'
    ELSE '❌ NO EXISTE'
  END as estado
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'payment_sessions';
