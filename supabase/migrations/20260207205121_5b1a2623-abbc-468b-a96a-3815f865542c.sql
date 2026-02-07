-- Create driver_daily_receipts table
CREATE TABLE public.driver_daily_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  date date NOT NULL,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  screenshot_url text,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(driver_id, date)
);

-- Enable RLS
ALTER TABLE public.driver_daily_receipts ENABLE ROW LEVEL SECURITY;

-- Drivers can manage own receipts
CREATE POLICY "Drivers can manage own receipts"
ON public.driver_daily_receipts FOR ALL TO authenticated
USING (driver_id = get_driver_id())
WITH CHECK (driver_id = get_driver_id());

-- Admins can manage all receipts
CREATE POLICY "Admins can manage all receipts"
ON public.driver_daily_receipts FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Trigger for updated_at
CREATE TRIGGER update_driver_daily_receipts_updated_at
BEFORE UPDATE ON public.driver_daily_receipts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for daily receipts
INSERT INTO storage.buckets (id, name, public)
VALUES ('daily-receipts', 'daily-receipts', true);

-- Storage policies: Drivers can upload own receipts
CREATE POLICY "Drivers can upload own receipts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'daily-receipts' AND
  EXISTS (SELECT 1 FROM public.drivers WHERE profile_id = auth.uid())
);

-- Storage policies: Drivers can view own receipts
CREATE POLICY "Drivers can view own receipts"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'daily-receipts' AND
  EXISTS (SELECT 1 FROM public.drivers WHERE profile_id = auth.uid())
);

-- Storage policies: Drivers can update own receipts
CREATE POLICY "Drivers can update own receipts"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'daily-receipts' AND
  EXISTS (SELECT 1 FROM public.drivers WHERE profile_id = auth.uid())
);

-- Storage policies: Drivers can delete own receipts
CREATE POLICY "Drivers can delete own receipts"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'daily-receipts' AND
  EXISTS (SELECT 1 FROM public.drivers WHERE profile_id = auth.uid())
);

-- Storage policies: Admins can view all receipts
CREATE POLICY "Admins can view all daily receipts"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'daily-receipts' AND is_admin()
);

-- Anyone can view public receipts (for image display)
CREATE POLICY "Public can view daily receipts"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'daily-receipts');