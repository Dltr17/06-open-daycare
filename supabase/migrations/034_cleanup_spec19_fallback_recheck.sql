-- Limpieza del fixture temporal de 033_seed_spec19_fallback_recheck.sql.
-- ON DELETE CASCADE elimina la fila de post_photos asociada.
DELETE FROM public.posts
WHERE id = '55555555-5555-4555-8555-555555555592';
