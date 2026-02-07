import { useState, useEffect, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePricingConfig } from "./usePricing";
import { useCurrentDriver } from "./useCurrentDriver";
import { toast } from "sonner";

export interface StreetRideState {
  isActive: boolean;
  startedAt: Date | null;
  elapsedSeconds: number;
  basePrice: number;
  timeCost: number;
  surchargePercent: number;
  totalPrice: number;
}

const isNightTime = (date: Date): boolean => {
  const hour = date.getHours();
  return hour >= 22 || hour < 6;
};

const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

export const useStreetRide = () => {
  const queryClient = useQueryClient();
  const { data: pricingConfig } = usePricingConfig();
  const { data: currentDriver } = useCurrentDriver();

  const [state, setState] = useState<StreetRideState>({
    isActive: false,
    startedAt: null,
    elapsedSeconds: 0,
    basePrice: 0,
    timeCost: 0,
    surchargePercent: 0,
    totalPrice: 0,
  });

  // Calculate surcharges based on current time
  const calculateSurcharges = useCallback((date: Date) => {
    if (!pricingConfig) return 0;
    
    let surchargePercent = 0;
    
    if (isNightTime(date)) {
      surchargePercent += pricingConfig.night_surcharge_percent || 0;
    }
    
    if (isWeekend(date)) {
      surchargePercent += pricingConfig.weekend_surcharge_percent || 0;
    }
    
    return surchargePercent;
  }, [pricingConfig]);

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

      setState(prev => ({
        ...prev,
        elapsedSeconds: elapsed,
        basePrice,
        timeCost,
        surchargePercent,
        totalPrice,
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [state.isActive, state.startedAt, pricingConfig, calculateSurcharges]);

  const startRide = useCallback(() => {
    if (!pricingConfig || !currentDriver) {
      toast.error("Kan rit niet starten");
      return;
    }

    const now = new Date();
    const surchargePercent = calculateSurcharges(now);

    setState({
      isActive: true,
      startedAt: now,
      elapsedSeconds: 0,
      basePrice: pricingConfig.base_price || 5,
      timeCost: 0,
      surchargePercent,
      totalPrice: pricingConfig.base_price || 5,
    });

    toast.success("Straatrit gestart");
  }, [pricingConfig, currentDriver, calculateSurcharges]);

  const saveRideMutation = useMutation({
    mutationFn: async (data: {
      pickupLocation?: string;
      dropoffLocation?: string;
    }) => {
      if (!currentDriver?.vehicle_id || !state.startedAt) {
        throw new Error("Geen voertuig of rit gegevens");
      }

      const now = new Date();
      const durationMinutes = Math.ceil(state.elapsedSeconds / 60);

      const { data: ride, error } = await supabase
        .from("rides")
        .insert({
          vehicle_id: currentDriver.vehicle_id,
          driver_id: currentDriver.id,
          pickup_location: data.pickupLocation || "Straatrit",
          dropoff_location: data.dropoffLocation || "Straatrit",
          pickup_time: state.startedAt.toISOString(),
          started_at: state.startedAt.toISOString(),
          completed_at: now.toISOString(),
          status: "completed",
          price: Math.round(state.totalPrice * 100) / 100,
          estimated_duration_minutes: durationMinutes,
          customer_name: "Straatrit",
          booking_mode: "street",
          payment_method: "cash",
          payment_status: "paid",
        })
        .select()
        .single();

      if (error) throw error;
      return ride;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      queryClient.invalidateQueries({ queryKey: ["driver-earnings"] });
      
      setState({
        isActive: false,
        startedAt: null,
        elapsedSeconds: 0,
        basePrice: 0,
        timeCost: 0,
        surchargePercent: 0,
        totalPrice: 0,
      });

      toast.success("Straatrit opgeslagen");
    },
    onError: (error) => {
      console.error("Error saving street ride:", error);
      toast.error("Fout bij opslaan rit");
    },
  });

  const stopRide = useCallback((pickupLocation?: string, dropoffLocation?: string) => {
    saveRideMutation.mutate({ pickupLocation, dropoffLocation });
  }, [saveRideMutation]);

  const cancelRide = useCallback(() => {
    setState({
      isActive: false,
      startedAt: null,
      elapsedSeconds: 0,
      basePrice: 0,
      timeCost: 0,
      surchargePercent: 0,
      totalPrice: 0,
    });
    toast.info("Straatrit geannuleerd");
  }, []);

  return {
    ...state,
    startRide,
    stopRide,
    cancelRide,
    isSaving: saveRideMutation.isPending,
  };
};
