-- Fixtures temporales para verificar SPEC 16 (se eliminan en 025).
DO $$
DECLARE
  v_parent_id uuid := '22222222-2222-4222-8222-222222222222';
  v_staff_id uuid := '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411';
  v_child_a uuid;
  v_child_b uuid;
BEGIN
  SELECT c.id INTO v_child_a FROM public.childrens c WHERE c.full_name = 'Benjamín Ruiz' LIMIT 1;
  SELECT c.id INTO v_child_b FROM public.childrens c WHERE c.full_name = 'Sofía Méndez' LIMIT 1;

  IF v_child_a IS NULL OR v_child_b IS NULL THEN
    RAISE EXCEPTION 'SPEC 16 fixture children not found';
  END IF;

  INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status)
  VALUES (v_child_a, v_staff_id, 'Familia Prueba 16', 'familia.spec16@test.test', 'mother', 'PAR16', 'pending');

  -- El trigger on_auth_user_created consume PAR16 y crea public.users (role=parent) + el primer vínculo.
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_parent_id,
    'authenticated',
    'authenticated',
    'familia.spec16@test.test',
    extensions.crypt('Password123!', extensions.gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('invitation_code', 'PAR16'),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    v_parent_id,
    v_parent_id,
    v_parent_id::text,
    jsonb_build_object(
      'sub', v_parent_id::text,
      'email', 'familia.spec16@test.test',
      'email_verified', true
    ),
    'email',
    now(),
    now(),
    now()
  );

  -- Segundo hijo vinculado en la misma sala (Sala Soles).
  INSERT INTO public.parent_children (parent_id, child_id, relationship)
  VALUES (v_parent_id, v_child_b, 'father');

  -- Invitación pendiente para comprobar que el staff conserva el flujo de SPEC 14.
  INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status)
  VALUES (v_child_a, v_staff_id, 'Pending Spec16', 'pending.spec16@test.test', 'guardian', 'PEN16', 'pending');
END $$;
