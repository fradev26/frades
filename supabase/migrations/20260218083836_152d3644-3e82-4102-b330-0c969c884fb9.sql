-- Allow public read access to team_drivers setting (for About page)
CREATE POLICY "Anyone can read team_drivers setting"
  ON public.system_settings
  FOR SELECT
  USING (key = 'team_drivers');