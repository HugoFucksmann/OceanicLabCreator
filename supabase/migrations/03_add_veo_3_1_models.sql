INSERT INTO ai_models (id, family, display_name, cost, provider, parameters, is_active)
VALUES 
    ('veo-3.1-generate-preview', 'veo', 'Veo 3.1 - Standard', 0, 'google', '{"resolution": {"values": ["720p", "1080p"], "default": "1080p"}, "aspectRatio": {"values": ["16:9", "9:16"], "default": "16:9"}, "durationSeconds": {"values": ["4", "6", "8"], "default": "8"}}', true),
    ('veo-3.1-fast', 'veo', 'Veo 3.1 - Fast', 0, 'google', '{"resolution": {"values": ["720p", "1080p"], "default": "720p"}, "aspectRatio": {"values": ["16:9", "9:16"], "default": "16:9"}, "durationSeconds": {"values": ["4", "6", "8"], "default": "4"}}', true);
