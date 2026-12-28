-- SPEC 18: registrar la foto de ejemplo subida con sesión de staff para el post 2 sembrado.
-- El objeto ya fue subido a storage.objects (bucket privado `post-photos`) con la sesión
-- de staff@salasoles.test; SQL no puede cargar bytes en Storage.

INSERT INTO public.post_photos (post_id, url, width, height, position)
SELECT
  p.id,
  '66e730e0-0a11-47d1-b366-4d78d20a41c0/62b8c9a9-2df8-4db7-b8a0-5863c8644e8e/pintando-con-temperas.webp',
  1200,
  675,
  0
FROM public.posts p
WHERE p.id = '62b8c9a9-2df8-4db7-b8a0-5863c8644e8e'
  AND p.body = 'Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.'
  AND NOT EXISTS (
    SELECT 1 FROM public.post_photos pp
    WHERE pp.post_id = p.id AND pp.position = 0
  );
