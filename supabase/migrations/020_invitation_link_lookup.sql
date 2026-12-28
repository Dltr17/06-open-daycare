-- Lookup de invitación por código + token (invitations.id) para el enlace de activación.
-- Solo filtra datos del niño, sala, email y vencimiento cuando la invitación es válida.
CREATE FUNCTION public.get_invitation_by_code(p_code text, p_token uuid)
RETURNS TABLE (
  result        text,
  child_name    text,
  room_name     text,
  invited_email text,
  code          text,
  expires_at    timestamptz
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := upper(btrim(COALESCE(p_code, '')));
  v_inv  public.invitations%ROWTYPE;
BEGIN
  IF p_token IS NULL OR v_code !~ '^[A-Z0-9]{5}$' THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT i.* INTO v_inv
  FROM public.invitations i
  WHERE i.code = v_code
    AND i.id = p_token;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_inv.status = 'accepted' THEN
    RETURN QUERY SELECT 'accepted'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  ELSIF v_inv.status = 'cancelled' THEN
    RETURN QUERY SELECT 'cancelled'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  ELSIF v_inv.status = 'expired' OR v_inv.expires_at <= now() THEN
    RETURN QUERY SELECT 'expired'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.childrens c
    JOIN public.rooms r ON r.id = c.room_id
    WHERE c.id = v_inv.child_id
  ) THEN
    RETURN QUERY
    SELECT 'valid'::text, c.full_name, r.name, v_inv.email, v_inv.code, v_inv.expires_at
    FROM public.childrens c
    JOIN public.rooms r ON r.id = c.room_id
    WHERE c.id = v_inv.child_id;
  ELSE
    RETURN QUERY SELECT 'not_found'::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::timestamptz;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.get_invitation_by_code(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_invitation_by_code(text, uuid) TO anon, authenticated;
