-- Fix: Set the view to use SECURITY INVOKER (default safe behavior)
ALTER VIEW public.pricing_config_public SET (security_invoker = true);