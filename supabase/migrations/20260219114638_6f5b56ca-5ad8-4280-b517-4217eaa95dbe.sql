-- Create storage bucket for invoices
INSERT INTO storage.buckets (id, name, public) 
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: Admins can manage all invoice files
CREATE POLICY "Admins can manage invoice files"
ON storage.objects FOR ALL
USING (bucket_id = 'invoices' AND (SELECT is_admin()));

-- RLS: Users can view their own invoice files (folder = user_id)
CREATE POLICY "Users can view own invoice files"
ON storage.objects FOR SELECT
USING (bucket_id = 'invoices' AND auth.uid()::text = (storage.foldername(name))[1]);