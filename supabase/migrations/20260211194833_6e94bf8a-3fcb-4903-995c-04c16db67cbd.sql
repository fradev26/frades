
-- Create ride_messages table for in-ride chat
CREATE TABLE public.ride_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'driver')),
  message TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'quick_message')),
  quick_message_key TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Create index for faster queries
CREATE INDEX idx_ride_messages_ride_id ON public.ride_messages(ride_id);
CREATE INDEX idx_ride_messages_created_at ON public.ride_messages(created_at);

-- Enable RLS
ALTER TABLE public.ride_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Customers can view messages for their own rides
CREATE POLICY "Customers can view own ride messages"
ON public.ride_messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.rides
    WHERE rides.id = ride_messages.ride_id
      AND rides.customer_id = auth.uid()
  )
);

-- RLS Policy: Customers can insert messages for their own rides (only during active rides)
CREATE POLICY "Customers can send messages during own ride"
ON public.ride_messages
FOR INSERT
WITH CHECK (
  sender_type = 'customer'
  AND sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.rides
    WHERE rides.id = ride_messages.ride_id
      AND rides.customer_id = auth.uid()
      AND rides.status IN ('accepted', 'in_progress')
  )
);

-- RLS Policy: Drivers can view messages for their rides
CREATE POLICY "Drivers can view ride messages"
ON public.ride_messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.rides
    JOIN public.drivers ON drivers.id = rides.driver_id
    WHERE rides.id = ride_messages.ride_id
      AND drivers.profile_id = auth.uid()
  )
);

-- RLS Policy: Drivers can insert messages for their rides (only during active rides)
CREATE POLICY "Drivers can send messages during ride"
ON public.ride_messages
FOR INSERT
WITH CHECK (
  sender_type = 'driver'
  AND sender_id = public.get_driver_id()
  AND EXISTS (
    SELECT 1 FROM public.rides
    WHERE rides.id = ride_messages.ride_id
      AND rides.driver_id = ride_messages.sender_id
      AND rides.status IN ('accepted', 'in_progress')
  )
);

-- RLS Policy: Admins can manage all messages
CREATE POLICY "Admins can manage all messages"
ON public.ride_messages
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Enable realtime for ride_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_messages;
