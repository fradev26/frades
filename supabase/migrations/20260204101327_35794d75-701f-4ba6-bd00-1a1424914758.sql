-- Create storage bucket for vehicle images
INSERT INTO storage.buckets (id, name, public)
VALUES ('vehicle-images', 'vehicle-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload vehicle images (admins only via app logic)
CREATE POLICY "Admins can upload vehicle images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'vehicle-images' AND auth.role() = 'authenticated');

-- Allow public read access to vehicle images
CREATE POLICY "Public can view vehicle images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'vehicle-images');

-- Allow admins to update vehicle images
CREATE POLICY "Admins can update vehicle images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'vehicle-images' AND auth.role() = 'authenticated');

-- Allow admins to delete vehicle images
CREATE POLICY "Admins can delete vehicle images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'vehicle-images' AND auth.role() = 'authenticated');