-- Fixtures temporales para verificación de SPEC 15 (eliminadas por 022).
INSERT INTO public.invitations
  (id, child_id, invited_by, full_name, email, relationship, code, status, expires_at, accepted_at)
VALUES
  ('11111111-1111-4111-8111-111111111111', '661610da-0ee3-45cc-bd52-6bee642b4f15', '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411', 'Spec15 Madre', 'spec15.parent.pending@example.test', 'mother', 'S15P1', 'pending', now() + interval '7 days', NULL),
  ('22222222-2222-4222-8222-222222222222', 'a66c9157-b409-4928-b996-5485c77750bc', '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411', 'Spec15 Usada', 'spec15.parent.accepted@example.test', 'mother', 'S15A2', 'accepted', now() + interval '6 days', now() - interval '1 hour'),
  ('33333333-3333-4333-8333-333333333333', '15bc2c20-d8d5-4d3d-b4f1-340a5d8a464a', '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411', 'Spec15 Vencida', 'spec15.parent.expired@example.test', 'father', 'S15E3', 'expired', now() - interval '1 day', NULL),
  ('44444444-4444-4444-8444-444444444444', '96ea2b2d-f41b-407b-bba6-5866879a90b9', '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411', 'Spec15 Cancelada', 'spec15.parent.cancelled@example.test', 'guardian', 'S15C4', 'cancelled', now() + interval '7 days', NULL);
