CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  team_type TEXT NOT NULL DEFAULT 'operational',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT teams_team_type_check CHECK (
    team_type IN ('operational', 'finance', 'approvals', 'executive', 'custom')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS teams_business_id_name_key
  ON public.teams (business_id, name);
CREATE INDEX IF NOT EXISTS teams_business_id_idx ON public.teams (business_id);
CREATE INDEX IF NOT EXISTS teams_created_by_idx ON public.teams (created_by);
CREATE INDEX IF NOT EXISTS teams_is_active_idx ON public.teams (is_active);

CREATE TRIGGER set_teams_updated_at
BEFORE UPDATE ON public.teams
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
