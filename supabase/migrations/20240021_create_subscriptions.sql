CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  billing_frequency TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  amount_cents INTEGER NOT NULL,
  started_at DATE,
  next_billing_at DATE,
  cancelled_at TIMESTAMPTZ,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT subscriptions_billing_frequency_check CHECK (
    billing_frequency IN ('weekly', 'monthly', 'quarterly', 'annually')
  ),
  CONSTRAINT subscriptions_status_check CHECK (
    status IN ('active', 'paused', 'cancelled', 'trial')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_business_id_name_key
  ON public.subscriptions (business_id, name);
CREATE INDEX IF NOT EXISTS subscriptions_business_id_idx ON public.subscriptions (business_id);
CREATE INDEX IF NOT EXISTS subscriptions_merchant_id_idx ON public.subscriptions (merchant_id);
CREATE INDEX IF NOT EXISTS subscriptions_account_id_idx ON public.subscriptions (account_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON public.subscriptions (status);
CREATE INDEX IF NOT EXISTS subscriptions_next_billing_at_idx ON public.subscriptions (next_billing_at);

CREATE TRIGGER set_subscriptions_updated_at
BEFORE UPDATE ON public.subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
