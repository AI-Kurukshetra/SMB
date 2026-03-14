CREATE TABLE IF NOT EXISTS public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  document_id UUID NOT NULL UNIQUE REFERENCES public.documents(id) ON DELETE CASCADE,
  compliance_record_id UUID REFERENCES public.compliance_records(id) ON DELETE SET NULL,
  document_kind TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  issued_at DATE,
  expires_at DATE,
  verification_notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT kyc_documents_verification_status_check CHECK (
    verification_status IN ('pending', 'submitted', 'verified', 'rejected', 'expired')
  )
);

CREATE INDEX IF NOT EXISTS kyc_documents_business_id_idx ON public.kyc_documents (business_id);
CREATE INDEX IF NOT EXISTS kyc_documents_user_id_idx ON public.kyc_documents (user_id);
CREATE INDEX IF NOT EXISTS kyc_documents_compliance_record_id_idx ON public.kyc_documents (compliance_record_id);
CREATE INDEX IF NOT EXISTS kyc_documents_verification_status_idx ON public.kyc_documents (verification_status);
CREATE INDEX IF NOT EXISTS kyc_documents_verified_by_idx ON public.kyc_documents (verified_by);

CREATE TRIGGER set_kyc_documents_updated_at
BEFORE UPDATE ON public.kyc_documents
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
