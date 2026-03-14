CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  target_amount_cents INTEGER NOT NULL,
  current_amount_cents INTEGER NOT NULL DEFAULT 0,
  target_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT goals_status_check CHECK (
    status IN ('active', 'completed', 'paused', 'cancelled')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS goals_business_id_name_key
  ON public.goals (business_id, name);
CREATE INDEX IF NOT EXISTS goals_business_id_idx ON public.goals (business_id);
CREATE INDEX IF NOT EXISTS goals_account_id_idx ON public.goals (account_id);
CREATE INDEX IF NOT EXISTS goals_created_by_idx ON public.goals (created_by);
CREATE INDEX IF NOT EXISTS goals_status_idx ON public.goals (status);
CREATE INDEX IF NOT EXISTS goals_target_date_idx ON public.goals (target_date);

CREATE TRIGGER set_goals_updated_at
BEFORE UPDATE ON public.goals
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
