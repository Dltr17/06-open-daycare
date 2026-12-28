-- Limpieza de los datos de prueba que quedaron de la verificación previa de SPEC 14.
DELETE FROM public.invitations;
DELETE FROM public.parent_children;
DELETE FROM auth.users WHERE email = 'dltr17.dev@gmail.com';
UPDATE public.childrens SET photo_consent = true WHERE photo_consent = false;
