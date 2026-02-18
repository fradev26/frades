-- Allow public read access to team_section_visible setting
CREATE POLICY "Anyone can read team_section_visible setting"
  ON public.system_settings
  FOR SELECT
  USING (key = 'team_section_visible');