CREATE TYPE public.child_status AS ENUM ('active', 'archived');

CREATE TABLE public.childrens (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id       uuid NOT NULL REFERENCES public.rooms(id),
  full_name     text NOT NULL,
  birth_date    date NOT NULL,
  enrolled_at   date NOT NULL,
  medical_notes text,
  allergy_tags  text[] NOT NULL DEFAULT '{}',
  photo_consent boolean NOT NULL DEFAULT true,
  status        public.child_status NOT NULL DEFAULT 'active',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX childrens_room_id_idx ON public.childrens (room_id);

CREATE TRIGGER childrens_set_updated_at
  BEFORE UPDATE ON public.childrens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.childrens ENABLE ROW LEVEL SECURITY;

CREATE POLICY childrens_select_same_daycare ON public.childrens
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = room_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
  );

INSERT INTO public.childrens
  (room_id, full_name, birth_date, enrolled_at, allergy_tags, medical_notes)
SELECT r.id, v.full_name, v.birth_date, v.enrolled_at, v.allergy_tags, v.medical_notes
FROM (VALUES
  ('Mateo Fernández',  date '2022-03-12', date '2025-02-01', ARRAY['MANÍ'],    'Alergia al maní. Evitar frutos secos. Lleva inhalador en la mochila.'),
  ('Sofía Méndez',     date '2023-07-08', date '2025-03-01', ARRAY[]::text[], NULL::text),
  ('Benjamín Ruiz',    date '2022-01-21', date '2025-01-01', ARRAY[]::text[], NULL::text),
  ('Valentina Soto',   date '2023-11-03', date '2025-04-01', ARRAY[]::text[], NULL::text),
  ('Tomás Díaz',       date '2022-11-17', date '2025-02-01', ARRAY['LACTOSA'], 'Intolerancia a la lactosa. Evitar lácteos; en la merienda toma bebida vegetal.'),
  ('Emma Castro',      date '2023-05-05', date '2025-05-01', ARRAY[]::text[], NULL::text),
  ('Lucas Romero',     date '2022-09-30', date '2025-01-01', ARRAY[]::text[], NULL::text),
  ('Olivia Vega',      date '2024-02-14', date '2025-06-01', ARRAY[]::text[], NULL::text)
) AS v(full_name, birth_date, enrolled_at, allergy_tags, medical_notes)
JOIN public.rooms r ON r.name = 'Sala Soles'
 AND r.daycare_id = (SELECT id FROM public.daycares WHERE name = 'Guardería Sala Soles')
WHERE NOT EXISTS (
  SELECT 1 FROM public.childrens c
  WHERE c.room_id = r.id AND c.full_name = v.full_name
);
