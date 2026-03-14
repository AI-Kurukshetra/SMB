CREATE TABLE IF NOT EXISTS public.compliance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  record_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  review_cycle TEXT,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT compliance_records_status_check CHECK (
    status IN ('pending', 'in_review', 'approved', 'rejected', 'expired')
  )
);

CREATE INDEX IF NOT EXISTS compliance_records_business_id_idx ON public.compliance_records (business_id);
CREATE INDEX IF NOT EXISTS compliance_records_owner_user_id_idx ON public.compliance_records (owner_user_id);
CREATE INDEX IF NOT EXISTS compliance_records_status_idx ON public.compliance_records (status);
CREATE INDEX IF NOT EXISTS compliance_records_due_at_idx ON public.compliance_records (due_at);
CREATE INDEX IF NOT EXISTS compliance_records_record_type_idx ON public.compliance_records (record_type);

CREATE TRIGGER set_compliance_records_updated_at
BEFORE UPDATE ON public.compliance_records
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
