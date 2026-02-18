import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";

export interface DriverDailyReceipt {
  id: string;
  driver_id: string;
  date: string;
  amount: number;
  hours_worked: number | null;
  ride_count: number | null;
  screenshot_url: string | null;
  notes: string | null;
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
    }: {
      driverId: string;
      date: Date;
      amount: number;
      hoursWorked?: number;
      rideCount?: number;
      screenshotFile?: File;
      notes?: string;
      existingId?: string;
    }) => {
      let screenshotUrl: string | null = null;

      // Upload screenshot if provided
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
          .createSignedUrl(fileName, 60 * 60); // 1 hour expiry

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
        ...(screenshotUrl && { screenshot_url: screenshotUrl }),
      };

      if (existingId) {
        // Update existing
        const { data, error } = await supabase
          .from("driver_daily_receipts")
          .update(receiptData)
          .eq("id", existingId)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new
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
      toast.success("Dagontvangsten opgeslagen");
    },
    onError: (error) => {
      console.error("Error saving daily receipt:", error);
      toast.error("Fout bij opslaan van dagontvangsten");
    },
  });
}
