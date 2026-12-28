-- Valida una invitación por código + email sin filtrar datos del niño si no es válida.
CREATE FUNCTION public.validate_invitation(p_code text, p_email text)
RETURNS TABLE (result text, child_name text, room_name text)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code  text := upper(btrim(COALESCE(p_code, '')));
  v_email text := lower(btrim(COALESCE(p_email, '')));
  v_inv   public.invitations%ROWTYPE;
BEGIN
  SELECT i.* INTO v_inv
  FROM public.invitations i
  WHERE i.code = v_code;

  IF NOT FOUND OR lower(v_inv.email) <> v_email THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::text, NULL::text;
    RETURN;
  END IF;

  IF v_inv.status = 'accepted' THEN
    RETURN QUERY SELECT 'accepted'::text, NULL::text, NULL::text;
    RETURN;
  ELSIF v_inv.status = 'cancelled' THEN
    RETURN QUERY SELECT 'cancelled'::text, NULL::text, NULL::text;
    RETURN;
  ELSIF v_inv.status = 'expired' OR v_inv.expires_at <= now() THEN
    RETURN QUERY SELECT 'expired'::text, NULL::text, NULL::text;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT 'valid'::text, c.full_name, r.name
  FROM public.childrens c
  JOIN public.rooms r ON r.id = c.room_id
  WHERE c.id = v_inv.child_id;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_invitation(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_invitation(text, text) TO anon, authenticated;

-- Crea una invitación pendiente tras validar permisos, cupo, email y código.
CREATE FUNCTION public.create_parent_invitation(
  p_child_id    uuid,
  p_full_name   text,
  p_email       text,
  p_relationship public.relationship_type,
  p_code        text
)
RETURNS TABLE (error_code text, invitation_id uuid, expires_at timestamptz)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor       public.users%ROWTYPE;
  v_child       public.childrens%ROWTYPE;
  v_room        public.rooms%ROWTYPE;
  v_name        text := regexp_replace(btrim(COALESCE(p_full_name, '')), '\s+', ' ', 'g');
  v_email       text := lower(btrim(COALESCE(p_email, '')));
  v_code        text := upper(btrim(COALESCE(p_code, '')));
  v_active      integer;
  v_pending     integer;
  v_new_id      uuid;
  v_new_expiry  timestamptz;
BEGIN
  SELECT u.* INTO v_actor
  FROM public.users u
  WHERE u.id = (SELECT auth.uid());

  IF NOT FOUND OR v_actor.role NOT IN ('staff', 'admin') THEN
    RETURN QUERY SELECT 'forbidden'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT c.* INTO v_child
  FROM public.childrens c
  WHERE c.id = p_child_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'child_not_found'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT r.* INTO v_room
  FROM public.rooms r
  WHERE r.id = v_child.room_id;

  IF v_room.daycare_id IS DISTINCT FROM v_actor.daycare_id THEN
    RETURN QUERY SELECT 'forbidden'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_name = '' OR length(v_name) > 120 THEN
    RETURN QUERY SELECT 'invalid_name'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(v_email) > 254 THEN
    RETURN QUERY SELECT 'invalid_email'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_code !~ '^[A-Z0-9]{5}$' THEN
    RETURN QUERY SELECT 'invalid_code'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  UPDATE public.invitations i
  SET status = 'expired'
  WHERE i.child_id = p_child_id
    AND i.status = 'pending'
    AND i.expires_at <= now();

  SELECT count(*) INTO v_active
  FROM public.parent_children pc
  JOIN public.users u ON u.id = pc.parent_id
  WHERE pc.child_id = p_child_id
    AND u.status = 'active';

  SELECT count(*) INTO v_pending
  FROM public.invitations i
  WHERE i.child_id = p_child_id
    AND i.status = 'pending'
    AND i.expires_at > now();

  IF v_active + v_pending >= 4 THEN
    RETURN QUERY SELECT 'max_parents'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.parent_children pc
    JOIN auth.users au ON au.id = pc.parent_id
    WHERE pc.child_id = p_child_id
      AND lower(au.email) = v_email
  ) OR EXISTS (
    SELECT 1
    FROM public.invitations i
    WHERE i.child_id = p_child_id
      AND i.status = 'pending'
      AND i.expires_at > now()
      AND lower(i.email) = v_email
  ) THEN
    RETURN QUERY SELECT 'duplicate_email'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.invitations i WHERE i.code = v_code
  ) THEN
    RETURN QUERY SELECT 'duplicate_code'::text, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  v_new_expiry := now() + interval '7 days';

  INSERT INTO public.invitations
    (child_id, invited_by, full_name, email, relationship, code, status, expires_at)
  VALUES
    (p_child_id, (SELECT auth.uid()), v_name, v_email, p_relationship, v_code, 'pending', v_new_expiry)
  RETURNING id INTO v_new_id;

  RETURN QUERY SELECT NULL::text, v_new_id, v_new_expiry;
END;
$$;

REVOKE ALL ON FUNCTION public.create_parent_invitation(uuid, text, text, public.relationship_type, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_parent_invitation(uuid, text, text, public.relationship_type, text)
  TO authenticated;

-- Activación: solo se acepta un registro con invitation_code válido; ignora metadata manipulada.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code   text := upper(btrim(COALESCE(NEW.raw_user_meta_data ->> 'invitation_code', '')));
  v_email  text := lower(btrim(COALESCE(NEW.email, '')));
  v_inv    public.invitations%ROWTYPE;
  v_room   public.rooms%ROWTYPE;
BEGIN
  IF v_code = '' THEN
    RAISE EXCEPTION 'invitation_code is required';
  END IF;

  SELECT i.* INTO v_inv
  FROM public.invitations i
  WHERE i.code = v_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation not found';
  END IF;

  IF v_inv.status <> 'pending' OR v_inv.expires_at <= now() OR lower(v_inv.email) <> v_email THEN
    RAISE EXCEPTION 'invitation is not valid for this email';
  END IF;

  SELECT r.* INTO v_room
  FROM public.childrens c
  JOIN public.rooms r ON r.id = c.room_id
  WHERE c.id = v_inv.child_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'child room not found';
  END IF;

  INSERT INTO public.users (id, daycare_id, role, status, full_name)
  VALUES (NEW.id, v_room.daycare_id, 'parent', 'active', v_inv.full_name);

  INSERT INTO public.parent_children (parent_id, child_id, relationship)
  VALUES (NEW.id, v_inv.child_id, v_inv.relationship);

  UPDATE public.invitations i
  SET status = 'accepted', accepted_at = now()
  WHERE i.id = v_inv.id;

  UPDATE public.childrens c
  SET photo_consent = true
  WHERE c.id = v_inv.child_id;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
