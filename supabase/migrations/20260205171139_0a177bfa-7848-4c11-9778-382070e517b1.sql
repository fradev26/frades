-- Create hub_locations table for multi-hub system
CREATE TABLE public.hub_locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  lat NUMERIC NOT NULL,
  lng NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create zone_pricing_tiers table for zone-based pricing
CREATE TABLE public.zone_pricing_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  zone_number INTEGER NOT NULL,
  zone_name TEXT NOT NULL,
  min_distance_km NUMERIC NOT NULL DEFAULT 0,
  max_distance_km NUMERIC, -- NULL for zone 5 (unlimited)
  positioning_fee NUMERIC, -- NULL for zone 5 (quote only)
  requires_quote BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on hub_locations
ALTER TABLE public.hub_locations ENABLE ROW LEVEL SECURITY;

-- RLS policies for hub_locations
CREATE POLICY "Admins can manage hub locations"
ON public.hub_locations
FOR ALL
USING (is_admin());

CREATE POLICY "Anyone can view active hub locations"
ON public.hub_locations
FOR SELECT
USING (is_active = true);

-- Enable RLS on zone_pricing_tiers
ALTER TABLE public.zone_pricing_tiers ENABLE ROW LEVEL SECURITY;

-- RLS policies for zone_pricing_tiers
CREATE POLICY "Admins can manage zone pricing tiers"
ON public.zone_pricing_tiers
FOR ALL
USING (is_admin());

CREATE POLICY "Anyone can view active zone pricing tiers"
ON public.zone_pricing_tiers
FOR SELECT
USING (is_active = true);

-- Create triggers for updated_at
CREATE TRIGGER update_hub_locations_updated_at
BEFORE UPDATE ON public.hub_locations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_zone_pricing_tiers_updated_at
BEFORE UPDATE ON public.zone_pricing_tiers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default hub locations (Gent and Kortrijk)
INSERT INTO public.hub_locations (name, lat, lng, is_active) VALUES
  ('Gent', 51.0543, 3.7174, true),
  ('Kortrijk', 50.8279, 3.2652, true);

-- Insert default zone pricing tiers
INSERT INTO public.zone_pricing_tiers (zone_number, zone_name, min_distance_km, max_distance_km, positioning_fee, requires_quote, is_active) VALUES
  (1, 'Kerngebied', 0, 20, 0, false, true),
  (2, 'Uitgebreide Servicezone', 20, 40, 15, false, true),
  (3, 'Prioritaire Uitbreidingszone', 40, 65, 30, false, true),
  (4, 'Premium Zone', 65, 90, 50, false, true),
  (5, 'Buiten Kerngebied', 90, NULL, NULL, true, true);