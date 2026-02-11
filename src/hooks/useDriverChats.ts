import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DriverChat {
  ride_id: string;
  customer_name: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
  ride_status: string;
}

export function useDriverChats() {
  return useQuery({
    queryKey: ["driver-chats"],
    queryFn: async () => {
      // Get driver id
      const { data: driverId, error: driverError } = await supabase.rpc("get_driver_id");
      if (driverError || !driverId) return [];

      // Get all rides for this driver that have messages
      const { data: rides, error: ridesError } = await supabase
        .from("rides")
        .select("id, customer_name, customer_email, status")
        .eq("driver_id", driverId)
        .in("status", ["accepted", "in_progress", "completed"])
        .order("pickup_time", { ascending: false })
        .limit(50);

      if (ridesError || !rides?.length) return [];

      // Get messages for these rides
      const rideIds = rides.map((r) => r.id);
      const { data: messages, error: msgError } = await supabase
        .from("ride_messages")
        .select("ride_id, message, created_at, sender_type, read_at, sender_id")
        .in("ride_id", rideIds)
        .order("created_at", { ascending: false });

      if (msgError) return [];

      // Group by ride_id
      const chats: DriverChat[] = [];
      for (const ride of rides) {
        const rideMessages = (messages || []).filter((m) => m.ride_id === ride.id);
        if (rideMessages.length === 0) continue;

        const lastMsg = rideMessages[0];
        const unread = rideMessages.filter(
          (m) => m.sender_type === "customer" && !m.read_at
        ).length;

        chats.push({
          ride_id: ride.id,
          customer_name: ride.customer_name || ride.customer_email || "Klant",
          last_message: lastMsg.message,
          last_message_at: lastMsg.created_at,
          unread_count: unread,
          ride_status: ride.status,
        });
      }

      return chats;
    },
    refetchInterval: 15000,
  });
}
