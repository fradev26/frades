import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import { getMaxDriversForDate } from "@/lib/receiptUtils";

export interface DriverDailyReceipt {
  id: string;
  driver_id: string;
  date: string;
  amount: number;
  hours_worked: number | null;
  odometer_start?: number | null;
  odometer_end?: number | null;
  vehicle_id?: string | null;
  km_driven?: number | null;
  ride_count: number | null;
  screenshot_url: string | null;
  notes: string | null;
  created_at: string;
}

export function useDriverDailyReceipt(driverId: string | undefined, date: Date) {
  const dateString = format(date, "yyyy-MM-dd");

  return useQuery({
    queryKey: ["driver-daily-receipt", driverId, dateString],
    queryFn: async () => {
      if (!driverId) return null;

      const { data, error } = await supabase
        .from("driver_daily_receipts")
        .select("*")
        .eq("driver_id", driverId)
        .eq("date", dateString)
        .maybeSingle();

      if (error) throw error;
      return data as DriverDailyReceipt | null;
    },
    enabled: !!driverId,
  });
}

/** Count how many distinct drivers have submitted for a given date */
export function useReceiptDaySubmissionCount(date: Date) {
  const dateString = format(date, "yyyy-MM-dd");

  return useQuery({
    queryKey: ["receipt-day-count", dateString],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("driver_daily_receipts")
        .select("driver_id")
        .eq("date", dateString);

      if (error) throw error;
      const uniqueDrivers = new Set(data?.map((r) => r.driver_id));
      return uniqueDrivers.size;
    },
  });
}

/** Check if a new driver can still submit for the given date */
export function useCanSubmitReceipt(date: Date, driverId: string | undefined, hasExisting: boolean) {
  const { data: count = 0, isLoading } = useReceiptDaySubmissionCount(date);
  const max = getMaxDriversForDate(date);

  // If driver already has a receipt, they can always update
  if (hasExisting) return { canSubmit: true, isLoading, count, max };

  return { canSubmit: count < max, isLoading, count, max };
}

export function useDeleteDailyReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (receiptId: string) => {
      const { error } = await supabase
        .from("driver_daily_receipts")
        .delete()
        .eq("id", receiptId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-daily-receipt"] });
      queryClient.invalidateQueries({ queryKey: ["daily-receipts"] });
      queryClient.invalidateQueries({ queryKey: ["receipt-day-count"] });
      toast.success("Dagontvangst verwijderd");
    },
    onError: (error) => {
      console.error("Error deleting daily receipt:", error);
      toast.error("Fout bij verwijderen van dagontvangst");
    },
  });
}

export function useUpsertDailyReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      driverId,
      date,
      amount,
      hoursWorked,
      rideCount,
      screenshotFile,
      notes,
      existingId,
      odometerStart,
      odometerEnd,
      vehicleId,
    }: {
      driverId: string;
      date: Date;
      amount: number;
      hoursWorked?: number;
      rideCount?: number;
      screenshotFile?: File;
      notes?: string;
      existingId?: string;
      odometerStart?: number | null;
      odometerEnd?: number | null;
      vehicleId?: string | null;
    }) => {
      let screenshotUrl: string | null = null;

      if (screenshotFile) {
        const dateString = format(date, "yyyy-MM-dd");
        const fileExt = screenshotFile.name.split(".").pop();
        const fileName = `${driverId}/${dateString}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("daily-receipts")
          .upload(fileName, screenshotFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData, error: signedUrlError } = await supabase.storage
          .from("daily-receipts")
          .createSignedUrl(fileName, 60 * 60);

        if (signedUrlError) throw signedUrlError;
        screenshotUrl = urlData.signedUrl;
      }

      const dateString = format(date, "yyyy-MM-dd");
      const receiptData = {
        driver_id: driverId,
        date: dateString,
        amount,
        hours_worked: hoursWorked ?? null,
        ride_count: rideCount ?? 0,
        notes: notes || null,
        odometer_start: odometerStart ?? null,
        odometer_end: odometerEnd ?? null,
        vehicle_id: vehicleId || null,
        ...(screenshotUrl && { screenshot_url: screenshotUrl }),
      };

      if (existingId) {
        const { data, error } = await supabase
          .from("driver_daily_receipts")
          .update(receiptData)
          .eq("id", existingId)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("driver_daily_receipts")
          .insert(receiptData)
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-daily-receipt"] });
      queryClient.invalidateQueries({ queryKey: ["daily-receipts"] });
      queryClient.invalidateQueries({ queryKey: ["receipt-day-count"] });
      queryClient.invalidateQueries({ queryKey: ["monthly-cost-km"] });
      toast.success("Dagontvangsten opgeslagen");
    },
    onError: (error) => {
      console.error("Error saving daily receipt:", error);
      toast.error("Fout bij opslaan van dagontvangsten");
    },
  });
}
