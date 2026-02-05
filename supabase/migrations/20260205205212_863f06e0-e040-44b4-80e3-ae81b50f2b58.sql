-- 4. Utilization view (corrected - use lateral join for subquery)
CREATE OR REPLACE VIEW driver_utilization_daily AS
SELECT 
  d.id as driver_id,
  p.full_name as driver_name,
  ride_date as date,
  -- Total shift hours from availability
  COALESCE(shift_data.shift_hours, 8) as shift_hours,
  active_ride_hours,
  total_revenue,
  ride_count
FROM (
  SELECT 
    r.driver_id,
    DATE(r.completed_at) as ride_date,
    COALESCE(SUM(r.estimated_duration_minutes) / 60.0, 0) as active_ride_hours,
    COALESCE(SUM(r.price), 0) as total_revenue,
    COUNT(r.id) as ride_count,
    EXTRACT(DOW FROM DATE(r.completed_at))::integer as day_of_week
  FROM rides r
  WHERE r.status = 'completed' AND r.completed_at IS NOT NULL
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
) shift_data ON true;