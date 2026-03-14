CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug CITEXT NOT NULL,
  category_type TEXT NOT NULL DEFAULT 'expense',
  color_token TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT categories_category_type_check CHECK (
    category_type IN ('income', 'expense', 'transfer', 'other')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS categories_business_id_name_key
  ON public.categories (business_id, name);
CREATE UNIQUE INDEX IF NOT EXISTS categories_business_id_slug_key
  ON public.categories (business_id, slug);
CREATE INDEX IF NOT EXISTS categories_business_id_idx ON public.categories (business_id);
CREATE INDEX IF NOT EXISTS categories_is_active_idx ON public.categories (is_active);

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_category_id_fkey
  FOREIGN KEY (category_id)
  REFERENCES public.categories(id)
  ON DELETE SET NULL;

CREATE TRIGGER set_categories_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
