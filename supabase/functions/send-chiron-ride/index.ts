import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// In-memory token cache (per warm instance)
let cachedToken: { token: string; expiresAt: number } | null = null;

function getEnv() {
  const env = (Deno.env.get("CHIRON_ENV") || "acceptance").toLowerCase();
  const base = env === "production"
    ? "https://mow.api.vlaanderen.be"
    : "https://mow-acc.api.vlaanderen.be";
  return {
    env,
    oauthUrl: `${base}/oauth/token`,
    rideUrl: `${base}/chiron/taxirit`,
  };
}

async function getAccessToken(clientId: string, clientSecret: string, oauthUrl: string): Promise<string> {
  // Reuse cached token if still valid (with 60s safety margin)
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const basic = btoa(`${clientId}:${clientSecret}`);
  const body = new URLSearchParams({ grant_type: "client_credentials" });

  const res = await fetch(oauthUrl, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const json = await res.json();

  if (!res.ok || !json.access_token) {
    throw new Error(`OAuth fout (${res.status}): ${JSON.stringify(json)}`);
  }

  const expiresInSec = parseInt(json.expires_in || "3500", 10);
  cachedToken = {
    token: json.access_token,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  return cachedToken.token;
}

function toUtcIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  // Chiron eis: YYYY-MM-DDTHH:mm:ssZ (UTC, Z-suffix, geen ms)
  return d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function round(num: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(num * f) / f;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  let ride_id: string | null = null;
  let event_type: "vertrek" | "aankomst" | null = null;

  try {
    const body = await req.json();
    ride_id = body.ride_id;
    event_type = body.event_type;

    if (!ride_id || !event_type || !["vertrek", "aankomst"].includes(event_type)) {
      return new Response(
        JSON.stringify({ error: "ride_id en event_type (vertrek|aankomst) zijn vereist" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const clientId = Deno.env.get("CHIRON_CLIENT_ID");
    const clientSecret = Deno.env.get("CHIRON_CLIENT_SECRET");
    const kboNummer = Deno.env.get("CHIRON_KBO_NUMMER");
    const kboNaam = Deno.env.get("CHIRON_KBO_NAAM");

    if (!clientId || !clientSecret || !kboNummer || !kboNaam) {
      throw new Error("Chiron secrets niet geconfigureerd (CHIRON_CLIENT_ID/SECRET/KBO_NUMMER/KBO_NAAM)");
    }

    // Idempotentie: skip als al succesvol verstuurd
    const { data: existing } = await supabase
      .from("chiron_logs")
      .select("id")
      .eq("ride_id", ride_id)
      .eq("event_type", event_type)
      .eq("success", true)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ skipped: true, reason: "Reeds succesvol verstuurd" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Rit ophalen
    const { data: ride, error: rideErr } = await supabase
      .from("rides")
      .select(`
        id, status, started_at, completed_at, pickup_lat, pickup_lng,
        dropoff_lat, dropoff_lng, estimated_distance_km, price,
        payment_method, business_account_id, vehicle_id, driver_id
      `)
      .eq("id", ride_id)
      .single();

    if (rideErr || !ride) throw new Error(`Rit niet gevonden: ${rideErr?.message}`);

    // Voertuig (nummerplaat)
    let nummerplaat = "";
    if (ride.vehicle_id) {
      const { data: v } = await supabase
        .from("vehicles")
        .select("license_plate")
        .eq("id", ride.vehicle_id)
        .single();
      nummerplaat = v?.license_plate || "";
    }

    // Bestuurder (pasnummer via license_number)
    let pasnummer = "";
    if (ride.driver_id) {
      const { data: d } = await supabase
        .from("drivers")
        .select("license_number")
        .eq("id", ride.driver_id)
        .single();
      pasnummer = d?.license_number || "";
    }

    // Build Chiron payload
    const broncreatiedatum = toUtcIso(new Date().toISOString())!;
    const aanbieder: Record<string, unknown> = {
      registratie: kboNummer,
      naam: kboNaam,
    };

    const taxibedrijf: Record<string, unknown> = { aanbieder };

    // Contract: enkel bij invoice + price = 0 (Chiron eis: contract velden verplicht als prijs 0)
    if (ride.payment_method === "invoice" && Number(ride.price || 0) === 0 && ride.business_account_id) {
      const { data: bizProfile } = await supabase
        .from("profiles")
        .select("company_name, full_name")
        .eq("id", ride.business_account_id)
        .single();
      taxibedrijf.contract = {
        contractnummer: ride.business_account_id,
        contractant: bizProfile?.company_name || bizProfile?.full_name || "Onbekend",
      };
    }

    const payload: Record<string, unknown> = {
      status: event_type,
      ritnummer: ride.id,
      rit: {
        taxibedrijf,
      } as Record<string, unknown>,
      broncreatiedatum,
    };

    const ritObj = (payload.rit as Record<string, unknown>);

    // Vertrek-velden (zowel bij vertrek als aankomst)
    if (!nummerplaat) throw new Error("Nummerplaat ontbreekt op rit (vehicles.license_plate)");
    if (!pasnummer) throw new Error("Bestuurderspasnummer ontbreekt (drivers.license_number)");

    // Chiron eis (CH1212): nummerplaat enkel alfanumeriek (geen streepjes/spaties)
    const cleanPlate = nummerplaat.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    const cleanPas = pasnummer.replace(/[^A-Za-z0-9]/g, "");
    ritObj.voertuig = { nummerplaat: cleanPlate };
    ritObj.uitvoerder = { bestuurderspasnummer: cleanPas };

    const vertrektijdstip = toUtcIso(ride.started_at) || toUtcIso(new Date().toISOString())!;
    ritObj.vertrektijdstip = vertrektijdstip;

    if (ride.pickup_lat == null || ride.pickup_lng == null) {
      throw new Error("Vertrekpunt-coördinaten ontbreken");
    }
    ritObj.vertrekpunt = {
      lengtegraad: round(Number(ride.pickup_lng), 5),
      breedtegraad: round(Number(ride.pickup_lat), 5),
    };

    // Aankomst-velden
    if (event_type === "aankomst") {
      const aankomsttijdstip = toUtcIso(ride.completed_at) || toUtcIso(new Date().toISOString())!;
      ritObj.aankomsttijdstip = aankomsttijdstip;

      if (ride.dropoff_lat == null || ride.dropoff_lng == null) {
        throw new Error("Aankomstpunt-coördinaten ontbreken");
      }
      ritObj.aankomstpunt = {
        lengtegraad: round(Number(ride.dropoff_lng), 5),
        breedtegraad: round(Number(ride.dropoff_lat), 5),
      };

      const afstandKm = Number(ride.estimated_distance_km || 0);
      ritObj.afstand = { waarde: round(afstandKm, 3) };

      const kostprijs = Number(ride.price || 0);
      ritObj.kostprijs = { waarde: round(kostprijs, 2) };
    }

    // OAuth token + POST naar Chiron
    const { oauthUrl, rideUrl, env } = getEnv();
    const accessToken = await getAccessToken(clientId, clientSecret, oauthUrl);

    const chironRes = await fetch(rideUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    let responseJson: unknown = null;
    try {
      responseJson = await chironRes.json();
    } catch {
      responseJson = { raw: await chironRes.text().catch(() => null) };
    }

    const httpOk = chironRes.status === 200;
    const fouten = (responseJson as { fouten?: unknown[] })?.fouten;
    const success = httpOk && (!Array.isArray(fouten) || fouten.length === 0);

    await supabase.from("chiron_logs").insert({
      ride_id,
      event_type,
      request_payload: payload,
      response_payload: responseJson,
      http_status: chironRes.status,
      success,
      error_message: success ? null : `Chiron ${env}: ${JSON.stringify(responseJson)}`,
    });

    return new Response(
      JSON.stringify({ success, response: responseJson, env }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("send-chiron-ride error:", message);

    if (ride_id && event_type) {
      try {
        await supabase.from("chiron_logs").insert({
          ride_id,
          event_type,
          success: false,
          error_message: message,
        });
      } catch (logErr) {
        console.error("chiron_logs insert failed:", logErr);
      }
    }

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
