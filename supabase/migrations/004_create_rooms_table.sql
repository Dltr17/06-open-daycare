CREATE TABLE public.rooms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid NOT NULL REFERENCES public.daycares(id),
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX rooms_daycare_id_idx ON public.rooms (daycare_id);

CREATE TRIGGER rooms_set_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY rooms_select_same_daycare ON public.rooms
  FOR SELECT
  TO authenticated
  USING (daycare_id = (SELECT public.current_user_daycare_id()));

INSERT INTO public.rooms (daycare_id, name)
SELECT d.id, v.name
FROM (VALUES
  ('Sala Soles'),
  ('Sala Lunas'),
  ('Sala Estrellas')
) AS v(name)
JOIN public.daycares d ON d.name = 'Guardería Sala Soles'
WHERE NOT EXISTS (
  SELECT 1
  FROM public.rooms r
  WHERE r.daycare_id = d.id
    AND r.name = v.name
);
