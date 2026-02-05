-- Enable realtime for rides table for live taximeter updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.rides;