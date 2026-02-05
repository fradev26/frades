-- =====================================================
-- STAP 1: Pricing Config Uitbreidingen
-- Wachttijd, directionale luchthaven tarieven, ETA-korting
-- =====================================================

-- Wachttijd configuratie
ALTER TABLE pricing_config 
ADD COLUMN IF NOT EXISTS free_waiting_minutes integer DEFAULT 10,
ADD COLUMN IF NOT EXISTS waiting_price_per_minute numeric DEFAULT 0.75;

-- Directionale luchthaven tarieven
ALTER TABLE pricing_config 
ADD COLUMN IF NOT EXISTS airport_surcharge_to numeric DEFAULT 20,
ADD COLUMN IF NOT EXISTS airport_surcharge_from numeric DEFAULT 10;

-- ETA-korting configuratie
ALTER TABLE pricing_config 
ADD COLUMN IF NOT EXISTS eta_discount_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS eta_discount_max_percent numeric DEFAULT 50;

-- =====================================================
-- STAP 2: Zone Pricing Tiers - Minimum Fare
-- =====================================================

ALTER TABLE zone_pricing_tiers 
ADD COLUMN IF NOT EXISTS minimum_fare numeric DEFAULT NULL;

-- =====================================================
-- STAP 3: Rides - Wachttijd Tracking
-- =====================================================

ALTER TABLE rides 
ADD COLUMN IF NOT EXISTS actual_waiting_minutes integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS waiting_started_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS waiting_cost numeric DEFAULT 0;

-- =====================================================
-- Update bestaande actieve pricing config met defaults
-- =====================================================

UPDATE pricing_config 
SET 
  free_waiting_minutes = COALESCE(free_waiting_minutes, 10),
  waiting_price_per_minute = COALESCE(waiting_price_per_minute, 0.75),
  airport_surcharge_to = COALESCE(airport_surcharge_to, 20),
  airport_surcharge_from = COALESCE(airport_surcharge_from, 10),
  eta_discount_enabled = COALESCE(eta_discount_enabled, false),
  eta_discount_max_percent = COALESCE(eta_discount_max_percent, 50)
WHERE is_active = true;