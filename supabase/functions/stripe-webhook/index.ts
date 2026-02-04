import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
};

// Generate a random password for auto-created accounts
const generateRandomPassword = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// Check if user exists and create if not, returns user_id
const ensureUserExists = async (
  // deno-lint-ignore no-explicit-any
  supabase: any,
  email: string,
  phone: string | null
): Promise<{ userId: string; isNewUser: boolean }> => {
  // Check if user exists
  const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
  
  if (listError) {
    console.error("Error listing users:", listError);
    throw listError;
  }

  // deno-lint-ignore no-explicit-any
  const existingUser = existingUsers?.users?.find(
    (u: any) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    console.log("User already exists:", existingUser.id);
    return { userId: existingUser.id, isNewUser: false };
  }

  // Create new user with random password
  const randomPassword = generateRandomPassword();
  
  const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
    email,
    password: randomPassword,
    email_confirm: true, // Auto-confirm email
    user_metadata: {
      phone: phone,
    },
  });

  if (createError) {
    console.error("Error creating user:", createError);
    throw createError;
  }

  console.log("New user created:", newUser.user.id);

  // Send password reset email so user can set their own password
  const { error: resetError } = await supabase.auth.admin.generateLink({
    type: "recovery",
    email,
  });

  if (resetError) {
    console.error("Error generating password reset link:", resetError);
    // Don't throw - user was created, they can request reset later
  }

  return { userId: newUser.user.id, isNewUser: true };
};

