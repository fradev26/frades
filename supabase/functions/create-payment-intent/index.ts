import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("Stripe secret key not configured");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub;
    const userEmail = claimsData.claims.email;

    // Get request body
    const { ride_id, amount, wallet_amount = 0, payment_method_id } = await req.json();

    if (!ride_id || !amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: "Invalid ride or amount" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate wallet balance if using wallet
    if (wallet_amount > 0) {
      const { data: walletBalance } = await supabase
        .from("wallet_balances")
        .select("balance")
        .eq("user_id", userId)
        .single();

      if (!walletBalance || walletBalance.balance < wallet_amount) {
        return new Response(
          JSON.stringify({ error: "Insufficient wallet balance" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Calculate amount to charge via Stripe
    const stripeAmount = amount - wallet_amount;

    // If fully covered by wallet, no Stripe payment needed
    if (stripeAmount <= 0) {
      const supabaseAdmin = createClient(
        supabaseUrl,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      // Deduct from wallet
      await supabaseAdmin
        .from("wallet_transactions")
        .insert({
          user_id: userId,
          type: "payment",
          amount: -wallet_amount,
          description: "Ride payment (wallet)",
          ride_id: ride_id,
        });

      // Update ride status
      await supabaseAdmin
        .from("rides")
        .update({
          payment_status: "paid",
          payment_method: "wallet",
          wallet_amount_used: wallet_amount,
        })
        .eq("id", ride_id);

      return new Response(
        JSON.stringify({ 
          success: true, 
          wallet_only: true,
          message: "Payment completed with wallet balance"
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get or create Stripe customer
    const supabaseAdmin = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, full_name")
      .eq("id", userId)
      .single();

    let stripeCustomerId = profile?.stripe_customer_id;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        name: profile?.full_name || undefined,
        metadata: { supabase_user_id: userId },
      });
      stripeCustomerId = customer.id;

      await supabaseAdmin
        .from("profiles")
        .update({ stripe_customer_id: stripeCustomerId })
        .eq("id", userId);
    }

    // Create PaymentIntent
    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(stripeAmount * 100),
      currency: "eur",
      customer: stripeCustomerId,
      metadata: {
        ride_id,
        user_id: userId,
        type: "ride_payment",
        wallet_amount_used: wallet_amount.toString(),
      },
      automatic_payment_methods: {
        enabled: true,
      },
    };

    // If a saved payment method is provided, attach it
    if (payment_method_id) {
      paymentIntentParams.payment_method = payment_method_id;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

    console.log(`Created payment intent ${paymentIntent.id} for ride ${ride_id}, amount: €${stripeAmount}`);

    return new Response(
      JSON.stringify({
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
        amount: stripeAmount,
        wallet_amount_used: wallet_amount,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error creating payment intent:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
