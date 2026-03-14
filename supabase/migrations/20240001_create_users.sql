CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID,
  legal_first_name TEXT NOT NULL,
  legal_last_name TEXT NOT NULL,
  work_email CITEXT NOT NULL UNIQUE,
  phone_number TEXT,
  date_of_birth DATE,
  job_title TEXT,
  avatar_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  locale TEXT NOT NULL DEFAULT 'en-US',
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  onboarding_status TEXT NOT NULL DEFAULT 'pending',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_onboarding_status_check CHECK (
    onboarding_status IN ('pending', 'email_verified', 'two_factor_setup', 'active', 'suspended')
  )
);

CREATE INDEX IF NOT EXISTS users_auth_user_id_idx ON public.users (auth_user_id);
CREATE INDEX IF NOT EXISTS users_business_id_idx ON public.users (business_id);
CREATE INDEX IF NOT EXISTS users_work_email_idx ON public.users (work_email);
CREATE INDEX IF NOT EXISTS users_is_active_idx ON public.users (is_active);

CREATE TRIGGER set_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
