CREATE TYPE public.user_role AS ENUM ('staff', 'parent', 'admin');
CREATE TYPE public.user_status AS ENUM ('pending', 'active');

CREATE TABLE public.users (
  id                    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daycare_id            uuid NOT NULL REFERENCES public.daycares(id),
  role                  public.user_role NOT NULL DEFAULT 'parent',
  status                public.user_status NOT NULL DEFAULT 'active',
  full_name             text NOT NULL,
  avatar_url            text,
  notify_on_post        boolean NOT NULL DEFAULT true,
  daily_summary_enabled boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX users_daycare_id_idx ON public.users (daycare_id);

-- Devuelve el daycare del usuario autenticado sin consultar public.users bajo RLS
-- (evita recursión infinita en la política de SELECT).
CREATE FUNCTION public.current_user_daycare_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT daycare_id FROM public.users WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_daycare_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_daycare_id() TO authenticated;

-- Crea el perfil de aplicación cuando se registra un usuario en Auth.
-- Si falta daycare_id en raw_user_meta_data, no inserta y no rompe el registro en Auth.
CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_daycare_id uuid := (NEW.raw_user_meta_data ->> 'daycare_id')::uuid;
  v_role public.user_role := COALESCE(
    (NEW.raw_user_meta_data ->> 'role')::public.user_role,
    'parent'
  );
  v_full_name text := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
    split_part(NEW.email, '@', 1)
  );
BEGIN
  IF v_daycare_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.users (id, daycare_id, role, full_name)
  VALUES (NEW.id, v_daycare_id, v_role, v_full_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_select_same_daycare ON public.users
  FOR SELECT
  TO authenticated
  USING (daycare_id = (SELECT public.current_user_daycare_id()));
