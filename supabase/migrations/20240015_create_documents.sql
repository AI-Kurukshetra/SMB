CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  related_entity_type TEXT,
  related_entity_id UUID,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  checksum TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT documents_status_check CHECK (
    status IN ('pending', 'verified', 'rejected', 'archived')
  )
);

CREATE INDEX IF NOT EXISTS documents_business_id_idx ON public.documents (business_id);
CREATE INDEX IF NOT EXISTS documents_uploaded_by_idx ON public.documents (uploaded_by);
CREATE INDEX IF NOT EXISTS documents_related_entity_idx ON public.documents (related_entity_type, related_entity_id);
CREATE INDEX IF NOT EXISTS documents_status_idx ON public.documents (status);
CREATE INDEX IF NOT EXISTS documents_document_type_idx ON public.documents (document_type);

CREATE TRIGGER set_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
