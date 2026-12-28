-- Limpieza de datos de verificación de SPEC 19 (fixtures de 031).
-- ON DELETE CASCADE elimina public.users, auth.identities, parent_children,
-- post_children y post_photos del post de fallback.
DELETE FROM public.posts
WHERE body = 'SPEC19-FALLBACK foto sin firma';

DELETE FROM auth.users
WHERE id = '44444444-4444-4444-8444-444444444441';

DELETE FROM public.invitations
WHERE code = 'PAR19';
