-- Limpieza de fixtures de verificación de SPEC 16 (sembrados en 024).
DELETE FROM public.invitations
WHERE code IN ('PAR16', 'PEN16');

DELETE FROM auth.identities
WHERE user_id = '22222222-2222-4222-8222-222222222222';

DELETE FROM auth.users
WHERE id = '22222222-2222-4222-8222-222222222222';
