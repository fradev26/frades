
ALTER TABLE public.drivers
  ADD COLUMN uber_rating NUMERIC(3,2),
  ADD COLUMN uber_total_ratings INTEGER DEFAULT 0;
