-- SPEC 16: acceso de solo lectura para familiares (role = 'parent').
-- Helper SECURITY DEFINER para consultar parent_children sin recursión de RLS.
CREATE FUNCTION public.is_parent_linked_child(p_child_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_children pc
    WHERE pc.child_id = p_child_id
      AND pc.parent_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_parent_linked_child(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_parent_linked_child(uuid) TO authenticated;

-- staff/admin conserva el acceso de su guardería; parent solo ve sus niños vinculados.
DROP POLICY IF EXISTS childrens_select_same_daycare ON public.childrens;
CREATE POLICY childrens_select_same_daycare ON public.childrens
  FOR SELECT
  TO authenticated
  USING (
    (
      EXISTS (
        SELECT 1
        FROM public.users u
        WHERE u.id = (SELECT auth.uid())
          AND u.role IN ('staff', 'admin')
      )
      AND EXISTS (
        SELECT 1
        FROM public.rooms r
        WHERE r.id = childrens.room_id
          AND r.daycare_id = (SELECT public.current_user_daycare_id())
      )
    )
    OR (
      EXISTS (
        SELECT 1
        FROM public.users u
        WHERE u.id = (SELECT auth.uid())
          AND u.role = 'parent'
      )
      AND (SELECT public.is_parent_linked_child(childrens.id))
    )
  );

-- staff/admin conserva el acceso de su guardería; parent solo ve vínculos de sus niños.
DROP POLICY IF EXISTS parent_children_select_same_daycare ON public.parent_children;
CREATE POLICY parent_children_select_same_daycare ON public.parent_children
  FOR SELECT
  TO authenticated
  USING (
    (
      EXISTS (
        SELECT 1
        FROM public.users u
        WHERE u.id = (SELECT auth.uid())
          AND u.role IN ('staff', 'admin')
      )
      AND EXISTS (
        SELECT 1
        FROM public.childrens c
        JOIN public.rooms r ON r.id = c.room_id
        WHERE c.id = parent_children.child_id
          AND r.daycare_id = (SELECT public.current_user_daycare_id())
      )
    )
    OR (
      EXISTS (
        SELECT 1
        FROM public.users u
        WHERE u.id = (SELECT auth.uid())
          AND u.role = 'parent'
      )
      AND (SELECT public.is_parent_linked_child(parent_children.child_id))
    )
  );
