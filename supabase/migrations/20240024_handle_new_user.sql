-- Create public.users row when auth.users is inserted (SMTP signup).
-- Uses raw_user_meta_data from signUp({ options: { data: { first_name, last_name } } }).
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
    onboarding_status
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.email, ''),
    'email_verified'
  );
  RETURN NEW;
END;
$$;

-- Trigger runs in auth schema; function lives in public.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user();
