import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface RideCheckoutRequest {
  pickupAddress: string;
  destinationAddress: string;
  pickupTime: string;
  pickupLat: number | null;
  pickupLng: number | null;
  dropoffLat: number | null;
  dropoffLng: number | null;
  bookingMode: string;
  hourlyDuration: number | null;
  vehicleId: string | null;
  price: number;
  estimatedDistanceKm: number | null;
  estimatedDurationMinutes: number | null;
  stops: unknown[] | null;
  customerEmail: string;
  customerPhone: string;
  walletAmountToUse: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("Stripe key not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    // Create client with user's auth token
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") || "" },
      },
    });

    // Get the authenticated user (optional - guests can also book)
    const { data: { user } } = await supabase.auth.getUser();

    const body: RideCheckoutRequest = await req.json();
    console.log("Creating ride checkout for:", body.customerEmail);

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Calculate amount to charge (total - wallet amount)
    const amountToCharge = Math.max(0, body.price - (body.walletAmountToUse || 0));
    
    // If fully covered by wallet, use create-direct-ride instead
    if (amountToCharge <= 0) {
      // This should normally be caught by frontend, but as safeguard
      throw new Error("Use create-direct-ride function for wallet-only payments");
    }

    // Check for existing Stripe customer
    let customerId: string | undefined;
    if (user?.email) {
      const customers = await stripe.customers.list({ email: user.email, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      }
    }

    // BTW is already included in the price (6%). We handle tax ourselves
    // to prevent double taxation — do NOT enable automatic_tax on Stripe.
    const VAT_RATE = 0.06;
    const amountExclVat = Math.round((amountToCharge / (1 + VAT_RATE)) * 100) / 100;
    const vatAmount = Math.round((amountToCharge - amountExclVat) * 100) / 100;

    // Store ride data in metadata (Stripe has a 500 char limit per value)
    const metadata: Record<string, string> = {
      type: "ride_payment",
      user_id: user?.id || "",
      customer_email: body.customerEmail,
      customer_phone: body.customerPhone,
      pickup_address: body.pickupAddress.substring(0, 450),
      destination_address: body.destinationAddress.substring(0, 450),
      pickup_time: body.pickupTime,
      booking_mode: body.bookingMode,
      vehicle_id: body.vehicleId || "",
      price: body.price.toString(),
      wallet_amount_used: body.walletAmountToUse.toString(),
      distance_km: body.estimatedDistanceKm?.toString() || "",
      duration_min: body.estimatedDurationMinutes?.toString() || "",
      hourly_duration: body.hourlyDuration?.toString() || "",
      tax_amount_cents: Math.round(vatAmount * 100).toString(),
      tax_rate_percent: "6",
      tax_type: "vat",
      amount_excl_tax_cents: Math.round(amountExclVat * 100).toString(),
    };

    // Add coordinates
    if (body.pickupLat) metadata.pickup_lat = body.pickupLat.toString();
    if (body.pickupLng) metadata.pickup_lng = body.pickupLng.toString();
    if (body.dropoffLat) metadata.dropoff_lat = body.dropoffLat.toString();
    if (body.dropoffLng) metadata.dropoff_lng = body.dropoffLng.toString();

    // Store stops as JSON if present
    if (body.stops && body.stops.length > 0) {
      metadata.stops = JSON.stringify(body.stops).substring(0, 450);
    }

    // Create Stripe Checkout session
    // Note: automatic_tax is NOT enabled — we handle 6% VAT ourselves
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : body.customerEmail,
      mode: "payment",
      payment_method_types: ["card", "bancontact", "ideal"],
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: "FRADES Rit",
              description: `${body.pickupAddress} → ${body.destinationAddress}`,
            },
            unit_amount: Math.round(amountToCharge * 100), // Amount incl. 6% VAT
          },
          quantity: 1,
        },
      ],
      metadata,
      success_url: `${req.headers.get("origin")}/portal/activity?payment=success`,
      cancel_url: `${req.headers.get("origin")}/?payment=cancelled`,
    });

    console.log("Checkout session created:", session.id);

    return new Response(
      JSON.stringify({ url: session.url }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  } catch (error: unknown) {
    console.error("Error creating checkout:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
