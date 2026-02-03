-- Add new columns to customer_preferences
ALTER TABLE customer_preferences
ADD COLUMN IF NOT EXISTS driver_communication TEXT,
ADD COLUMN IF NOT EXISTS music_genres TEXT[] DEFAULT '{}';

-- RLS policy for drivers to view assigned customer preferences
CREATE POLICY "Drivers can view assigned customer preferences"
  ON customer_preferences FOR SELECT
  TO authenticated
  USING (
    public.is_driver() AND
    EXISTS (
      SELECT 1 FROM rides r
      JOIN drivers d ON d.id = r.driver_id
      WHERE r.customer_id = customer_preferences.user_id
      AND d.profile_id = auth.uid()
    )
  );