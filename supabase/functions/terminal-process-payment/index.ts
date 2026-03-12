import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("Stripe secret key not configured");

    const { payment_intent_id, reader_id } = await req.json();

    if (!payment_intent_id) throw new Error("payment_intent_id is required");

    // Use provided reader_id or fall back to env variable
    const effectiveReaderId = reader_id || Deno.env.get("STRIPE_TERMINAL_READER_ID");
    if (!effectiveReaderId) throw new Error("No terminal reader ID configured");

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Send the PaymentIntent to the terminal reader
    const reader = await stripe.terminal.readers.processPaymentIntent(
      effectiveReaderId,
      { payment_intent: payment_intent_id }
    );

    console.log(`Payment ${payment_intent_id} sent to reader ${effectiveReaderId}, reader status: ${reader.action?.status}`);

    return new Response(
      JSON.stringify({
        reader_id: reader.id,
        status: reader.action?.status || "in_progress",
        action_type: reader.action?.type,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error processing terminal payment:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
