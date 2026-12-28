-- Limpieza de datos de verificación de SPEC 15.
DELETE FROM public.invitations
WHERE code IN ('S15P1', 'S15A2', 'S15E3', 'S15C4');

DELETE FROM public.parent_children
WHERE parent_id IN (
  SELECT id FROM auth.users WHERE email LIKE 'spec15.parent.%@example.test'
);

DELETE FROM public.users
WHERE id IN (
  SELECT id FROM auth.users WHERE email LIKE 'spec15.parent.%@example.test'
);

DELETE FROM auth.users
WHERE email LIKE 'spec15.parent.%@example.test';
