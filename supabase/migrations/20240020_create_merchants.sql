CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  merchant_category_code TEXT,
  website_url TEXT,
  support_email CITEXT,
  support_phone TEXT,
  location JSONB NOT NULL DEFAULT '{}'::JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS merchants_business_id_name_key
  ON public.merchants (business_id, name);
CREATE INDEX IF NOT EXISTS merchants_business_id_idx ON public.merchants (business_id);
CREATE INDEX IF NOT EXISTS merchants_mcc_idx ON public.merchants (merchant_category_code);

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_merchant_id_fkey
  FOREIGN KEY (merchant_id)
  REFERENCES public.merchants(id)
  ON DELETE SET NULL;

CREATE TRIGGER set_merchants_updated_at
BEFORE UPDATE ON public.merchants
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
