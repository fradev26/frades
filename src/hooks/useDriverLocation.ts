import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DriverLocation {
  lat: number;
  lng: number;
  timestamp: string;
}

interface UseDriverLocationOptions {
  driverId?: string;
  updateInterval?: number; // milliseconds
  enabled?: boolean;
}

/**
 * Hook to track and update driver's real-time GPS location
 */
export const useDriverLocation = ({
  driverId,
  updateInterval = 30000, // 30 seconds default
  enabled = true,
}: UseDriverLocationOptions = {}) => {
  const queryClient = useQueryClient();
  const [currentLocation, setCurrentLocation] = useState<DriverLocation | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Fetch current stored location
  const { data: storedLocation, isLoading } = useQuery({
    queryKey: ["driver-location", driverId],
    queryFn: async () => {
      if (!driverId) return null;
      
      const { data, error } = await supabase
        .from("drivers")
        .select("current_lat, current_lng, last_location_update")
        .eq("id", driverId)
        .single();
      
      if (error) throw error;
      
      if (data?.current_lat && data?.current_lng) {
        return {
          lat: Number(data.current_lat),
          lng: Number(data.current_lng),
          timestamp: data.last_location_update || new Date().toISOString(),
        } as DriverLocation;
      }
      return null;
    },
    enabled: enabled && !!driverId,
    staleTime: 10000,
  });

  // Mutation to update location in database
  const updateLocationMutation = useMutation({
    mutationFn: async (location: { lat: number; lng: number }) => {
      if (!driverId) throw new Error("No driver ID");
      
      const { error } = await supabase
        .from("drivers")
        .update({
          current_lat: location.lat,
          current_lng: location.lng,
          last_location_update: new Date().toISOString(),
        })
        .eq("id", driverId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-location", driverId] });
    },
  });

  // Start GPS tracking
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocatie wordt niet ondersteund door je browser");
      return;
    }

    setIsTracking(true);
    setLocationError(null);

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation: DriverLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: new Date().toISOString(),
        };
        setCurrentLocation(newLocation);
        
        // Update database
        updateLocationMutation.mutate({ lat: newLocation.lat, lng: newLocation.lng });
      },
      (error) => {
        console.error("Geolocation error:", error);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Locatietoegang geweigerd. Schakel GPS in.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Locatie niet beschikbaar");
            break;
          case error.TIMEOUT:
            setLocationError("Locatie verzoek timeout");
            break;
          default:
            setLocationError("Onbekende locatiefout");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: updateInterval,
      }
    );

    setWatchId(id);
  }, [updateInterval, updateLocationMutation]);

  // Stop GPS tracking
  const stopTracking = useCallback(() => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
  }, [watchId]);

  // Get current location once (without continuous tracking)
  const getCurrentLocation = useCallback(() => {
    return new Promise<DriverLocation>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocatie niet ondersteund"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: DriverLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            timestamp: new Date().toISOString(),
          };
          setCurrentLocation(location);
          updateLocationMutation.mutate({ lat: location.lat, lng: location.lng });
          resolve(location);
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
        }
      );
    });
  }, [updateLocationMutation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [watchId]);

  return {
    currentLocation: currentLocation || storedLocation,
    storedLocation,
    isTracking,
    isLoading,
    locationError,
    startTracking,
    stopTracking,
    getCurrentLocation,
    isUpdating: updateLocationMutation.isPending,
  };
};

/**
 * Hook to get all online drivers with their locations (for admin/dispatch)
 */
export const useOnlineDriversLocations = () => {
  return useQuery({
    queryKey: ["online-drivers-locations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("drivers")
        .select(`
          id,
          current_lat,
          current_lng,
          last_location_update,
          status,
          profile:profiles!drivers_profile_id_fkey(full_name)
        `)
        .eq("status", "online")
        .not("current_lat", "is", null);
      
      if (error) throw error;
      
      return data.map(d => ({
        driverId: d.id,
        driverName: d.profile?.full_name || "Onbekend",
        lat: Number(d.current_lat),
        lng: Number(d.current_lng),
        lastUpdate: d.last_location_update,
        status: d.status,
      }));
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
};
