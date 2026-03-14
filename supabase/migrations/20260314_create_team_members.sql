CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  invited_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  email CITEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'invited',
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT team_members_role_check CHECK (
    role IN ('owner', 'admin', 'member', 'view_only')
  ),
  CONSTRAINT team_members_status_check CHECK (
    status IN ('active', 'invited')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS team_members_business_email_key
  ON public.team_members (business_id, email);

CREATE UNIQUE INDEX IF NOT EXISTS team_members_business_user_key
  ON public.team_members (business_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS team_members_business_id_idx
  ON public.team_members (business_id);

CREATE INDEX IF NOT EXISTS team_members_user_id_idx
  ON public.team_members (user_id);

CREATE TRIGGER set_team_members_updated_at
BEFORE UPDATE ON public.team_members
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business members can view team members"
ON public.team_members
FOR SELECT
TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Business members can insert team members"
ON public.team_members
FOR INSERT
TO authenticated
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Business members can update team members"
ON public.team_members
FOR UPDATE
TO authenticated
USING (public.is_business_member(business_id))
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Business members can delete team members"
ON public.team_members
FOR DELETE
TO authenticated
USING (public.is_business_member(business_id));

INSERT INTO public.team_members (
  business_id,
  user_id,
  invited_by,
  email,
  full_name,
  role,
  status,
  accepted_at
)
SELECT
  b.id,
  b.owner_user_id,
  b.owner_user_id,
  LOWER(u.work_email::TEXT),
  NULLIF(TRIM(CONCAT(COALESCE(u.legal_first_name, ''), ' ', COALESCE(u.legal_last_name, ''))), ''),
  'owner',
  'active',
  NOW()
FROM public.businesses b
JOIN public.users u ON u.id = b.owner_user_id
ON CONFLICT (business_id, email)
DO UPDATE SET
  user_id = EXCLUDED.user_id,
  role = 'owner',
  status = 'active',
  invited_by = EXCLUDED.invited_by,
  accepted_at = NOW();

