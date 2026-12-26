CREATE POLICY childrens_insert_staff_same_daycare ON public.childrens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = room_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
  );
