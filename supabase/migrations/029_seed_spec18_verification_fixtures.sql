-- Fixtures temporales para verificar SPEC 18 (se eliminan en 030_cleanup_spec18_verification.sql).
DO $$
DECLARE
  v_staff_id uuid := '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411';
  v_parent_a uuid := '33333333-3333-4333-8333-333333333331';
  v_parent_b uuid := '33333333-3333-4333-8333-333333333332';
  v_mateo uuid;
  v_benjamin uuid;
BEGIN
  SELECT id INTO v_mateo FROM public.childrens WHERE full_name = 'Mateo Fernández' LIMIT 1;
  SELECT id INTO v_benjamin FROM public.childrens WHERE full_name = 'Benjamín Ruiz' LIMIT 1;
  IF v_mateo IS NULL OR v_benjamin IS NULL THEN
    RAISE EXCEPTION 'SPEC 18 fixture children not found';
  END IF;

  -- El trigger on_auth_user_created consume la invitación y crea public.users + primer vínculo.
  INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status)
  VALUES
    (v_mateo, v_staff_id, 'Familia Spec18 A', 'spec18-parent-a@salasoles.test', 'mother', 'PAR18', 'pending'),
    (v_benjamin, v_staff_id, 'Familia Spec18 B', 'spec18-parent-b@salasoles.test', 'guardian', 'PRB18', 'pending');

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES
  (
    '00000000-0000-0000-0000-000000000000', v_parent_a,
    'authenticated', 'authenticated', 'spec18-parent-a@salasoles.test',
    extensions.crypt('Password123!', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('invitation_code', 'PAR18'),
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_parent_b,
    'authenticated', 'authenticated', 'spec18-parent-b@salasoles.test',
    extensions.crypt('Password123!', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('invitation_code', 'PRB18'),
    now(), now(), '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES
  (v_parent_a, v_parent_a, v_parent_a::text,
   jsonb_build_object('sub', v_parent_a::text, 'email', 'spec18-parent-a@salasoles.test', 'email_verified', true),
   'email', now(), now(), now()),
  (v_parent_b, v_parent_b, v_parent_b::text,
   jsonb_build_object('sub', v_parent_b::text, 'email', 'spec18-parent-b@salasoles.test', 'email_verified', true),
   'email', now(), now(), now());

  -- Segundo vínculo de la Familia A: Benjamín (Sala Soles), además de Mateo (Sala Lunas).
  INSERT INTO public.parent_children (parent_id, child_id, relationship)
  VALUES (v_parent_a, v_benjamin, 'father');
END $$;
