-- Create trigger to automatically update can_pay_cash and completed_rides_count when a ride is completed
CREATE TRIGGER update_completed_rides_on_ride_complete
AFTER UPDATE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.update_completed_rides_count();