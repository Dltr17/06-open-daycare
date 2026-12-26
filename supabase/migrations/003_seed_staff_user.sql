-- Usuario staff de prueba para desarrollo sobre datos reales.
-- No usar en producción: allí corresponde auth.admin.createUser o el flujo de invitación.
-- El trigger on_auth_user_created puebla public.users a partir de raw_user_meta_data.
DO $$
DECLARE
  v_staff_id uuid := '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411';
  v_daycare_id uuid;
BEGIN
  SELECT id INTO v_daycare_id
  FROM public.daycares
  WHERE name = 'Guardería Sala Soles';

  IF v_daycare_id IS NULL THEN
    RAISE EXCEPTION 'Daycare "Guardería Sala Soles" not found';
  END IF;

  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_staff_id,
    'authenticated',
    'authenticated',
    'staff@salasoles.test',
    extensions.crypt('Password123!', extensions.gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object(
      'daycare_id', v_daycare_id,
      'role', 'staff',
      'full_name', 'Sofía Martínez'
    ),
    now(),
    now(),
    '',
    '',
    '',
    ''
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    v_staff_id,
    v_staff_id,
    v_staff_id::text,
    jsonb_build_object(
      'sub', v_staff_id::text,
      'email', 'staff@salasoles.test',
      'email_verified', true
    ),
    'email',
    now(),
    now(),
    now()
  )
  ON CONFLICT (provider_id, provider) DO NOTHING;
END $$;
