CREATE TABLE IF NOT EXISTS public.cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  card_type TEXT NOT NULL DEFAULT 'virtual',
  brand TEXT NOT NULL DEFAULT 'visa',
  status TEXT NOT NULL DEFAULT 'active',
  nickname TEXT,
  last_four TEXT NOT NULL,
  spending_limit_cents INTEGER,
  spent_today_cents INTEGER NOT NULL DEFAULT 0,
  spent_cycle_cents INTEGER NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  expires_month INTEGER,
  expires_year INTEGER,
  frozen_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cards_card_type_check CHECK (
    card_type IN ('virtual', 'physical')
  ),
  CONSTRAINT cards_status_check CHECK (
    status IN ('active', 'frozen', 'cancelled', 'expired')
  ),
  CONSTRAINT cards_last_four_check CHECK (char_length(last_four) = 4)
);

CREATE INDEX IF NOT EXISTS cards_business_id_idx ON public.cards (business_id);
CREATE INDEX IF NOT EXISTS cards_account_id_idx ON public.cards (account_id);
CREATE INDEX IF NOT EXISTS cards_owner_user_id_idx ON public.cards (owner_user_id);
CREATE INDEX IF NOT EXISTS cards_status_idx ON public.cards (status);
CREATE INDEX IF NOT EXISTS cards_last_four_idx ON public.cards (last_four);

CREATE TRIGGER set_cards_updated_at
BEFORE UPDATE ON public.cards
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
