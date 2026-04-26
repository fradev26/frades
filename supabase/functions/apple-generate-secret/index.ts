import { create } from "https://deno.land/x/djwt@v2.8/mod.ts";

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
    const PRIVATE_KEY_PEM = Deno.env.get("APPLE_SIGN_IN_PRIVATE_KEY");
    const KEY_ID = Deno.env.get("APPLE_SIGN_IN_KEY_ID");
    const TEAM_ID = Deno.env.get("APPLE_SIGN_IN_TEAM_ID");
    const SERVICES_ID = Deno.env.get("APPLE_SIGN_IN_SERVICES_ID");

    if (!PRIVATE_KEY_PEM || !KEY_ID || !TEAM_ID || !SERVICES_ID) {
      throw new Error("Missing Apple Sign In configuration secrets");
    }

    // The key may be stored as:
    // 1. Base64-encoded PEM (LS0tLS1CRUdJTi...) - double base64
    // 2. Raw PEM with headers
    // 3. Raw base64 key content only
    let keyContent = PRIVATE_KEY_PEM.trim();
    
    console.log("Raw key length:", keyContent.length);
    console.log("Key starts with:", keyContent.substring(0, 30));
    console.log("Key ends with:", keyContent.substring(keyContent.length - 20));
    
    // Check if the value is base64-encoded PEM (starts with LS0t which is base64 for "---")
    if (keyContent.startsWith("LS0t")) {
      try {
        keyContent = atob(keyContent);
        console.log("Decoded base64-encoded PEM, length:", keyContent.length);
      } catch (_) {
        console.log("Not valid base64-encoded PEM, using as-is");
      }
    }
    
    // Strip PEM headers and whitespace
    let pemContents = keyContent
      .replace(/-----BEGIN PRIVATE KEY-----/g, "")
      .replace(/-----END PRIVATE KEY-----/g, "")
      .replace(/-----BEGIN EC PRIVATE KEY-----/g, "")
      .replace(/-----END EC PRIVATE KEY-----/g, "")
      .replace(/\\n/g, "")
      .replace(/\n/g, "")
      .replace(/\r/g, "")
      .replace(/\s/g, "");

    console.log("Key length after cleanup:", pemContents.length);

    const binaryDer = atob(pemContents);
    const buf = new Uint8Array(binaryDer.length);
    for (let i = 0; i < binaryDer.length; i++) {
      buf[i] = binaryDer.charCodeAt(i);
    }
    
    console.log("Binary key length:", buf.length);

    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      buf.buffer,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );

    const now = Math.floor(Date.now() / 1000);
    // Apple client_secret JWT is valid for max 6 months
    const exp = now + 180 * 24 * 60 * 60;

    const clientSecret = await create(
      { alg: "ES256", kid: KEY_ID, typ: "JWT" },
      {
        iss: TEAM_ID,
        iat: now,
        exp,
        aud: "https://appleid.apple.com",
        sub: SERVICES_ID,
      },
      cryptoKey
    );

    return new Response(
      JSON.stringify({
        client_secret: clientSecret,
        expires_at: new Date(exp * 1000).toISOString(),
        services_id: SERVICES_ID,
        team_id: TEAM_ID,
        key_id: KEY_ID,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Apple JWT generation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
