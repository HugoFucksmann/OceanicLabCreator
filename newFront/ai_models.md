-- AI Models with updated Veo capabilities
-- Last updated: 2025-11-27
-- Changes:
--   - Added supportsReferenceImages flag to Veo models
--   - Added durationSecondsWithRefImages constraint (only 8s allowed when using reference images)
--   - veo-3.1-fast: Does NOT support reference images
--   - veo-3.1-generate: DOES support reference images but limited to 8s duration

INSERT INTO "public"."ai_models" ("id", "family", "display_name", "cost", "provider", "parameters", "is_active", "recommendation_chip", "created_at") VALUES 
('gemini-2.5-flash-image-preview', 'gemini', 'Gem Image', '16', 'google', '{"aspectRatio":{"values":["1:1","16:9","9:16","3:4","4:3"],"default":"1:1"},"maxInputImages":4}', 'true', 'recomendado', '2025-10-09 23:30:58.465498+00'), 
('imagen-4.0-fast-generate-001', 'imagen', 'Imagen Fast', '8', 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"personGeneration":"allow_adult"}', 'true', '', '2025-10-09 23:30:58.465498+00'), 
('imagen-4.0-generate-001', 'imagen', 'Imagen Estandar', '12', 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"personGeneration":"allow_adult"}', 'true', 'recomendado', '2025-10-09 23:30:58.465498+00'), 
('imagen-4.0-ultra-generate-001', 'imagen', 'Imagen Pro', '16', 'google', '{"aspectRatio":{"values":["1:1","3:4","4:3","9:16","16:9"],"default":"1:1"},"numberOfImages":{"values":[1,2,3,4],"default":1},"sampleImageSize":{"values":["1K","2K"],"default":"1K"},"personGeneration":"allow_adult"}', 'true', '', '2025-10-09 23:30:58.465498+00'), 
('veo-3.1-fast-generate-preview', 'veo', 'Video Fast', '30', 'google', '{"resolution":{"values":["720p","1080p"],"default":"720p"},"aspectRatio":{"values":["16:9","9:16"],"default":"16:9"},"durationSeconds":{"values":["4","6","8"],"default":"4"},"supportsReferenceImages":false}', 'true', null, '2025-10-22 20:38:02.65689+00'), 
('veo-3.1-generate-preview', 'veo', 'Video Pro', '65', 'google', '{"resolution":{"values":["720p","1080p"],"default":"1080p"},"aspectRatio":{"values":["16:9","9:16"],"default":"16:9"},"durationSeconds":{"values":["4","6","8"],"default":"8"},"supportsReferenceImages":true,"durationSecondsWithRefImages":{"values":["8"],"default":"8"}}', 'true', 'recomendado', '2025-10-22 20:38:02.65689+00');