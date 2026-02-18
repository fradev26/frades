-- Fix 1: Make daily-receipts bucket private to protect sensitive financial data
UPDATE storage.buckets SET public = false WHERE id = 'daily-receipts';

-- Add a SELECT policy so drivers can view their own receipts and admins can view all
CREATE POLICY "Drivers can view own receipt files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'daily-receipts' 
  AND (
    (storage.foldername(name))[1] = (SELECT id::text FROM public.drivers WHERE profile_id = auth.uid())
    OR public.is_admin()
  )
);