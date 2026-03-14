CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  role TEXT NOT NULL,
  can_manage_accounts BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_transfers BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_cards BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_bills BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_team BOOLEAN NOT NULL DEFAULT FALSE,
  can_view_compliance BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT permissions_role_check CHECK (
    role IN ('owner', 'admin', 'manager', 'accountant', 'member', 'viewer')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS permissions_team_id_user_id_key
  ON public.permissions (team_id, user_id);
CREATE INDEX IF NOT EXISTS permissions_business_id_idx ON public.permissions (business_id);
CREATE INDEX IF NOT EXISTS permissions_user_id_idx ON public.permissions (user_id);
CREATE INDEX IF NOT EXISTS permissions_role_idx ON public.permissions (role);
CREATE INDEX IF NOT EXISTS permissions_is_active_idx ON public.permissions (is_active);

CREATE TRIGGER set_permissions_updated_at
BEFORE UPDATE ON public.permissions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
