CREATE TABLE IF NOT EXISTS public.integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL,
  integration_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'inactive',
  external_account_id TEXT,
  encrypted_config JSONB NOT NULL DEFAULT '{}'::JSONB,
  last_synced_at TIMESTAMPTZ,
  error_message TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT integrations_integration_type_check CHECK (
    integration_type IN ('accounting', 'payments', 'notifications', 'analytics', 'banking_partner')
  ),
  CONSTRAINT integrations_status_check CHECK (
    status IN ('inactive', 'active', 'errored', 'revoked')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS integrations_business_provider_external_key
  ON public.integrations (business_id, provider, external_account_id);
CREATE INDEX IF NOT EXISTS integrations_business_id_idx ON public.integrations (business_id);
CREATE INDEX IF NOT EXISTS integrations_created_by_idx ON public.integrations (created_by);
CREATE INDEX IF NOT EXISTS integrations_status_idx ON public.integrations (status);
CREATE INDEX IF NOT EXISTS integrations_type_idx ON public.integrations (integration_type);

CREATE TRIGGER set_integrations_updated_at
BEFORE UPDATE ON public.integrations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
