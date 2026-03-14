CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL,
  account_subtype TEXT,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'active',
  routing_number TEXT,
  account_mask TEXT,
  available_balance_cents INTEGER NOT NULL DEFAULT 0,
  current_balance_cents INTEGER NOT NULL DEFAULT 0,
  ledger_balance_cents INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_synced_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT accounts_account_type_check CHECK (
    account_type IN ('checking', 'savings', 'reserve', 'credit', 'operating')
  ),
  CONSTRAINT accounts_status_check CHECK (
    status IN ('active', 'frozen', 'closed', 'pending')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS accounts_business_id_name_key
  ON public.accounts (business_id, name);
CREATE INDEX IF NOT EXISTS accounts_business_id_idx ON public.accounts (business_id);
CREATE INDEX IF NOT EXISTS accounts_created_by_idx ON public.accounts (created_by);
CREATE INDEX IF NOT EXISTS accounts_status_idx ON public.accounts (status);
CREATE INDEX IF NOT EXISTS accounts_type_idx ON public.accounts (account_type);
CREATE INDEX IF NOT EXISTS accounts_primary_idx ON public.accounts (business_id, is_primary);

CREATE TRIGGER set_accounts_updated_at
BEFORE UPDATE ON public.accounts
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
