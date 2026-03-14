CREATE TABLE IF NOT EXISTS public.bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  recipient_id UUID REFERENCES public.recipients(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  bill_number TEXT,
  amount_cents INTEGER NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'scheduled',
  due_date DATE NOT NULL,
  scheduled_for TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  frequency TEXT NOT NULL DEFAULT 'one_time',
  memo TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT bills_status_check CHECK (
    status IN ('draft', 'scheduled', 'processing', 'paid', 'overdue', 'cancelled')
  ),
  CONSTRAINT bills_frequency_check CHECK (
    frequency IN ('one_time', 'weekly', 'monthly', 'quarterly', 'annually')
  )
);

CREATE INDEX IF NOT EXISTS bills_business_id_idx ON public.bills (business_id);
CREATE INDEX IF NOT EXISTS bills_account_id_idx ON public.bills (account_id);
CREATE INDEX IF NOT EXISTS bills_recipient_id_idx ON public.bills (recipient_id);
CREATE INDEX IF NOT EXISTS bills_status_idx ON public.bills (status);
CREATE INDEX IF NOT EXISTS bills_due_date_idx ON public.bills (due_date);

CREATE TRIGGER set_bills_updated_at
BEFORE UPDATE ON public.bills
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
