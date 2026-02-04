import { supabase } from "@/integrations/supabase/client";

type EmailType =
  | "booking_confirmation"
  | "booking_updated"
  | "booking_cancelled"
  | "driver_assigned"
  | "ride_started"
  | "ride_completed"
  | "rating_request"
  | "payment_received"
  | "wallet_topup";

interface SendEmailParams {
  type: EmailType;
  ride_id?: string;
  user_id?: string;
  additional_data?: Record<string, unknown>;
}

export const sendCustomerEmail = async ({
  type,
  ride_id,
  user_id,
  additional_data,
}: SendEmailParams): Promise<boolean> => {
  try {
    const { error } = await supabase.functions.invoke("send-customer-email", {
      body: { type, ride_id, user_id, additional_data },
    });

    if (error) {
      console.error("Error sending customer email:", error);
      return false;
    }

    console.log(`Email sent successfully: ${type}`);
    return true;
  } catch (err) {
    console.error("Failed to send customer email:", err);
    return false;
  }
};
