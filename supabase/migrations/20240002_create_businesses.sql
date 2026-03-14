CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  legal_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  slug CITEXT NOT NULL UNIQUE,
  support_email CITEXT,
  support_phone TEXT,
  tax_id_masked TEXT,
  website_url TEXT,
  industry TEXT,
  country_code TEXT NOT NULL DEFAULT 'US',
  base_currency_code TEXT NOT NULL DEFAULT 'USD',
  onboarding_status TEXT NOT NULL DEFAULT 'draft',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT businesses_onboarding_status_check CHECK (
    onboarding_status IN ('draft', 'in_review', 'approved', 'rejected', 'suspended')
  )
);

ALTER TABLE public.users
  ADD CONSTRAINT users_business_id_fkey
  FOREIGN KEY (business_id)
  REFERENCES public.businesses(id)
  ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS businesses_owner_user_id_idx ON public.businesses (owner_user_id);
CREATE INDEX IF NOT EXISTS businesses_slug_idx ON public.businesses (slug);
CREATE INDEX IF NOT EXISTS businesses_is_active_idx ON public.businesses (is_active);

CREATE TRIGGER set_businesses_updated_at
BEFORE UPDATE ON public.businesses
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
