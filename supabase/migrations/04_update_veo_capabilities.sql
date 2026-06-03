-- Migration: Update Veo model capabilities
-- Date: 2025-11-27
-- Description: Add supportsReferenceImages flag and durationSecondsWithRefImages constraints to Veo models
-- Changes:
--   - veo-3.1-fast: Does NOT support reference images
--   - veo-3.1-generate-preview: DOES support reference images, but limited to 8s duration when using them

-- Update veo-3.1-fast (does NOT support reference images)
UPDATE public.ai_models
SET 
  parameters = jsonb_set(
    parameters,
    '{supportsReferenceImages}',
    'false'::jsonb
  )
WHERE id = 'veo-3.1-fast' OR id = 'veo-3.1-fast-generate-preview';

-- Update veo-3.1-generate-preview (DOES support reference images, with 8s constraint)
UPDATE public.ai_models
SET 
  parameters = parameters 
    || '{"supportsReferenceImages": true}'::jsonb
    || '{"durationSecondsWithRefImages": {"values": ["8"], "default": "8"}}'::jsonb,
  recommendation_chip = 'recomendado'
WHERE id = 'veo-3.1-generate-preview';

-- Verify the changes
SELECT 
  id, 
  display_name, 
  parameters->>'supportsReferenceImages' as supports_ref_images,
  parameters->'durationSecondsWithRefImages' as duration_with_ref
FROM public.ai_models
WHERE family = 'veo';
