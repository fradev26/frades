ALTER TABLE public.apex_revenue DROP CONSTRAINT IF EXISTS apex_revenue_brand_check;
ALTER TABLE public.apex_revenue ADD CONSTRAINT apex_revenue_brand_check CHECK (brand IN ('Detailing', 'Collection Care', 'Privé vervoer', 'Tracker'));