// Find an available driver for the given vehicle and time
const findAvailableDriver = async (
  // deno-lint-ignore no-explicit-any
  supabaseClient: any,
  vehicleId: string,
  pickupTime: string
): Promise<string | null> => {
  const pickupDate = new Date(pickupTime);
  const dayOfWeek = pickupDate.getDay();
  const timeStr = pickupDate.toTimeString().substring(0, 5);
  const dateStr = pickupDate.toISOString().split("T")[0];

  const { data: drivers, error: driversError } = await supabaseClient
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (driversError || !drivers || drivers.length === 0) {
    console.log("No drivers found for vehicle:", vehicleId);
    return null;
  }

  const driverIds = drivers.map((d: { id: string }) => d.id);

  const { data: recurring } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  const { data: exceptions } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  const isTimeInSlot = (time: string, start: string, end: string): boolean => {
    const timeMinutes = parseInt(time.split(":")[0]) * 60 + parseInt(time.split(":")[1]);
    const startMinutes = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
    let endMinutes = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
    if (end.startsWith("24:")) endMinutes = 24 * 60;
    return timeMinutes >= startMinutes && timeMinutes < endMinutes;
  };

  const availableDriverIds = new Set<string>();

  (recurring || []).forEach((slot: { driver_id: string; start_time: string; end_time: string }) => {
    if (isTimeInSlot(timeStr, slot.start_time, slot.end_time)) {
      availableDriverIds.add(slot.driver_id);
    }
  });

  (exceptions || []).forEach((exc: { driver_id: string; start_time: string; end_time: string; is_available: boolean }) => {
    if (isTimeInSlot(timeStr, exc.start_time, exc.end_time)) {
      if (exc.is_available) {
        availableDriverIds.add(exc.driver_id);
      } else {
        availableDriverIds.delete(exc.driver_id);
      }
    }
  });

  const availableDriver = driverIds.find((id: string) => availableDriverIds.has(id));
  console.log("Available driver found:", availableDriver || "none");
  return availableDriver || null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    
    if (!stripeKey) {
      throw new Error("Stripe secret key not configured");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Get the raw body for signature verification
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    let event: Stripe.Event;

    // Verify webhook signature if secret is configured
    if (webhookSecret && signature) {
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error";
        console.error("Webhook signature verification failed:", message);
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      // In development, parse without verification
      event = JSON.parse(body);
      console.warn("Webhook signature not verified - consider adding STRIPE_WEBHOOK_SECRET");
    }

    // Initialize Supabase admin client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`Processing webhook event: ${event.type}`);

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        
        // Handle wallet top-up
        if (session.metadata?.type === "wallet_topup") {
          const userId = session.metadata.user_id;
          const amount = parseFloat(session.metadata.amount);

          if (userId && amount) {
            // Insert wallet transaction (trigger will update balance)
            const { error } = await supabase
              .from("wallet_transactions")
              .insert({
                user_id: userId,
                type: "topup",
                amount: amount,
                description: `Wallet top-up via Stripe`,
                stripe_payment_intent_id: session.payment_intent as string,
              });

            if (error) {
              console.error("Error inserting wallet transaction:", error);
              throw error;
            }

            console.log(`Wallet topped up: €${amount} for user ${userId}`);

            // Send wallet topup email
            try {
              await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
                },
                body: JSON.stringify({
                  type: "wallet_topup",
                  user_id: userId,
                  additional_data: { amount },
                }),
              });
            } catch (emailErr) {
              console.error("Failed to send wallet topup email:", emailErr);
            }
          }
        }

        // Handle ride payment
        if (session.metadata?.type === "ride_payment") {
          const metadata = session.metadata;
          console.log("Creating ride from checkout session:", metadata);

          // Parse stops if present
          let stops = null;
          if (metadata.stops) {
            try {
              stops = JSON.parse(metadata.stops);
            } catch (e) {
              console.warn("Could not parse stops:", e);
            }
          }

          // Ensure user exists (create if guest)
          let customerId = metadata.user_id || null;
          let isNewUser = false;

          if (!customerId && metadata.customer_email) {
            try {
              const result = await ensureUserExists(
                supabase, 
                metadata.customer_email, 
                metadata.customer_phone || null
              );
              customerId = result.userId;
              isNewUser = result.isNewUser;
            } catch (userError) {
              console.error("Error ensuring user exists:", userError);
              // Continue without user - ride can still be created
            }
          }

          // Auto-assign driver if vehicle is selected
          let assignedDriverId: string | null = null;
          if (metadata.vehicle_id) {
            assignedDriverId = await findAvailableDriver(supabase, metadata.vehicle_id, metadata.pickup_time);
          }

          // Status is "accepted" if a driver is assigned, otherwise "pending"
          const rideStatus = assignedDriverId ? "accepted" : "pending";

          // Create the ride in the database
          const rideData = {
            customer_id: customerId,
            customer_email: metadata.customer_email,
            customer_phone: metadata.customer_phone || null,
            pickup_location: metadata.pickup_address,
            dropoff_location: metadata.destination_address,
            pickup_time: metadata.pickup_time,
            pickup_lat: metadata.pickup_lat ? parseFloat(metadata.pickup_lat) : null,
            pickup_lng: metadata.pickup_lng ? parseFloat(metadata.pickup_lng) : null,
            dropoff_lat: metadata.dropoff_lat ? parseFloat(metadata.dropoff_lat) : null,
            dropoff_lng: metadata.dropoff_lng ? parseFloat(metadata.dropoff_lng) : null,
            booking_mode: metadata.booking_mode || "route",
            hourly_duration: metadata.hourly_duration ? parseInt(metadata.hourly_duration) : null,
            vehicle_id: metadata.vehicle_id || null,
            driver_id: assignedDriverId,
            price: parseFloat(metadata.price),
            estimated_distance_km: metadata.distance_km ? parseFloat(metadata.distance_km) : null,
            estimated_duration_minutes: metadata.duration_min ? parseInt(metadata.duration_min) : null,
            stops: stops,
            payment_method: "stripe" as const,
            wallet_amount_used: metadata.wallet_amount_used ? parseFloat(metadata.wallet_amount_used) : 0,
            status: rideStatus as "pending" | "accepted",
            payment_status: "paid",
            stripe_payment_intent_id: session.payment_intent as string,
          };

          const { data: ride, error: rideError } = await supabase
            .from("rides")
            .insert([rideData])
            .select()
            .single();

          if (rideError) {
            console.error("Error creating ride:", rideError);
            throw rideError;
          }

          console.log("Ride created successfully:", ride.id, "isNewUser:", isNewUser);

          // Handle wallet payment if used
          const walletAmountUsed = parseFloat(metadata.wallet_amount_used || "0");
          if (walletAmountUsed > 0 && customerId) {
            await supabase
              .from("wallet_transactions")
              .insert({
                user_id: customerId,
                type: "payment",
                amount: -walletAmountUsed,
                description: `Rit betaling (wallet deel)`,
                ride_id: ride.id,
              });
          }

          // Send booking confirmation email with manage link
          try {
            await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
              },
              body: JSON.stringify({
                type: "booking_confirmation",
                ride_id: ride.id,
                user_id: customerId,
                additional_data: {
                  is_new_account: isNewUser,
                  access_token: ride.access_token,
                },
              }),
            });
            console.log("Booking confirmation email sent");
          } catch (emailErr) {
            console.error("Failed to send booking confirmation email:", emailErr);
          }
        }
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        
        // Only handle if it's a direct ride payment (not from checkout session)
        if (paymentIntent.metadata?.type === "ride_payment" && paymentIntent.metadata?.ride_id) {
          const rideId = paymentIntent.metadata.ride_id;
          const userId = paymentIntent.metadata.user_id;
          const walletAmountUsed = parseFloat(paymentIntent.metadata.wallet_amount_used || "0");

          // Update ride payment status
          const { error: rideError } = await supabase
            .from("rides")
            .update({
              payment_status: "paid",
              stripe_payment_intent_id: paymentIntent.id,
              wallet_amount_used: walletAmountUsed,
            })
            .eq("id", rideId);

          if (rideError) {
            console.error("Error updating ride:", rideError);
          }

          // If wallet was used, create transaction
          if (walletAmountUsed > 0 && userId) {
            await supabase
              .from("wallet_transactions")
              .insert({
                user_id: userId,
                type: "payment",
                amount: -walletAmountUsed,
                description: `Ride payment (partial)`,
                ride_id: rideId,
              });
          }

          console.log(`Ride ${rideId} payment succeeded`);
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        
        if (paymentIntent.metadata?.ride_id) {
          await supabase
            .from("rides")
            .update({ payment_status: "failed" })
            .eq("id", paymentIntent.metadata.ride_id);

          console.log(`Payment failed for ride ${paymentIntent.metadata.ride_id}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
