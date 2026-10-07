import { useUpdateBlocker, APP_VERSION } from "@/lib/updateBlockers";
import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePricingConfig } from "./usePricing";
import { useCurrentDriver } from "./useCurrentDriver";
import { getCurrentFix } from "@/lib/geoPosition";
import { flushStoredTrack } from "./useRideTrack";
import { toast } from "sonner";
import { showRideStartHint } from "@/hooks/useRideWakeLock";
import { liveRouteDistanceKm } from "@/lib/liveRouteDistance";

export interface StreetRideState {
  isActive: boolean;
  rideId: string | null;
  startedAt: Date | null;
  elapsedSeconds: number;
  basePrice: number;
  timeCost: number;
  surchargePercent: number;
  totalPrice: number;
}

const EMPTY: StreetRideState = {
  isActive: false, rideId: null, startedAt: null, elapsedSeconds: 0,
  basePrice: 0, timeCost: 0, surchargePercent: 0, totalPrice: 0,
};

const isNightTime = (date: Date): boolean => {
  const hour = date.getHours();
  return hour >= 22 || hour < 6;
};

const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

export interface StopStreetRideInput {
  pickupLocation?: string;
  dropoffLocation?: string;
  distanceKm: number;
  distanceSource: "gps" | "manual" | "route";
}

