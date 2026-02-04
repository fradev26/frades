import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";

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

export function useRouteCalculation({ pickup, dropoff, stops = [] }: UseRouteCalculationParams) {
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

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
      // Not all stops have coords yet, wait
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

    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('calculate-route', {
        body: {
          pickup,
          dropoff,
          stops: validStops,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const result: RouteResult = {
        distance_km: data.distance_km,
        duration_minutes: data.duration_minutes,
        is_estimate: data.is_estimate || false,
      };

      // Cache the result
      routeCache.set(cacheKey, result);
      setRoute(result);
      console.log("Route calculated:", result);

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return; // Request was cancelled
      }
      console.error("Route calculation error:", err);
      setError(err instanceof Error ? err.message : "Failed to calculate route");
    } finally {
      setIsLoading(false);
    }
  }, [pickup, dropoff, stops]);

  // Auto-calculate when coordinates change - reduced debounce to 300ms
  useEffect(() => {
    if (pickup && dropoff) {
      const timeoutId = setTimeout(calculateRoute, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setRoute(null);
    }
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, stopsKey, calculateRoute]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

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
