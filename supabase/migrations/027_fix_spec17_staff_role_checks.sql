-- SPEC 17 (corrección): las ramas de staff deben comprobar también el rol del usuario autenticado.
-- Sin este check, un parent de la misma guardería hereda la visibilidad de staff y puede
-- eliminar/insertar en post_children y post_photos, incumpliendo los criterios de solo lectura.

DROP POLICY IF EXISTS posts_select_same_daycare ON public.posts;
CREATE POLICY posts_select_same_daycare ON public.posts FOR SELECT TO authenticated
USING (
  (
    EXISTS (
      SELECT 1 FROM public.users actor
      WHERE actor.id = (SELECT auth.uid())
        AND actor.role IN ('staff', 'admin')
    )
    AND EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = posts.author_id
        AND u.daycare_id = (SELECT public.current_user_daycare_id())
        AND u.role IN ('staff', 'admin')
    )
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(posts.id))
  )
);

DROP POLICY IF EXISTS post_children_select_same_daycare ON public.post_children;
CREATE POLICY post_children_select_same_daycare ON public.post_children FOR SELECT TO authenticated
USING (
  (
    EXISTS (
      SELECT 1 FROM public.users actor
      WHERE actor.id = (SELECT auth.uid())
        AND actor.role IN ('staff', 'admin')
    )
    AND EXISTS (
      SELECT 1 FROM public.users u
      JOIN public.posts p ON p.author_id = u.id
      WHERE p.id = post_children.post_id
        AND u.daycare_id = (SELECT public.current_user_daycare_id())
        AND u.role IN ('staff', 'admin')
    )
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_parent_linked_child(post_children.child_id))
  )
);

DROP POLICY IF EXISTS post_children_insert_staff_same_daycare ON public.post_children;
CREATE POLICY post_children_insert_staff_same_daycare ON public.post_children FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users actor
    WHERE actor.id = (SELECT auth.uid())
      AND actor.role IN ('staff', 'admin')
  )
  AND EXISTS (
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

DROP POLICY IF EXISTS post_children_delete_staff_same_daycare ON public.post_children;
CREATE POLICY post_children_delete_staff_same_daycare ON public.post_children FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users actor
    WHERE actor.id = (SELECT auth.uid())
      AND actor.role IN ('staff', 'admin')
  )
  AND EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

DROP POLICY IF EXISTS post_photos_select_same_daycare ON public.post_photos;
CREATE POLICY post_photos_select_same_daycare ON public.post_photos FOR SELECT TO authenticated
USING (
  (
    EXISTS (
      SELECT 1 FROM public.users actor
      WHERE actor.id = (SELECT auth.uid())
        AND actor.role IN ('staff', 'admin')
    )
    AND EXISTS (
      SELECT 1 FROM public.users u
      JOIN public.posts p ON p.author_id = u.id
      WHERE p.id = post_photos.post_id
        AND u.daycare_id = (SELECT public.current_user_daycare_id())
        AND u.role IN ('staff', 'admin')
    )
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(post_photos.post_id))
  )
);

DROP POLICY IF EXISTS post_photos_insert_staff_same_daycare ON public.post_photos;
CREATE POLICY post_photos_insert_staff_same_daycare ON public.post_photos FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users actor
    WHERE actor.id = (SELECT auth.uid())
      AND actor.role IN ('staff', 'admin')
  )
  AND EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_photos.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

DROP POLICY IF EXISTS post_photos_select_visible ON storage.objects;
CREATE POLICY post_photos_select_visible ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'post-photos'
  AND EXISTS (
    SELECT 1 FROM public.post_photos pp
    WHERE pp.url = name
      AND (
        (
          EXISTS (
            SELECT 1 FROM public.users actor
            WHERE actor.id = (SELECT auth.uid())
              AND actor.role IN ('staff', 'admin')
          )
          AND EXISTS (
            SELECT 1 FROM public.users u
            JOIN public.posts p ON p.author_id = u.id
            WHERE p.id = pp.post_id
              AND u.daycare_id = (SELECT public.current_user_daycare_id())
              AND u.role IN ('staff', 'admin')
          )
        )
        OR (
          EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
          AND (SELECT public.is_post_visible_to_parent(pp.post_id))
        )
      )
  )
);
