-- ================================================
-- AÑADIR CAMPO mp_payment_id a payment_sessions
-- ================================================

-- Agregar columna para almacenar el ID del pago de MercadoPago
ALTER TABLE public.payment_sessions 
ADD COLUMN IF NOT EXISTS mp_payment_id TEXT;

-- Crear índice para búsquedas rápidas por payment_id
CREATE INDEX IF NOT EXISTS idx_payment_sessions_mp_payment_id 
ON public.payment_sessions(mp_payment_id);

-- Verificar
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'payment_sessions'
ORDER BY ordinal_position;
