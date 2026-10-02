import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-chiron-internal",
};

const ALERT_EMAIL = "taxi@frades.be";

// In-memory token cache (per warm instance)
let cachedToken: { token: string; expiresAt: number } | null = null;

async function sendFailureAlert(params: {
  ride_id: string;
  event_type: "vertrek" | "aankomst";
  env: string;
  httpStatus: number | null;
  errorMessage: string;
  attempts?: number;
  transient?: boolean;
}): Promise<void> {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.warn("RESEND_API_KEY niet geconfigureerd — Chiron faalmelding niet verzonden");
    return;
  }
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "Frades Chiron <taxi@frades.be>";

  const subject = `[Chiron ${params.env.toUpperCase()}] ${params.event_type} mislukt — rit ${params.ride_id.slice(0, 8)}`;
  const html = `
    <div style="font-family:Arial,sans-serif;color:#111;line-height:1.5">
      <h2 style="margin:0 0 12px">Chiron registratie mislukt</h2>
      <p style="margin:0 0 16px;color:#444">Een verplichte ${params.event_type}-registratie naar de Vlaamse overheid is gefaald. Snelle actie aanbevolen.</p>
      <table style="border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 12px 4px 0;color:#666">Omgeving</td><td><strong>${params.env}</strong></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#666">Event</td><td><strong>${params.event_type}</strong></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#666">Rit ID</td><td><code>${params.ride_id}</code></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#666">HTTP status</td><td>${params.httpStatus ?? "—"}</td></tr>
        ${params.attempts ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Pogingen</td><td>${params.attempts}${params.transient ? " (transiente netwerkfout)" : ""}</td></tr>` : ""}
      </table>
      <p style="margin:16px 0 4px;color:#666">Foutmelding</p>
      <pre style="background:#f5f5f5;padding:12px;border-radius:6px;font-size:12px;white-space:pre-wrap;word-break:break-word;max-width:640px">${escapeHtml(params.errorMessage).slice(0, 4000)}</pre>
      <p style="margin:20px 0 0">
        <a href="https://frades.be/admin/ritten?chiron_retry=${encodeURIComponent(params.ride_id)}&chiron_event=${encodeURIComponent(params.event_type)}" style="background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block;margin-right:8px">Opnieuw versturen</a>
        <a href="https://frades.be/admin/ritten" style="background:#fff;color:#111;border:1px solid #111;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Open status panel</a>
      </p>
      <p style="margin:12px 0 0;color:#888;font-size:12px">"Opnieuw versturen" opent het admin panel en triggert direct een retry voor deze rit + event.</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: ALERT_EMAIL,
        subject,
        html,
      }),
    });
    if (!res.ok) {
      console.error("Chiron faalmelding via Resend mislukt:", res.status, await res.text().catch(() => ""));
    }
  } catch (e) {
    console.error("Chiron faalmelding fetch error:", e);
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const TRANSIENT_PATTERNS = [
  "peer closed",
  "sendrequest",
  "connection error",
  "connection reset",
  "econnreset",
  "fetch failed",
  "tls",
  "timeout",
  "network",
  "socket",
  "eof",
];

function isTransientError(message: string): boolean {
  const m = message.toLowerCase();
  return TRANSIENT_PATTERNS.some((p) => m.includes(p));
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  opts: { maxAttempts?: number; timeoutMs?: number; label?: string } = {}
): Promise<{ res: Response; attempts: number }> {
  const maxAttempts = opts.maxAttempts ?? 3;
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const label = opts.label ?? url;
  const delays = [300, 800, 2000];
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      clearTimeout(timer);
      // Retry on retryable HTTP statuses
      if ([408, 429, 502, 503, 504].includes(res.status) && attempt < maxAttempts) {
        console.warn(`[fetchWithRetry] ${label} HTTP ${res.status} (attempt ${attempt}/${maxAttempts}), retrying…`);
        try { await res.body?.cancel(); } catch { /* ignore */ }
        const jitter = Math.floor(Math.random() * 200);
        await new Promise((r) => setTimeout(r, delays[attempt - 1] + jitter));
        continue;
      }
      return { res, attempts: attempt };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      const msg = e instanceof Error ? e.message : String(e);
      const transient = isTransientError(msg) || (e as Error)?.name === "AbortError";
      console.warn(`[fetchWithRetry] ${label} attempt ${attempt}/${maxAttempts} failed: ${msg}${transient ? " (transient)" : ""}`);
      if (!transient || attempt === maxAttempts) break;
      const jitter = Math.floor(Math.random() * 200);
      await new Promise((r) => setTimeout(r, delays[attempt - 1] + jitter));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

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

  let res: Response;
  try {
    const result = await fetchWithRetry(oauthUrl, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    }, { label: "chiron-oauth", maxAttempts: 3, timeoutMs: 15_000 });
    res = result.res;
  } catch (e) {
    cachedToken = null;
    throw e;
  }

  const json = await res.json();

  if (!res.ok || !json.access_token) {
    cachedToken = null;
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

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function isAuthorized(req: Request, supabaseUrl: string, serviceRoleKey: string): Promise<boolean> {
  const internalKey = Deno.env.get("CHIRON_INTERNAL_KEY");
  const header = req.headers.get("x-chiron-internal");
  if (internalKey && internalKey.length >= 32 && header && timingSafeEqual(header, internalKey)) {
    return true;
  }
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7);
  try {
    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data?.user) return false;
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    return isAdmin === true;
  } catch {
    return false;
  }
}

