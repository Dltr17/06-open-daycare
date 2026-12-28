-- Invitaciones temporales para verificar los mensajes de expirada y email existente.
INSERT INTO public.invitations
  (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
SELECT c.id, u.id, 'Expired Parent', 'expired.parent@test.test', 'guardian', 'EXP14', 'pending', now() - interval '1 hour'
FROM public.childrens c
JOIN public.rooms r ON r.id = c.room_id
JOIN public.users u ON u.daycare_id = r.daycare_id AND u.role = 'staff'
WHERE c.full_name = 'Emma Castro'
  AND NOT EXISTS (SELECT 1 FROM public.invitations i WHERE i.code = 'EXP14')
LIMIT 1;

INSERT INTO public.invitations
  (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
SELECT c.id, u.id, 'Existing Account', 'staff@salasoles.test', 'father', 'EXIST', 'pending', now() + interval '7 days'
FROM public.childrens c
JOIN public.rooms r ON r.id = c.room_id
JOIN public.users u ON u.daycare_id = r.daycare_id AND u.role = 'staff'
WHERE c.full_name = 'Valentina Soto'
  AND NOT EXISTS (SELECT 1 FROM public.invitations i WHERE i.code = 'EXIST')
LIMIT 1;
