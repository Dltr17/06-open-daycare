-- SPEC 17: tablas de publicaciones, políticas RLS y Storage privado de fotos.

CREATE TYPE public.post_type AS ENUM (
  'meal', 'nap', 'activity', 'achievement', 'encouragement', 'photo', 'announcement'
);

CREATE TABLE public.posts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  room_id       uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  type          public.post_type NOT NULL,
  title         text,
  body          text NOT NULL CHECK (btrim(body) <> ''),
  published_at  timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.post_children (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, child_id)
);

CREATE TABLE public.post_photos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  url        text NOT NULL,
  width      integer CHECK (width IS NULL OR width > 0),
  height     integer CHECK (height IS NULL OR height > 0),
  position   integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX posts_daycare_author_idx ON public.posts (author_id, published_at DESC);
CREATE INDEX posts_room_published_idx ON public.posts (room_id, published_at DESC);
CREATE INDEX post_children_child_idx ON public.post_children (child_id);
CREATE UNIQUE INDEX post_photos_post_position_idx ON public.post_photos (post_id, position);

-- Reutiliza public.set_updated_at() creado en 002_create_users_table.sql.
CREATE TRIGGER posts_set_updated_at BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_photos ENABLE ROW LEVEL SECURITY;

-- Helper SECURITY DEFINER para evitar recursión de RLS entre posts, post_children y post_photos.
CREATE FUNCTION public.is_post_visible_to_parent(p_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.post_children pc
    WHERE pc.post_id = p_post_id
      AND (SELECT public.is_parent_linked_child(pc.child_id))
  ) OR EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.childrens c ON c.room_id = r.id
    WHERE r.id = (SELECT p.room_id FROM public.posts p WHERE p.id = p_post_id)
      AND (SELECT public.is_parent_linked_child(c.id))
  );
$$;

REVOKE ALL ON FUNCTION public.is_post_visible_to_parent(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_post_visible_to_parent(uuid) TO authenticated;

-- public.posts
CREATE POLICY posts_select_same_daycare ON public.posts FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = posts.author_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(posts.id))
  )
);

CREATE POLICY posts_insert_staff_same_daycare ON public.posts FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = (SELECT auth.uid())
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  AND author_id = (SELECT auth.uid())
  AND (room_id IS NULL OR EXISTS (
    SELECT 1 FROM public.rooms r
    WHERE r.id = room_id AND r.daycare_id = (SELECT public.current_user_daycare_id())
  ))
);

-- public.post_children
CREATE POLICY post_children_select_same_daycare ON public.post_children FOR SELECT TO authenticated
USING (
  (EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  ))
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_parent_linked_child(post_children.child_id))
  )
);

CREATE POLICY post_children_insert_staff_same_daycare ON public.post_children FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  AND EXISTS (
    SELECT 1 FROM public.childrens c
    JOIN public.rooms r ON r.id = c.room_id
    WHERE c.id = post_children.child_id
      AND r.daycare_id = (SELECT public.current_user_daycare_id())
  )
);

CREATE POLICY post_children_delete_staff_same_daycare ON public.post_children FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

-- public.post_photos
CREATE POLICY post_photos_select_same_daycare ON public.post_photos FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_photos.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(post_photos.post_id))
  )
);

CREATE POLICY post_photos_insert_staff_same_daycare ON public.post_photos FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_photos.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

-- Bucket privado y políticas de Storage.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-photos', 'post-photos', false, 5242880, ARRAY['image/webp', 'image/jpeg'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY post_photos_insert_staff_same_daycare ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'post-photos'
  AND (storage.foldername(name))[1] = (SELECT public.current_user_daycare_id()::text)
  AND EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = (SELECT auth.uid()) AND u.role IN ('staff', 'admin')
  )
);

CREATE POLICY post_photos_select_visible ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'post-photos'
  AND EXISTS (
    SELECT 1 FROM public.post_photos pp
    WHERE pp.url = name
      AND (
        (EXISTS (
          SELECT 1 FROM public.users u
          JOIN public.posts p ON p.author_id = u.id
          WHERE p.id = pp.post_id
            AND u.daycare_id = (SELECT public.current_user_daycare_id())
            AND u.role IN ('staff', 'admin')
        ))
        OR (
          EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
          AND (SELECT public.is_post_visible_to_parent(pp.post_id))
        )
      )
  )
);

-- Grants explícitos (sin UPDATE en las tres tablas ni FORCE ROW LEVEL SECURITY).
REVOKE ALL ON TABLE public.posts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.posts TO authenticated;

REVOKE ALL ON TABLE public.post_children FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.post_children TO authenticated;

REVOKE ALL ON TABLE public.post_photos FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.post_photos TO authenticated;

GRANT ALL ON TABLE public.posts, public.post_children, public.post_photos TO service_role;

-- Siembra de las 3 publicaciones de data/mock.ts con el staff real y las horas del día de aplicación.
INSERT INTO public.posts (author_id, room_id, type, body, published_at)
SELECT
  au.id,
  r.id,
  v.type::public.post_type,
  v.body,
  (current_date + v.published_time)::timestamptz
FROM (VALUES
  (
    'achievement',
    '¡Usó el orinal solito por primera vez! Estaba feliz de contárselo a todos. Un gran paso.',
    time '14:20',
    NULL::text
  ),
  (
    'activity',
    'Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.',
    time '09:40',
    NULL::text
  ),
  (
    'announcement',
    'El viernes salimos al parque por la mañana. Recuerden mandar gorra y una botellita de agua.',
    time '07:50',
    'Sala Soles'
  )
) AS v(type, body, published_time, room_name)
JOIN public.daycares d ON d.name = 'Guardería Sala Soles'
JOIN public.users u ON u.daycare_id = d.id AND u.role IN ('staff', 'admin')
JOIN auth.users au ON au.id = u.id AND au.email = 'staff@salasoles.test'
LEFT JOIN public.rooms r ON r.daycare_id = d.id AND r.name = v.room_name
WHERE (v.room_name IS NULL OR r.id IS NOT NULL)
  AND NOT EXISTS (
    SELECT 1 FROM public.posts p WHERE p.body = v.body
  );

INSERT INTO public.post_children (post_id, child_id)
SELECT p.id, c.id
FROM public.posts p
JOIN public.childrens c ON c.full_name = 'Mateo Fernández'
JOIN public.rooms r ON r.id = c.room_id
JOIN public.daycares d ON d.id = r.daycare_id AND d.name = 'Guardería Sala Soles'
WHERE p.body IN (
  '¡Usó el orinal solito por primera vez! Estaba feliz de contárselo a todos. Un gran paso.',
  'Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.'
)
AND NOT EXISTS (
  SELECT 1 FROM public.post_children pc WHERE pc.post_id = p.id AND pc.child_id = c.id
);
