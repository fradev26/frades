import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.text();
    console.log("Apple S2S notification received:", body);

    // Apple sends a JWT payload
    // Events: email-disabled, email-enabled, consent-revoked, account-delete
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      // Apple may send as form-encoded or JWT
      payload = { raw: body };
    }

    const eventType = payload?.events?.type || payload?.type || "unknown";
    console.log("Event type:", eventType);

    // Handle consent-revoked or account-delete by logging
    // In production you'd revoke sessions / delete user data
    if (eventType === "consent-revoked" || eventType === "account-delete") {
      console.log("User revoked consent or deleted account:", JSON.stringify(payload));
      // TODO: implement user cleanup if needed
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error("Error processing Apple notification:", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
