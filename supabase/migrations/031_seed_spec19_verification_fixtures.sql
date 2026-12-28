-- Fixtures temporales para verificar SPEC 19 (se eliminan en 032_cleanup_spec19_verification.sql).
DO $$
DECLARE
  v_staff_id uuid := '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411';
  v_parent uuid := '44444444-4444-4444-8444-444444444441';
  v_mateo uuid;
  v_benjamin uuid;
  v_fallback_post uuid := '55555555-5555-4555-8555-555555555591';
BEGIN
  SELECT id INTO v_mateo FROM public.childrens WHERE full_name = 'Mateo Fernández' LIMIT 1;
  SELECT id INTO v_benjamin FROM public.childrens WHERE full_name = 'Benjamín Ruiz' LIMIT 1;
  IF v_mateo IS NULL OR v_benjamin IS NULL THEN
    RAISE EXCEPTION 'SPEC 19 fixture children not found';
  END IF;

  -- El trigger on_auth_user_created consume la invitación y crea public.users + primer vínculo.
  INSERT INTO public.invitations (child_id, invited_by, full_name, email, relationship, code, status)
  VALUES (v_mateo, v_staff_id, 'Familia Spec19', 'spec19-parent@salasoles.test', 'mother', 'PAR19', 'pending');

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_parent,
    'authenticated', 'authenticated', 'spec19-parent@salasoles.test',
    extensions.crypt('Password123!', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('invitation_code', 'PAR19'),
    now(), now(), '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    v_parent, v_parent, v_parent::text,
    jsonb_build_object('sub', v_parent::text, 'email', 'spec19-parent@salasoles.test', 'email_verified', true),
    'email', now(), now(), now()
  );

  -- Segundo vínculo (Benjamín, Sala Soles) para ver el anuncio general de esa sala.
  INSERT INTO public.parent_children (parent_id, child_id, relationship)
  VALUES (v_parent, v_benjamin, 'guardian');

  -- Post con una ruta de storage ajena a la guardería: la política SELECT de
  -- storage.objects rechaza la firma y la UI debe mostrar el recuadro punteado.
  INSERT INTO public.posts (id, author_id, room_id, type, body, published_at)
  VALUES (v_fallback_post, v_staff_id, NULL, 'photo', 'SPEC19-FALLBACK foto sin firma', now());

  INSERT INTO public.post_children (post_id, child_id)
  VALUES (v_fallback_post, v_mateo);

  INSERT INTO public.post_photos (post_id, url, position, width, height)
  VALUES (v_fallback_post, '00000000-0000-0000-0000-000000000000/spec19-no-signable.webp', 0, 120, 90);
END $$;
