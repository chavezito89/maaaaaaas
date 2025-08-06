-- =================================================================
-- CREACIÓN DE SUB-CARPETAS EN LAS CUBETAS
-- =================================================================
-- Se inserta un archivo vacío (.gitkeep) para forzar la creación de la carpeta.
-- Asegúrate de que las cubetas 'generic_assets' y 'private_assets' ya existan.

INSERT INTO storage.objects (bucket_id, name, owner, metadata)
VALUES
    ('generic_assets', 'generic_watermarks/.gitkeep', null, '{"mimetype":"text/plain"}'),
    ('generic_assets', 'generic_frames/.gitkeep', null, '{"mimetype":"text/plain"}'),
    ('private_assets', 'doctor_signatures/.gitkeep', null, '{"mimetype":"text/plain"}'),
    ('private_assets', 'clinic_logos/.gitkeep', null, '{"mimetype":"text/plain"}'),
    ('private_assets', 'custom_watermarks/.gitkeep', null, '{"mimetype":"text/plain"}')
ON CONFLICT (bucket_id, name) DO NOTHING;
