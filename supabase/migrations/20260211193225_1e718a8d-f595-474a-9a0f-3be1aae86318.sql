-- Enable realtime for drivers table so customers can track driver location live
ALTER PUBLICATION supabase_realtime ADD TABLE public.drivers;