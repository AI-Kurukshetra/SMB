CREATE TABLE IF NOT EXISTS public.statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  generated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  statement_month INTEGER NOT NULL,
  statement_year INTEGER NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  opening_balance_cents INTEGER NOT NULL DEFAULT 0,
  closing_balance_cents INTEGER NOT NULL DEFAULT 0,
  total_inflow_cents INTEGER NOT NULL DEFAULT 0,
  total_outflow_cents INTEGER NOT NULL DEFAULT 0,
  file_path TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT statements_status_check CHECK (
    status IN ('draft', 'generated', 'published', 'archived')
  ),
  CONSTRAINT statements_month_check CHECK (
    statement_month BETWEEN 1 AND 12
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS statements_account_period_key
  ON public.statements (account_id, period_start, period_end);
CREATE INDEX IF NOT EXISTS statements_business_id_idx ON public.statements (business_id);
CREATE INDEX IF NOT EXISTS statements_generated_by_idx ON public.statements (generated_by);
CREATE INDEX IF NOT EXISTS statements_status_idx ON public.statements (status);
CREATE INDEX IF NOT EXISTS statements_month_year_idx ON public.statements (statement_year, statement_month);

CREATE TRIGGER set_statements_updated_at
BEFORE UPDATE ON public.statements
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
