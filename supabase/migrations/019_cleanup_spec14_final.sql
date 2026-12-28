-- Limpieza final de los datos de verificación de SPEC 14 (fixtures de 018 y activación de prueba).
DELETE FROM public.invitations;
DELETE FROM public.parent_children;
DELETE FROM auth.users WHERE email = 'dltr17.dev@gmail.com';
UPDATE public.childrens SET photo_consent = true WHERE photo_consent = false;
