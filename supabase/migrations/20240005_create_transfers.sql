CREATE TABLE IF NOT EXISTS public.transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  from_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  to_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  recipient_id UUID,
  initiated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  transfer_type TEXT NOT NULL,
  transfer_rail TEXT NOT NULL DEFAULT 'ach',
  status TEXT NOT NULL DEFAULT 'pending',
  amount_cents INTEGER NOT NULL,
  fee_cents INTEGER NOT NULL DEFAULT 0,
  reference TEXT,
  description TEXT,
  scheduled_for TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  failure_reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transfers_transfer_type_check CHECK (
    transfer_type IN ('internal', 'recipient', 'wire', 'ach', 'book')
  ),
  CONSTRAINT transfers_transfer_rail_check CHECK (
    transfer_rail IN ('ach', 'wire', 'book', 'card')
  ),
  CONSTRAINT transfers_status_check CHECK (
    status IN ('pending', 'scheduled', 'processing', 'completed', 'failed', 'cancelled')
  )
);

CREATE INDEX IF NOT EXISTS transfers_business_id_idx ON public.transfers (business_id);
CREATE INDEX IF NOT EXISTS transfers_from_account_id_idx ON public.transfers (from_account_id);
CREATE INDEX IF NOT EXISTS transfers_to_account_id_idx ON public.transfers (to_account_id);
CREATE INDEX IF NOT EXISTS transfers_recipient_id_idx ON public.transfers (recipient_id);
CREATE INDEX IF NOT EXISTS transfers_initiated_by_idx ON public.transfers (initiated_by);
CREATE INDEX IF NOT EXISTS transfers_status_idx ON public.transfers (status);
CREATE INDEX IF NOT EXISTS transfers_scheduled_for_idx ON public.transfers (scheduled_for);

CREATE TRIGGER set_transfers_updated_at
BEFORE UPDATE ON public.transfers
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
