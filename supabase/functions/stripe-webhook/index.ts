import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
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
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        
        if (paymentIntent.metadata?.type === "ride_payment") {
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

          // Send payment received email
          try {
            await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
              },
              body: JSON.stringify({
                type: "payment_received",
                ride_id: rideId,
                user_id: userId,
              }),
            });
          } catch (emailErr) {
            console.error("Failed to send payment email:", emailErr);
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
