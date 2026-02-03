-- ============================================
-- ENUM TYPES
-- ============================================

-- User roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'driver', 'customer');

-- Vehicle status enum
CREATE TYPE public.vehicle_status AS ENUM ('available', 'in_use', 'maintenance', 'offline');

-- Driver status enum
CREATE TYPE public.driver_status AS ENUM ('online', 'offline', 'on_ride', 'break');

-- Ride status enum
CREATE TYPE public.ride_status AS ENUM ('pending', 'accepted', 'in_progress', 'completed', 'cancelled');

-- ============================================
-- PROFILES TABLE
-- ============================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  phone TEXT,
  full_name TEXT,
  company_name TEXT,
  company_vat TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- USER ROLES TABLE (separate for security)
-- ============================================

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- VEHICLES TABLE
-- ============================================

CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_plate TEXT NOT NULL UNIQUE,
  model TEXT NOT NULL,
  brand TEXT,
  color TEXT,
  seats INTEGER NOT NULL DEFAULT 4,
  status vehicle_status NOT NULL DEFAULT 'available',
  home_base TEXT,
  current_location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- DRIVERS TABLE
-- ============================================

CREATE TABLE public.drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  status driver_status NOT NULL DEFAULT 'offline',
  license_number TEXT,
  rating NUMERIC(2,1) DEFAULT 5.0,
  total_rides INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PRICING CONFIG TABLE
-- ============================================

CREATE TABLE public.pricing_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'default',
  base_price NUMERIC(10,2) NOT NULL DEFAULT 5.00,
  price_per_km NUMERIC(10,2) NOT NULL DEFAULT 2.50,
  price_per_minute NUMERIC(10,2) NOT NULL DEFAULT 0.50,
  night_surcharge_percent INTEGER DEFAULT 25,
  weekend_surcharge_percent INTEGER DEFAULT 15,
  airport_surcharge NUMERIC(10,2) DEFAULT 10.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pricing_config ENABLE ROW LEVEL SECURITY;

-- ============================================
-- CUSTOMER PREFERENCES TABLE
-- ============================================

CREATE TABLE public.customer_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  favorite_locations JSONB DEFAULT '[]'::jsonb,
  music_preference TEXT,
  silent_ride BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.customer_preferences ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RIDES TABLE
-- ============================================

CREATE TABLE public.rides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT,
  customer_phone TEXT,
  driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  pickup_location TEXT NOT NULL,
  pickup_lat NUMERIC(10,7),
  pickup_lng NUMERIC(10,7),
  dropoff_location TEXT NOT NULL,
  dropoff_lat NUMERIC(10,7),
  dropoff_lng NUMERIC(10,7),
  pickup_time TIMESTAMPTZ NOT NULL,
  estimated_duration_minutes INTEGER,
  estimated_distance_km NUMERIC(10,2),
  travel_time_from_previous INTEGER DEFAULT 0,
  status ride_status NOT NULL DEFAULT 'pending',
  price NUMERIC(10,2),
  silent_ride BOOLEAN DEFAULT false,
  notes TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;

-- ============================================
-- CALENDAR ENTRIES TABLE
-- ============================================

CREATE TABLE public.calendar_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE NOT NULL,
  ride_id UUID REFERENCES public.rides(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  buffer_minutes INTEGER DEFAULT 15,
  entry_type TEXT NOT NULL DEFAULT 'ride',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.calendar_entries ENABLE ROW LEVEL SECURITY;

-- ============================================
-- SECURITY DEFINER FUNCTIONS
-- ============================================

-- Check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;

-- Check if current user is driver
CREATE OR REPLACE FUNCTION public.is_driver()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'driver')
$$;

-- Check if current user is customer
CREATE OR REPLACE FUNCTION public.is_customer()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'customer')
$$;

-- Get driver_id for current user
CREATE OR REPLACE FUNCTION public.get_driver_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.drivers WHERE profile_id = auth.uid()
$$;

-- ============================================
-- RLS POLICIES - PROFILES
-- ============================================

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - USER ROLES
-- ============================================

CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - VEHICLES
-- ============================================

CREATE POLICY "Authenticated users can view vehicles"
  ON public.vehicles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage vehicles"
  ON public.vehicles FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - DRIVERS
-- ============================================

CREATE POLICY "Drivers can view own driver record"
  ON public.drivers FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Drivers can update own status"
  ON public.drivers FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Admins can view all drivers"
  ON public.drivers FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can manage drivers"
  ON public.drivers FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - PRICING CONFIG
-- ============================================

CREATE POLICY "Anyone can view active pricing"
  ON public.pricing_config FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage pricing"
  ON public.pricing_config FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - CUSTOMER PREFERENCES
-- ============================================

CREATE POLICY "Customers can view own preferences"
  ON public.customer_preferences FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Customers can manage own preferences"
  ON public.customer_preferences FOR ALL
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all preferences"
  ON public.customer_preferences FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - RIDES
-- ============================================

CREATE POLICY "Customers can view own rides"
  ON public.rides FOR SELECT
  TO authenticated
  USING (customer_id = auth.uid());

CREATE POLICY "Customers can create rides"
  ON public.rides FOR INSERT
  TO authenticated
  WITH CHECK (customer_id = auth.uid() OR customer_id IS NULL);

CREATE POLICY "Drivers can view assigned rides"
  ON public.rides FOR SELECT
  TO authenticated
  USING (driver_id = public.get_driver_id());

CREATE POLICY "Drivers can update assigned rides"
  ON public.rides FOR UPDATE
  TO authenticated
  USING (driver_id = public.get_driver_id());

CREATE POLICY "Admins can manage all rides"
  ON public.rides FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- RLS POLICIES - CALENDAR ENTRIES
-- ============================================

CREATE POLICY "Authenticated users can view calendar"
  ON public.calendar_entries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage calendar"
  ON public.calendar_entries FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  
  -- Auto-assign customer role to new users
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update timestamps trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at
  BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pricing_config_updated_at
  BEFORE UPDATE ON public.pricing_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_customer_preferences_updated_at
  BEFORE UPDATE ON public.customer_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rides_updated_at
  BEFORE UPDATE ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- INSERT DEFAULT PRICING CONFIG
-- ============================================

INSERT INTO public.pricing_config (name, base_price, price_per_km, price_per_minute, night_surcharge_percent, weekend_surcharge_percent, airport_surcharge, is_active)
VALUES ('Standaard Tarief', 5.00, 2.50, 0.50, 25, 15, 10.00, true);