-- Create notifications table for in-app notifications
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  ride_id UUID REFERENCES public.rides(id),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can view own notifications
CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (user_id = auth.uid());

-- Users can update own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (user_id = auth.uid());

-- System/admin can create notifications
CREATE POLICY "Admins can manage notifications"
ON public.notifications FOR ALL
USING (is_admin());

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Trigger to create notification when a business ride is created
CREATE OR REPLACE FUNCTION public.notify_business_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Only for business/invoice rides
  IF NEW.payment_method = 'invoice' AND NEW.customer_id IS NOT NULL THEN
    -- Notify customer
    INSERT INTO public.notifications (user_id, title, message, type, ride_id)
    VALUES (
      NEW.customer_id,
      'Boeking bevestigd',
      'Uw zakelijke rit op ' || to_char(NEW.pickup_time AT TIME ZONE 'Europe/Brussels', 'DD/MM/YYYY HH24:MI') || ' van ' || NEW.pickup_location || ' is bevestigd.',
      'booking_confirmed',
      NEW.id
    );
  END IF;
  
  -- Notify on status changes  
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.customer_id IS NOT NULL THEN
    IF NEW.status = 'accepted' THEN
      INSERT INTO public.notifications (user_id, title, message, type, ride_id)
      VALUES (
        NEW.customer_id,
        'Chauffeur toegewezen',
        'Een chauffeur is toegewezen aan uw rit van ' || NEW.pickup_location || '.',
        'driver_assigned',
        NEW.id
      );
    ELSIF NEW.status = 'in_progress' THEN
      INSERT INTO public.notifications (user_id, title, message, type, ride_id)
      VALUES (
        NEW.customer_id,
        'Rit gestart',
        'Uw rit vanuit ' || NEW.pickup_location || ' is gestart.',
        'ride_started',
        NEW.id
      );
    ELSIF NEW.status = 'completed' THEN
      INSERT INTO public.notifications (user_id, title, message, type, ride_id)
      VALUES (
        NEW.customer_id,
        'Rit voltooid',
        'Uw rit naar ' || NEW.dropoff_location || ' is voltooid. Bedrag: €' || COALESCE(NEW.price, 0)::TEXT,
        'ride_completed',
        NEW.id
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_business_booking
AFTER INSERT ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.notify_business_booking();

CREATE TRIGGER trigger_notify_ride_status_change
AFTER UPDATE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.notify_business_booking();