CREATE TABLE IF NOT EXISTS public.recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  recipient_type TEXT NOT NULL DEFAULT 'business',
  delivery_method TEXT NOT NULL DEFAULT 'ach',
  email CITEXT,
  phone_number TEXT,
  bank_name TEXT,
  routing_number TEXT,
  account_mask TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT recipients_recipient_type_check CHECK (
    recipient_type IN ('business', 'individual', 'vendor')
  ),
  CONSTRAINT recipients_delivery_method_check CHECK (
    delivery_method IN ('ach', 'wire', 'check')
  ),
  CONSTRAINT recipients_status_check CHECK (
    status IN ('active', 'inactive', 'blocked')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS recipients_business_id_name_key
  ON public.recipients (business_id, name);
CREATE INDEX IF NOT EXISTS recipients_business_id_idx ON public.recipients (business_id);
CREATE INDEX IF NOT EXISTS recipients_created_by_idx ON public.recipients (created_by);
CREATE INDEX IF NOT EXISTS recipients_status_idx ON public.recipients (status);
CREATE INDEX IF NOT EXISTS recipients_delivery_method_idx ON public.recipients (delivery_method);

ALTER TABLE public.transfers
  ADD CONSTRAINT transfers_recipient_id_fkey
  FOREIGN KEY (recipient_id)
  REFERENCES public.recipients(id)
  ON DELETE SET NULL;

CREATE TRIGGER set_recipients_updated_at
BEFORE UPDATE ON public.recipients
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
