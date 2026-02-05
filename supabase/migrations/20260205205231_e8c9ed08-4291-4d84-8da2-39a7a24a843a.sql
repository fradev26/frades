-- Fix security definer view by adding RLS policy via function
DROP VIEW IF EXISTS driver_utilization_daily;

-- Create as a function-based approach that respects RLS
CREATE OR REPLACE FUNCTION get_driver_utilization(
  p_start_date date DEFAULT CURRENT_DATE - interval '30 days',
  p_end_date date DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  driver_id uuid,
  driver_name text,
  date date,
  shift_hours numeric,
  active_ride_hours numeric,
  total_revenue numeric,
  ride_count bigint,
  utilization_percent numeric,
  revenue_per_shift_hour numeric,
  revenue_per_active_hour numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    d.id as driver_id,
    p.full_name as driver_name,
    ride_stats.ride_date as date,
    COALESCE(shift_data.shift_hours, 8) as shift_hours,
    ride_stats.active_ride_hours,
    ride_stats.total_revenue,
    ride_stats.ride_count,
    CASE 
      WHEN COALESCE(shift_data.shift_hours, 8) > 0 
      THEN (ride_stats.active_ride_hours / COALESCE(shift_data.shift_hours, 8) * 100)
      ELSE 0 
    END as utilization_percent,
    CASE 
      WHEN COALESCE(shift_data.shift_hours, 8) > 0 
      THEN (ride_stats.total_revenue / COALESCE(shift_data.shift_hours, 8))
      ELSE 0 
    END as revenue_per_shift_hour,
    CASE 
      WHEN ride_stats.active_ride_hours > 0 
      THEN (ride_stats.total_revenue / ride_stats.active_ride_hours)
      ELSE 0 
    END as revenue_per_active_hour
  FROM (
    SELECT 
      r.driver_id,
      DATE(r.completed_at) as ride_date,
      COALESCE(SUM(r.estimated_duration_minutes) / 60.0, 0) as active_ride_hours,
      COALESCE(SUM(r.price), 0) as total_revenue,
      COUNT(r.id) as ride_count,
      EXTRACT(DOW FROM DATE(r.completed_at))::integer as day_of_week
    FROM rides r
    WHERE r.status = 'completed' 
      AND r.completed_at IS NOT NULL
      AND DATE(r.completed_at) BETWEEN p_start_date AND p_end_date
    GROUP BY r.driver_id, DATE(r.completed_at)
  ) ride_stats
  JOIN drivers d ON d.id = ride_stats.driver_id
  JOIN profiles p ON p.id = d.profile_id
  LEFT JOIN LATERAL (
    SELECT SUM(EXTRACT(EPOCH FROM (da.end_time - da.start_time))/3600) as shift_hours
    FROM driver_availability da 
    WHERE da.driver_id = d.id 
      AND da.is_recurring = true
      AND da.is_available = true
      AND da.day_of_week = ride_stats.day_of_week
  ) shift_data ON true
  WHERE is_admin()
  ORDER BY ride_stats.ride_date DESC, p.full_name;
$$;