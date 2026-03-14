CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (
    auth_user_id,
    legal_first_name,
    legal_last_name,
    work_email,
    email_verified_at,
    onboarding_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.email, ''),
    NEW.email_confirmed_at,
    CASE
      WHEN NEW.email_confirmed_at IS NOT NULL THEN 'email_verified'
      ELSE 'pending'
    END,
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user();

INSERT INTO public.users (
  auth_user_id,
  legal_first_name,
  legal_last_name,
  work_email,
  email_verified_at,
  onboarding_status,
  created_at,
  updated_at
)
SELECT
  auth_user.id,
  COALESCE(auth_user.raw_user_meta_data->>'first_name', 'User'),
  COALESCE(auth_user.raw_user_meta_data->>'last_name', ''),
  COALESCE(auth_user.email, ''),
  auth_user.email_confirmed_at,
  CASE
    WHEN auth_user.email_confirmed_at IS NOT NULL THEN 'email_verified'
    ELSE 'pending'
  END,
  COALESCE(auth_user.created_at, NOW()),
  NOW()
FROM auth.users AS auth_user
LEFT JOIN public.users AS app_user
  ON app_user.auth_user_id = auth_user.id
WHERE app_user.auth_user_id IS NULL
  AND auth_user.email IS NOT NULL;
