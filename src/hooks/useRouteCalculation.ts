import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMapKitToken } from "@/hooks/useMapKitToken";

interface Coordinates {
  lat: number;
  lng: number;
}

interface RouteResult {
  distance_km: number;
  duration_minutes: number;
  is_estimate: boolean;
}

interface UseRouteCalculationParams {
  pickup: Coordinates | null;
  dropoff: Coordinates | null;
  stops?: Coordinates[];
}

// Simple cache to avoid repeated API calls
const routeCache = new Map<string, RouteResult>();

function getCacheKey(pickup: Coordinates, dropoff: Coordinates, stops: Coordinates[]): string {
  const coords = [pickup, ...stops, dropoff];
  return coords.map(c => `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`).join('|');
}

// Load MapKit JS if not already loaded
function ensureMapKitLoaded(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).mapkit) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load MapKit JS"));
    document.head.appendChild(script);
  });
}

// Initialize MapKit if needed
function initMapKit(token: string) {
  const mapkit = (window as any).mapkit;
  if (!(window as any).__mapkitInitialized) {
    mapkit.init({
      authorizationCallback: (done: (t: string) => void) => done(token),
      language: "nl",
    });
    (window as any).__mapkitInitialized = true;
  }
}

// Calculate route using Apple MapKit JS Directions
async function calculateWithMapKit(
  pickup: Coordinates,
  dropoff: Coordinates,
  stops: Coordinates[],
  token: string
): Promise<RouteResult> {
  await ensureMapKitLoaded();
  initMapKit(token);

  const mapkit = (window as any).mapkit;

  // Build waypoints: pickup -> stops -> dropoff
  const origin = new mapkit.Coordinate(pickup.lat, pickup.lng);
  const destination = new mapkit.Coordinate(dropoff.lat, dropoff.lng);

  const directionsRequest: any = {
    origin,
    destination,
    transportType: mapkit.Directions.Transport.Automobile,
  };

  // Add waypoints if there are stops
  if (stops.length > 0) {
    directionsRequest.waypoints = stops.map(
      (s) => new mapkit.Coordinate(s.lat, s.lng)
    );
  }

  return new Promise((resolve, reject) => {
    const directions = new mapkit.Directions();
    directions.route(directionsRequest, (error: any, data: any) => {
      if (error) {
        console.error("MapKit Directions error:", error);
        reject(error);
        return;
      }

      const route = data?.routes?.[0];
      if (!route) {
        reject(new Error("No route found"));
        return;
      }

      // MapKit returns distance in meters and time in seconds
      const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
      const durationMinutes = Math.round(route.expectedTravelTime / 60);

      console.log("MapKit Directions result:", { distanceKm, durationMinutes });

      resolve({
        distance_km: distanceKm,
        duration_minutes: durationMinutes,
        is_estimate: false,
      });
    });
  });
}

export function useRouteCalculation({ pickup, dropoff, stops = [] }: UseRouteCalculationParams) {
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: mapkitToken } = useMapKitToken();

  // Memoize stops to prevent unnecessary recalculations
  const stopsKey = useMemo(() => 
    stops.map(s => `${s.lat?.toFixed(4)},${s.lng?.toFixed(4)}`).join('|'),
    [stops]
  );

  const calculateRoute = useCallback(async () => {
    if (!pickup || !dropoff) {
      setRoute(null);
      return;
    }

    // Check all stops have coordinates
    const validStops = stops.filter(s => s.lat && s.lng);
    if (validStops.length !== stops.length && stops.length > 0) {
      return;
    }

    // Check cache first
    const cacheKey = getCacheKey(pickup, dropoff, validStops);
    const cached = routeCache.get(cacheKey);
    if (cached) {
      console.log("Using cached route result");
      setRoute(cached);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Try MapKit JS Directions first (consistent with Apple Maps)
      if (mapkitToken) {
        const result = await calculateWithMapKit(pickup, dropoff, validStops, mapkitToken);
        routeCache.set(cacheKey, result);
        setRoute(result);
        console.log("Route calculated via MapKit:", result);
        return;
      }

      // Fallback to ORS edge function
      const { data, error: fnError } = await supabase.functions.invoke('calculate-route', {
        body: { pickup, dropoff, stops: validStops },
      });

      if (fnError) throw new Error(fnError.message);
      if (data?.error) throw new Error(data.error);

      const result: RouteResult = {
        distance_km: data.distance_km,
        duration_minutes: data.duration_minutes,
        is_estimate: data.is_estimate || false,
      };

      routeCache.set(cacheKey, result);
      setRoute(result);
      console.log("Route calculated via ORS:", result);

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error("Route calculation error:", err);
      
      // Fallback to ORS if MapKit failed
      try {
        const { data, error: fnError } = await supabase.functions.invoke('calculate-route', {
          body: { pickup, dropoff, stops: stops.filter(s => s.lat && s.lng) },
        });
        if (!fnError && !data?.error) {
          const result: RouteResult = {
            distance_km: data.distance_km,
            duration_minutes: data.duration_minutes,
            is_estimate: data.is_estimate || false,
          };
          routeCache.set(getCacheKey(pickup, dropoff, stops.filter(s => s.lat && s.lng)), result);
          setRoute(result);
          return;
        }
      } catch {}
      
      setError(err instanceof Error ? err.message : "Failed to calculate route");
    } finally {
      setIsLoading(false);
    }
  }, [pickup, dropoff, stops, mapkitToken]);

  // Auto-calculate when coordinates change
  useEffect(() => {
    if (pickup && dropoff) {
      const timeoutId = setTimeout(calculateRoute, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setRoute(null);
    }
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, stopsKey, calculateRoute]);

  return {
    route,
    isLoading,
    error,
    recalculate: calculateRoute,
  };
}

// Hook for calculating travel time between two points (for conflict detection)
export function useTravelTime() {
  const [isLoading, setIsLoading] = useState(false);

  const calculateTravelTime = useCallback(async (
    from: Coordinates,
    to: Coordinates,
    bufferMinutes = 15
  ): Promise<{
    distance_km: number;
    duration_minutes: number;
    total_minutes: number;
    is_estimate: boolean;
  } | null> => {
    if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) {
      return null;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('calculate-travel-time', {
        body: { from, to, buffer_minutes: bufferMinutes },
      });

      if (error || data?.error) {
        throw new Error(error?.message || data?.error);
      }

      return {
        distance_km: data.distance_km,
        duration_minutes: data.duration_minutes,
        total_minutes: data.total_minutes,
        is_estimate: data.is_estimate || false,
      };

    } catch (err) {
      console.error("Travel time calculation error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    calculateTravelTime,
    isLoading,
  };
}
