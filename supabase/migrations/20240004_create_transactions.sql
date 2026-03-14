CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  category_id UUID,
  merchant_id UUID,
  external_id TEXT,
  transaction_type TEXT NOT NULL,
  payment_rail TEXT NOT NULL DEFAULT 'internal',
  status TEXT NOT NULL DEFAULT 'posted',
  direction TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  description TEXT NOT NULL,
  memo TEXT,
  counterparty_name TEXT,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_at TIMESTAMPTZ,
  pending BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transactions_transaction_type_check CHECK (
    transaction_type IN ('debit', 'credit', 'fee', 'adjustment', 'refund')
  ),
  CONSTRAINT transactions_status_check CHECK (
    status IN ('pending', 'posted', 'settled', 'failed', 'reversed')
  ),
  CONSTRAINT transactions_direction_check CHECK (
    direction IN ('inflow', 'outflow')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS transactions_account_id_external_id_key
  ON public.transactions (account_id, external_id)
  WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS transactions_business_id_idx ON public.transactions (business_id);
CREATE INDEX IF NOT EXISTS transactions_account_id_idx ON public.transactions (account_id);
CREATE INDEX IF NOT EXISTS transactions_category_id_idx ON public.transactions (category_id);
CREATE INDEX IF NOT EXISTS transactions_merchant_id_idx ON public.transactions (merchant_id);
CREATE INDEX IF NOT EXISTS transactions_posted_at_idx ON public.transactions (posted_at DESC);
CREATE INDEX IF NOT EXISTS transactions_status_idx ON public.transactions (status);

CREATE TRIGGER set_transactions_updated_at
BEFORE UPDATE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
