CREATE TYPE public.relationship_type AS ENUM ('father', 'mother', 'guardian');
CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'expired', 'cancelled');

CREATE TABLE public.invitations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id      uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  invited_by    uuid NOT NULL REFERENCES public.users(id),
  full_name     text NOT NULL,
  email         text NOT NULL,
  relationship  public.relationship_type NOT NULL,
  code          text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{5}$'),
  status        public.invitation_status NOT NULL DEFAULT 'pending',
  expires_at    timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX invitations_child_id_idx ON public.invitations (child_id);
CREATE UNIQUE INDEX invitations_pending_child_email_idx
  ON public.invitations (child_id, lower(email))
  WHERE status = 'pending';

CREATE TABLE public.parent_children (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  child_id      uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  relationship  public.relationship_type NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (parent_id, child_id)
);

CREATE INDEX parent_children_child_id_idx ON public.parent_children (child_id);

REVOKE ALL ON public.invitations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.invitations TO authenticated;
GRANT ALL ON public.invitations TO service_role;

REVOKE ALL ON public.parent_children FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.parent_children TO authenticated;
GRANT ALL ON public.parent_children TO service_role;

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_children ENABLE ROW LEVEL SECURITY;

CREATE POLICY invitations_select_staff_same_daycare ON public.invitations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.childrens c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = child_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
    AND invited_by = (SELECT auth.uid())
  );

CREATE POLICY invitations_insert_staff_same_daycare ON public.invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.childrens c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = child_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
    AND invited_by = (SELECT auth.uid())
  );

CREATE POLICY invitations_update_staff_same_daycare ON public.invitations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.childrens c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = child_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
    AND invited_by = (SELECT auth.uid())
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.childrens c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = child_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
    AND invited_by = (SELECT auth.uid())
  );

CREATE POLICY parent_children_select_same_daycare ON public.parent_children
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.childrens c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = child_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
  );
