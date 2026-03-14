CREATE TABLE IF NOT EXISTS public.rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  match_field TEXT NOT NULL,
  operator TEXT NOT NULL,
  match_value TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 100,
  auto_apply BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT rules_match_field_check CHECK (
    match_field IN ('description', 'counterparty_name', 'amount_cents', 'merchant_id')
  ),
  CONSTRAINT rules_operator_check CHECK (
    operator IN ('contains', 'equals', 'starts_with', 'ends_with', 'greater_than', 'less_than')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS rules_business_id_name_key
  ON public.rules (business_id, name);
CREATE INDEX IF NOT EXISTS rules_business_id_idx ON public.rules (business_id);
CREATE INDEX IF NOT EXISTS rules_category_id_idx ON public.rules (category_id);
CREATE INDEX IF NOT EXISTS rules_created_by_idx ON public.rules (created_by);
CREATE INDEX IF NOT EXISTS rules_priority_idx ON public.rules (business_id, priority);
CREATE INDEX IF NOT EXISTS rules_is_active_idx ON public.rules (is_active);

CREATE TRIGGER set_rules_updated_at
BEFORE UPDATE ON public.rules
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