export const useStreetRide = () => {
  const queryClient = useQueryClient();
  const { data: pricingConfig } = usePricingConfig();
  const { data: currentDriver } = useCurrentDriver();

  const [state, setState] = useState<StreetRideState>(EMPTY);
  useUpdateBlocker("street-ride", state.isActive);

  const calculateSurcharges = useCallback((date: Date) => {
    if (!pricingConfig) return 0;
    let surchargePercent = 0;
    if (isNightTime(date)) surchargePercent += pricingConfig.night_surcharge_percent || 0;
    if (isWeekend(date)) surchargePercent += pricingConfig.weekend_surcharge_percent || 0;
    return surchargePercent;
  }, [pricingConfig]);

  // Herstel een lopende straatrit na herladen
  const { data: openStreetRide } = useQuery({
    queryKey: ["driver-open-street-ride", currentDriver?.id],
    enabled: !!currentDriver?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("rides")
        .select("id, started_at")
        .eq("driver_id", currentDriver!.id)
        .eq("status", "in_progress")
        .eq("booking_mode", "street")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  useEffect(() => {
    if (state.isActive || !openStreetRide?.started_at || !pricingConfig) return;
    const startedAt = new Date(openStreetRide.started_at);
    setState({
      ...EMPTY,
      isActive: true,
      rideId: openStreetRide.id,
      startedAt,
      basePrice: pricingConfig.base_price || 5,
      surchargePercent: calculateSurcharges(startedAt),
      totalPrice: pricingConfig.base_price || 5,
    });
  }, [openStreetRide, pricingConfig, state.isActive, calculateSurcharges]);

  // Update price calculation every second
  useEffect(() => {
    if (!state.isActive || !state.startedAt || !pricingConfig) return;

    const interval = setInterval(() => {
      const now = new Date();
      const elapsed = Math.floor((now.getTime() - state.startedAt!.getTime()) / 1000);
      const minutes = elapsed / 60;

      const basePrice = pricingConfig.base_price || 5;
      const pricePerMinute = pricingConfig.price_per_minute || 0.50;
      const timeCost = minutes * pricePerMinute;

      const surchargePercent = calculateSurcharges(state.startedAt!);
      const subtotal = basePrice + timeCost;
      const surchargeAmount = subtotal * (surchargePercent / 100);
      const totalPrice = subtotal + surchargeAmount;

      setState(prev => ({ ...prev, elapsedSeconds: elapsed, basePrice, timeCost, surchargePercent, totalPrice }));
    }, 1000);

    return () => clearInterval(interval);
  }, [state.isActive, state.startedAt, pricingConfig, calculateSurcharges]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
    queryClient.invalidateQueries({ queryKey: ["driver-earnings"] });
    queryClient.invalidateQueries({ queryKey: ["driver-active-track-ride"] });
    queryClient.invalidateQueries({ queryKey: ["driver-open-street-ride"] });
  };

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!pricingConfig || !currentDriver?.vehicle_id) throw new Error("Kan rit niet starten");
      const fix = await getCurrentFix(10_000);
      if (!fix) toast.warning("GPS niet beschikbaar", { description: "De rit is gestart zonder vertrekpositie." });
      const now = new Date();
      const { data, error } = await supabase
        .from("rides")
        .insert({
          vehicle_id: currentDriver.vehicle_id,
          driver_id: currentDriver.id,
          pickup_location: "Straatrit",
          dropoff_location: "Straatrit",
          pickup_time: now.toISOString(),
          started_at: now.toISOString(),
          time_source: "app",
          client_version: APP_VERSION,
          actual_start_lat: fix?.lat ?? null,
          actual_start_lng: fix?.lng ?? null,
          status: "in_progress",
          customer_name: "Straatrit",
          booking_mode: "street",
          payment_method: "cash",
        })
        .select("id, started_at")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (ride) => {
      const startedAt = new Date(ride.started_at!);
      setState({
        ...EMPTY,
        isActive: true,
        rideId: ride.id,
        startedAt,
        basePrice: pricingConfig?.base_price || 5,
        surchargePercent: calculateSurcharges(startedAt),
        totalPrice: pricingConfig?.base_price || 5,
      });
      invalidate();
      toast.success("Straatrit gestart");
      showRideStartHint(ride.id);
    },
    onError: (e) => {
      console.error("Error starting street ride:", e);
      toast.error("Kan rit niet starten");
    },
  });

  const saveRideMutation = useMutation({
    mutationFn: async (data: StopStreetRideInput) => {
      if (!state.rideId || !state.startedAt) throw new Error("Geen lopende straatrit");
      const fix = await getCurrentFix(10_000);
      if (!fix) toast.warning("GPS niet beschikbaar", { description: "Aankomstpositie niet opgeslagen." });
      const now = new Date();
      const durationMinutes = Math.ceil(state.elapsedSeconds / 60);

      const { error } = await supabase
        .from("rides")
        .update({
          pickup_location: data.pickupLocation || "Straatrit",
          dropoff_location: data.dropoffLocation || "Straatrit",
          completed_at: now.toISOString(),
          status: "completed",
          client_version: APP_VERSION,
          price: Math.round(state.totalPrice * 100) / 100,
          estimated_duration_minutes: durationMinutes,
          payment_method: "cash",
          payment_status: "paid",
          actual_end_lat: fix?.lat ?? null,
          actual_end_lng: fix?.lng ?? null,
          actual_distance_km: Math.round(data.distanceKm * 1000) / 1000,
          distance_source: data.distanceSource,
        })
        .eq("id", state.rideId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      setState(EMPTY);
      toast.success("Straatrit opgeslagen");
    },
    onError: (error) => {
      console.error("Error saving street ride:", error);
      toast.error("Fout bij opslaan rit");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!state.rideId) return;
      const { error } = await supabase
        .from("rides")
        .update({ status: "cancelled", notes: "Straatrit geannuleerd na start" })
        .eq("id", state.rideId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      setState(EMPTY);
      toast.info("Straatrit geannuleerd");
    },
    onError: () => toast.error("Fout bij annuleren straatrit"),
  });

  const startRide = useCallback(() => {
    if (!pricingConfig || !currentDriver) {
      toast.error("Kan rit niet starten");
      return;
    }
    startMutation.mutate();
  }, [pricingConfig, currentDriver, startMutation]);

  const stopRide = useCallback((input: StopStreetRideInput) => {
    saveRideMutation.mutate(input);
  }, [saveRideMutation]);

  const cancelRide = useCallback(() => {
    cancelMutation.mutate();
  }, [cancelMutation]);

  /** GPS-afstand van de lopende straatrit (na het doorsturen van gebufferde punten). */
  const getGpsDistance = useCallback(async () => {
    if (!state.rideId) return null;
    await flushStoredTrack(state.rideId);
    const { data, error } = await supabase.rpc("ride_gps_distance", { p_ride_id: state.rideId });
    if (error) return { km: 0, valid: false, reason: "GPS-gegevens niet beschikbaar", points: 0 };
    return data as unknown as { km: number; valid: boolean; reason: string; points: number };
  }, [state.rideId]);

  /** Live MapKit-route van werkelijk vertrekpunt naar huidige positie (fallback als GPS ongeldig is). */
  const getRouteDistance = useCallback(async () => {
    if (!state.rideId) return null;
    const { data } = await supabase.from("rides").select("actual_start_lat, actual_start_lng").eq("id", state.rideId).maybeSingle();
    if (data?.actual_start_lat == null || data.actual_start_lng == null) return null;
    const fix = await getCurrentFix(10_000);
    return liveRouteDistanceKm({ lat: Number(data.actual_start_lat), lng: Number(data.actual_start_lng) }, fix);
  }, [state.rideId]);

  return {
    getRouteDistance,
    ...state,
    startRide,
    stopRide,
    cancelRide,
    getGpsDistance,
    isSaving: saveRideMutation.isPending || startMutation.isPending || cancelMutation.isPending,
  };
};
