-- Fixtures temporales para verificar SPEC 14 durante la verificación (se limpian en 019).
INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
SELECT c.id, u.id, 'Expired Parent', 'expired.parent@test.test', 'guardian', 'EXP14', 'pending', now() - interval '1 hour'
FROM public.childrens c
JOIN public.rooms r ON r.id = c.room_id
JOIN public.users u ON u.daycare_id = r.daycare_id AND u.role = 'staff'
WHERE c.full_name = 'Lucas Romero'
LIMIT 1;

INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
SELECT c.id, u.id, 'Existing Account', 'staff@salasoles.test', 'father', 'EXIST', 'pending', now() + interval '7 days'
FROM public.childrens c
JOIN public.rooms r ON r.id = c.room_id
JOIN public.users u ON u.daycare_id = r.daycare_id AND u.role = 'staff'
WHERE c.full_name = 'Valentina Soto'
LIMIT 1;

INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
SELECT c.id, u.id, 'Max Parent ' || n, 'max' || n || '@test.test', 'guardian', 'MAX0' || n, 'pending', now() + interval '7 days'
FROM public.childrens c
JOIN public.rooms r ON r.id = c.room_id
JOIN public.users u ON u.daycare_id = r.daycare_id AND u.role = 'staff'
CROSS JOIN generate_series(1, 4) AS n
WHERE c.full_name = 'Benjamín Ruiz';
