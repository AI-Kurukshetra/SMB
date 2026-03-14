CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  status TEXT NOT NULL DEFAULT 'unread',
  delivery_channel TEXT NOT NULL DEFAULT 'in_app',
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT notifications_severity_check CHECK (
    severity IN ('info', 'warning', 'critical')
  ),
  CONSTRAINT notifications_status_check CHECK (
    status IN ('unread', 'read', 'archived')
  ),
  CONSTRAINT notifications_delivery_channel_check CHECK (
    delivery_channel IN ('in_app', 'email', 'sms')
  )
);

CREATE INDEX IF NOT EXISTS notifications_business_id_idx ON public.notifications (business_id);
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS notifications_account_id_idx ON public.notifications (account_id);
CREATE INDEX IF NOT EXISTS notifications_status_idx ON public.notifications (status);
CREATE INDEX IF NOT EXISTS notifications_created_at_idx ON public.notifications (created_at DESC);

CREATE TRIGGER set_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
