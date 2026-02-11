import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { create } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function pemToArrayBuffer(pem: string): ArrayBuffer {
  // Normalize: handle escaped newlines, remove headers/footers, strip whitespace
  const normalized = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");

  const binary = atob(normalized);
  const buf = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
  return buf.buffer;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const privateKeyPem = Deno.env.get("APPLE_MAPKIT_PRIVATE_KEY");
    if (!privateKeyPem) throw new Error("APPLE_MAPKIT_PRIVATE_KEY not set");

    const keyId = "YWA8U4QJ55";
    const teamId = "AZ2PUCAG2L";

    console.log("PEM length:", privateKeyPem.length);
    console.log("PEM starts with:", privateKeyPem.substring(0, 30));

    const keyBuf = pemToArrayBuffer(privateKeyPem);
    console.log("Key buffer length:", keyBuf.byteLength);

    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      keyBuf,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );

    const now = Math.floor(Date.now() / 1000);
    const token = await create(
      { alg: "ES256", kid: keyId, typ: "JWT" },
      {
        iss: teamId,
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
