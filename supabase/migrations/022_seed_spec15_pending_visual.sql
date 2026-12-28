-- Rehabilita temporalmente la invitación S15P1 para capturas limpias de la vista válida.
UPDATE public.invitations
SET status = 'pending', accepted_at = NULL, expires_at = now() + interval '7 days'
WHERE id = '11111111-1111-4111-8111-111111111111';

UPDATE public.childrens
SET photo_consent = false
WHERE id = '661610da-0ee3-45cc-bd52-6bee642b4f15';

DELETE FROM public.parent_children
WHERE child_id = '661610da-0ee3-45cc-bd52-6bee642b4f15'
  AND parent_id IN (
    SELECT id FROM auth.users WHERE email = 'spec15.parent.pending@example.test'
  );

DELETE FROM public.users
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'spec15.parent.pending@example.test'
);

DELETE FROM auth.users
WHERE email = 'spec15.parent.pending@example.test';
