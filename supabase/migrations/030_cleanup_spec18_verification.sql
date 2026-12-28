-- Limpieza de datos de verificación de SPEC 18 (fixtures de 029 y publicaciones de prueba).
-- storage.protect_delete() exige habilitar explícitamente el borrado directo en la transacción.
SET LOCAL storage.allow_delete_query = 'true';

DELETE FROM storage.objects
WHERE bucket_id = 'post-photos'
  AND name IN (
    SELECT pp.url
    FROM public.post_photos pp
    JOIN public.posts p ON p.id = pp.post_id
    WHERE p.body LIKE 'SPEC18-%'
  );

DELETE FROM public.posts
WHERE body LIKE 'SPEC18-%';

-- ON DELETE CASCADE elimina public.users, auth.identities y parent_children de estos pads.
DELETE FROM auth.users
WHERE id IN (
  '33333333-3333-4333-8333-333333333331',
  '33333333-3333-4333-8333-333333333332'
);

DELETE FROM public.invitations
WHERE code IN ('PAR18', 'PRB18');
