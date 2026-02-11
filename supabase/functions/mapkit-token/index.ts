import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { create } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Apple MapKit JS private key (base64 from .p8 file)
const PRIVATE_KEY_B64 = "MIGTAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBHkwdwIBAQQgejmjiGZDIjqdQ7BgYC9dRCiZG3ijapwn0SNmR1YOy/qgCgYIKoZIzj0DAQehRANCAAQhtj5A/6w1dc2inCQRvFjUN2ATMH3Oz61ApjrPHsLhEzhUSaVwxLcdbjieVzWB6bQIKES8ZLdUsHShCQGzU0Ny";

const KEY_ID = "YWA8U4QJ55";
const TEAM_ID = "AZ2PUCAG2L";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Decode base64 to ArrayBuffer
    const binary = atob(PRIVATE_KEY_B64);
    const buf = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);

    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      buf.buffer,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );

    const now = Math.floor(Date.now() / 1000);
    const token = await create(
      { alg: "ES256", kid: KEY_ID, typ: "JWT" },
      {
        iss: TEAM_ID,
        iat: now,
        exp: now + 30 * 60,
      },
      cryptoKey
    );

    return new Response(JSON.stringify({ token }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("MapKit token error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
