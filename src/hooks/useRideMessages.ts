import { useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface RideMessage {
  id: string;
  ride_id: string;
  sender_id: string;
  sender_type: "customer" | "driver";
  message: string;
  message_type: "text" | "quick_message";
  quick_message_key?: string;
  created_at: string;
  read_at?: string;
}

export const QUICK_MESSAGES = {
  customer: [
    { key: "coming_soon", label: "Ik kom eraan" },
    { key: "outside", label: "Ik sta buiten" },
    { key: "different_location", label: "Andere locatie" },
    { key: "thanks", label: "Bedankt!" },
  ],
  driver: [
    { key: "on_way", label: "Ik ben onderweg" },
    { key: "arriving", label: "Ik kom eraan" },
    { key: "arrived", label: "Ik ben aangekomen" },
    { key: "slight_delay", label: "Kleine vertraging" },
  ],
};

export function useRideMessages(rideId?: string, isActive: boolean = false, senderType: "customer" | "driver" = "customer") {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // For drivers, we need the driver ID (not auth.uid) for RLS
  const { data: driverId } = useQuery({
    queryKey: ["driver-id-for-chat", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_driver_id");
      if (error) throw error;
      return data as string;
    },
    enabled: senderType === "driver" && !!user?.id,
  });

  // Fetch messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["ride-messages", rideId],
    queryFn: async () => {
      if (!rideId) return [];
      const { data, error } = await supabase
        .from("ride_messages")
        .select("*")
        .eq("ride_id", rideId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data as RideMessage[];
    },
    enabled: !!rideId && isActive,
  });

  // Subscribe to realtime updates
  useEffect(() => {
    if (!rideId || !isActive) return;

    const channel = supabase
      .channel(`ride-messages-${rideId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ride_messages",
          filter: `ride_id=eq.${rideId}`,
        },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ["ride-messages", rideId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId, isActive, queryClient]);

  // Send message mutation
  const sendMessage = useMutation({
    mutationFn: async (text: string) => {
      if (!rideId || !user) throw new Error("Missing rideId or user");
      const senderId = senderType === "driver" ? driverId : user.id;
      if (!senderId) throw new Error("Missing sender ID");

      const { data, error } = await supabase
        .from("ride_messages")
        .insert({
          ride_id: rideId,
          sender_id: senderId,
          sender_type: senderType,
          message: text,
          message_type: "text",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ride-messages", rideId] });
    },
  });

  // Send quick message
  const sendQuickMessage = useCallback(
    async (key: string, label: string) => {
      if (!rideId || !user) throw new Error("Missing rideId or user");
      const senderId = senderType === "driver" ? driverId : user.id;
      if (!senderId) throw new Error("Missing sender ID");

      const { error } = await supabase
        .from("ride_messages")
        .insert({
          ride_id: rideId,
          sender_id: senderId,
          sender_type: senderType,
          message: label,
          message_type: "quick_message",
          quick_message_key: key,
        });

      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["ride-messages", rideId] });
    },
    [rideId, user, queryClient, senderType, driverId]
  );

  // The effective sender ID for message alignment
  const effectiveSenderId = senderType === "driver" ? driverId : user?.id;

  return {
    messages,
    isLoading,
    sendMessage,
    sendQuickMessage,
    effectiveSenderId,
  };
}