function assertCoord(lat: unknown, lng: unknown, label: string): { lat: number; lng: number } {
  if (lat == null || lng == null) throw new Error(`${label}-coördinaten ontbreken`);
  const la = Number(lat), lo = Number(lng);
  if (!isFinite(la) || !isFinite(lo) || la === 0 || lo === 0) {
    throw new Error(`${label}-coördinaten ongeldig (waarde 0)`);
  }
  if (la < 34 || la > 72 || lo < -25 || lo > 45) {
    throw new Error(`${label}-coördinaten buiten Europa (${la}, ${lo})`);
  }
  return { lat: la, lng: lo };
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

  if (!(await isAuthorized(req, supabaseUrl, serviceRoleKey))) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Outbox-modus: verzending loopt uitsluitend via chiron-dispatch
  {
    const { data: s } = await supabase.from("chiron_settings").select("sender_mode").eq("id", 1).maybeSingle();
    if (s?.sender_mode === "outbox") {
      return new Response(
        JSON.stringify({ error: "Verzending loopt via de wachtrij (chiron-dispatch)" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  }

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

    // Tijdstippen: geen fallbacks, enkel echte registraties
    const vertrektijdstip = toUtcIso(ride.started_at);
    if (!vertrektijdstip) throw new Error("Vertrektijdstip ontbreekt");
    ritObj.vertrektijdstip = vertrektijdstip;

    const vp = assertCoord(ride.pickup_lat, ride.pickup_lng, "Vertrekpunt");
    ritObj.vertrekpunt = {
      lengtegraad: round(vp.lng, 5),
      breedtegraad: round(vp.lat, 5),
    };

    // Aankomst-velden
    if (event_type === "aankomst") {
      const aankomsttijdstip = toUtcIso(ride.completed_at);
      if (!aankomsttijdstip) throw new Error("Aankomsttijdstip ontbreekt");
      if (new Date(vertrektijdstip).getTime() >= new Date(aankomsttijdstip).getTime()) {
        throw new Error("Vertrek ligt niet vóór aankomst");
      }
      ritObj.aankomsttijdstip = aankomsttijdstip;

      const ap = assertCoord(ride.dropoff_lat, ride.dropoff_lng, "Aankomstpunt");
      ritObj.aankomstpunt = {
        lengtegraad: round(ap.lng, 5),
        breedtegraad: round(ap.lat, 5),
      };

      const afstandKm = Number(ride.estimated_distance_km);
      if (ride.estimated_distance_km == null || !isFinite(afstandKm) || afstandKm <= 0) {
        throw new Error("Afstand ontbreekt");
      }
      ritObj.afstand = { waarde: round(afstandKm, 3) };

      const kostprijs = Number(ride.price || 0);
      if (!isFinite(kostprijs) || kostprijs === 0) {
        throw new Error("Prijs 0 vereist een Chiron-contract");
      }
      ritObj.kostprijs = { waarde: round(kostprijs, 2) };
    }

    // OAuth token + POST naar Chiron
    const { oauthUrl, rideUrl, env } = getEnv();
    const accessToken = await getAccessToken(clientId, clientSecret, oauthUrl);

    const { res: chironRes, attempts: chironAttempts } = await fetchWithRetry(rideUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }, { label: "chiron-taxirit", maxAttempts: 3, timeoutMs: 15_000 });

    let responseJson: unknown = null;
    try {
      responseJson = await chironRes.json();
    } catch {
      responseJson = { raw: await chironRes.text().catch(() => null) };
    }

    const httpOk = chironRes.status >= 200 && chironRes.status < 300;
    const fouten = (responseJson as { fouten?: unknown[] })?.fouten;
    const success = httpOk && (!Array.isArray(fouten) || fouten.length === 0);

    await supabase.from("chiron_logs").insert({
      ride_id,
      event_type,
      request_payload: payload,
      response_payload: responseJson,
      http_status: chironRes.status,
      success,
      error_message: success ? null : `Chiron ${env} (na ${chironAttempts} poging${chironAttempts > 1 ? "en" : ""}): ${JSON.stringify(responseJson)}`,
    });

    if (!success) {
      await sendFailureAlert({
        ride_id,
        event_type,
        env,
        httpStatus: chironRes.status,
        errorMessage: `Chiron ${env}: ${JSON.stringify(responseJson)}`,
        attempts: chironAttempts,
      });
    }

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

      try {
        const env = (Deno.env.get("CHIRON_ENV") || "acceptance").toLowerCase();
        const transient = isTransientError(message);
        await sendFailureAlert({
          ride_id,
          event_type,
          env,
          httpStatus: null,
          errorMessage: transient ? `Transiente netwerkfout na 3 pogingen: ${message}` : message,
          attempts: 3,
          transient,
        });
      } catch (mailErr) {
        console.error("Chiron faalmelding mail error:", mailErr);
      }
    }

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
