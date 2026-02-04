import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface RideUpdateRequest {
  token: string;
  updates?: {
    pickup_location?: string;
    dropoff_location?: string;
    pickup_time?: string;
    pickup_lat?: number;
    pickup_lng?: number;
    dropoff_lat?: number;
    dropoff_lng?: number;
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    
    // Handle GET request - fetch ride by token
    if (req.method === "GET") {
      const token = url.searchParams.get("token");
      
      if (!token) {
        return new Response(
          JSON.stringify({ error: "Token is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: ride, error: rideError } = await supabase
        .from("rides")
        .select(`
          id,
          pickup_location,
          dropoff_location,
          pickup_time,
          pickup_lat,
          pickup_lng,
          dropoff_lat,
          dropoff_lng,
          price,
          status,
          payment_status,
          booking_mode,
          hourly_duration,
          estimated_distance_km,
          estimated_duration_minutes,
          customer_email,
          customer_phone,
          driver_id,
          vehicle_id,
          access_token,
          created_at
        `)
        .eq("access_token", token)
        .single();

      if (rideError || !ride) {
        console.error("Ride not found:", rideError);
        return new Response(
          JSON.stringify({ error: "Ride not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Fetch driver info if assigned
      let driver = null;
      if (ride.driver_id) {
        const { data: driverData } = await supabase
          .from("drivers")
          .select(`
            id,
            profile:profiles!drivers_profile_id_fkey(full_name, phone)
          `)
          .eq("id", ride.driver_id)
          .single();
        
        if (driverData?.profile) {
          // deno-lint-ignore no-explicit-any
          const profileData = driverData.profile as any;
          const profile = Array.isArray(profileData) ? profileData[0] : profileData;
          if (profile) {
            driver = {
              full_name: profile.full_name,
              phone: profile.phone,
            };
          }
        }
      }

      // Fetch vehicle info if assigned
      let vehicle = null;
      if (ride.vehicle_id) {
        const { data: vehicleData } = await supabase
          .from("vehicles")
          .select("model, brand, license_plate, color")
          .eq("id", ride.vehicle_id)
          .single();
        
        if (vehicleData) {
          vehicle = vehicleData;
        }
      }

      // Calculate if ride can be modified/cancelled (> 24h before pickup)
      const pickupTime = new Date(ride.pickup_time);
      const now = new Date();
      const hoursUntilPickup = (pickupTime.getTime() - now.getTime()) / (1000 * 60 * 60);
      const canModify = hoursUntilPickup > 24 && ride.status === "pending";
      const canCancel = hoursUntilPickup > 24 && !["completed", "cancelled"].includes(ride.status);

      return new Response(
        JSON.stringify({
          ride: {
            ...ride,
            access_token: undefined, // Don't expose token in response
          },
          driver,
          vehicle,
          canModify,
          canCancel,
          hoursUntilPickup: Math.max(0, hoursUntilPickup),
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle PATCH request - update ride
    if (req.method === "PATCH") {
      const body: RideUpdateRequest = await req.json();
      
      if (!body.token) {
        return new Response(
          JSON.stringify({ error: "Token is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // First fetch the ride to verify token and check if editable
      const { data: existingRide, error: fetchError } = await supabase
        .from("rides")
        .select("id, pickup_time, status, customer_email")
        .eq("access_token", body.token)
        .single();

      if (fetchError || !existingRide) {
        return new Response(
          JSON.stringify({ error: "Ride not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check if ride can be modified (> 24h before pickup)
      const pickupTime = new Date(existingRide.pickup_time);
      const now = new Date();
      const hoursUntilPickup = (pickupTime.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      if (hoursUntilPickup <= 24) {
        return new Response(
          JSON.stringify({ error: "Ritten kunnen alleen worden gewijzigd tot 24 uur voor vertrek" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (existingRide.status !== "pending") {
        return new Response(
          JSON.stringify({ error: "Alleen ritten met status 'pending' kunnen worden gewijzigd" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update the ride
      const { data: updatedRide, error: updateError } = await supabase
        .from("rides")
        .update(body.updates || {})
        .eq("id", existingRide.id)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating ride:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update ride" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Send update confirmation email
      try {
        await supabase.functions.invoke("send-customer-email", {
          body: {
            type: "booking_updated",
            ride_id: existingRide.id,
          },
        });
      } catch (emailError) {
        console.error("Failed to send update email:", emailError);
      }

      return new Response(
        JSON.stringify({ success: true, ride: updatedRide }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle DELETE request - cancel ride
    if (req.method === "DELETE") {
      const body = await req.json();
      const token = body.token;
      
      if (!token) {
        return new Response(
          JSON.stringify({ error: "Token is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Fetch ride to verify token and check if cancellable
      const { data: existingRide, error: fetchError } = await supabase
        .from("rides")
        .select("id, pickup_time, status, customer_email, price, customer_id, wallet_amount_used, stripe_payment_intent_id, payment_method")
        .eq("access_token", token)
        .single();

      if (fetchError || !existingRide) {
        return new Response(
          JSON.stringify({ error: "Ride not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check if ride can be cancelled (> 24h before pickup)
      const pickupTime = new Date(existingRide.pickup_time);
      const now = new Date();
      const hoursUntilPickup = (pickupTime.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      if (hoursUntilPickup <= 24) {
        return new Response(
          JSON.stringify({ error: "Ritten kunnen alleen worden geannuleerd tot 24 uur voor vertrek. Neem contact op met ons voor uitzonderingen." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (["completed", "cancelled"].includes(existingRide.status)) {
        return new Response(
          JSON.stringify({ error: "Deze rit kan niet meer worden geannuleerd" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Process Stripe refund if paid via Stripe
      let stripeRefundId: string | null = null;
      if (existingRide.stripe_payment_intent_id && existingRide.payment_method === "stripe") {
        try {
          const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
          if (stripeKey) {
            const stripe = new Stripe(stripeKey, {
              apiVersion: "2023-10-16",
              httpClient: Stripe.createFetchHttpClient(),
            });

            // Calculate refund amount (total price minus wallet amount used)
            const stripeAmount = (existingRide.price || 0) - (existingRide.wallet_amount_used || 0);
            
            if (stripeAmount > 0) {
              const refund = await stripe.refunds.create({
                payment_intent: existingRide.stripe_payment_intent_id,
                amount: Math.round(stripeAmount * 100), // Convert to cents
                reason: "requested_by_customer",
              });
              stripeRefundId = refund.id;
              console.log(`Stripe refund created: ${refund.id} for €${stripeAmount}`);
            }
          } else {
            console.warn("STRIPE_SECRET_KEY not configured, skipping Stripe refund");
          }
        } catch (stripeError) {
          console.error("Error creating Stripe refund:", stripeError);
          // Continue with cancellation even if Stripe refund fails
          // Admin can manually process refund if needed
        }
      }

      // Cancel the ride
      const { error: cancelError } = await supabase
        .from("rides")
        .update({ 
          status: "cancelled",
          payment_status: stripeRefundId ? "refunded" : (existingRide.stripe_payment_intent_id ? "refund_pending" : "refunded"),
        })
        .eq("id", existingRide.id);

      if (cancelError) {
        console.error("Error cancelling ride:", cancelError);
        return new Response(
          JSON.stringify({ error: "Failed to cancel ride" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Refund wallet amount if used
      if (existingRide.wallet_amount_used && existingRide.wallet_amount_used > 0 && existingRide.customer_id) {
        await supabase
          .from("wallet_transactions")
          .insert({
            user_id: existingRide.customer_id,
            type: "refund",
            amount: existingRide.wallet_amount_used,
            description: `Terugbetaling geannuleerde rit`,
            ride_id: existingRide.id,
          });
      }

      // Send cancellation confirmation email
      try {
        await supabase.functions.invoke("send-customer-email", {
          body: {
            type: "booking_cancelled",
            ride_id: existingRide.id,
          },
        });
      } catch (emailError) {
        console.error("Failed to send cancellation email:", emailError);
      }

      // Send refund confirmation email if any refund was processed
      const stripeRefundAmount = (existingRide.price || 0) - (existingRide.wallet_amount_used || 0);
      const walletRefundAmount = existingRide.wallet_amount_used || 0;
      
      if (stripeRefundId || walletRefundAmount > 0) {
        try {
          await supabase.functions.invoke("send-customer-email", {
            body: {
              type: "refund_processed",
              ride_id: existingRide.id,
              additional_data: {
                stripe_refund_amount: stripeRefundId ? stripeRefundAmount : 0,
                wallet_refund_amount: walletRefundAmount,
              },
            },
          });
          console.log("Refund confirmation email sent");
        } catch (emailError) {
          console.error("Failed to send refund confirmation email:", emailError);
        }
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: "Rit succesvol geannuleerd",
          stripe_refund_id: stripeRefundId,
          wallet_refunded: existingRide.wallet_amount_used || 0,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in manage-ride:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
