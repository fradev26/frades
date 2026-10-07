// Chiron outbox worker. In legacy mode: does nothing (except read-only dry_run).
// In outbox mode: sends to PRODUCTION (enforced by DB CHECK: outbox ⇒ production).
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildChironPayload } from "../_shared/chiron/mapping.ts";
import { classifyResponse, type Classification } from "../_shared/chiron/classify.ts";
import { decideNextState } from "../_shared/chiron/state.ts";
import { decideCorrectionEvent } from "../_shared/chiron/correction.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-chiron-internal",
};
const PROD_BASE = "https://mow.api.vlaanderen.be";
const ALERT_EMAIL = "taxi@frades.be";
const BATCH = 20;
const BUDGET_MS = 45_000;
const TIMEOUT_MS = 15_000;
const FINAL = ["sent", "sent_with_warnings", "rejected", "expired"];

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function isAuthorized(req: Request, url: string, key: string) {
  const internalKey = Deno.env.get("CHIRON_INTERNAL_KEY");
  const h = req.headers.get("x-chiron-internal");
  if (internalKey && internalKey.length >= 32 && h && timingSafeEqual(h, internalKey)) return true;
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  try {
    const admin = createClient(url, key);
    const { data, error } = await admin.auth.getUser(auth.slice(7));
    if (error || !data?.user) return false;
    const { data: ok } = await admin.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    return ok === true;
  } catch { return false; }
}

async function adminUserId(req: Request, url: string, key: string): Promise<string | null> {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  try {
    const admin = createClient(url, key);
    const { data, error } = await admin.auth.getUser(auth.slice(7));
    if (error || !data?.user) return null;
    const { data: ok } = await admin.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    return ok === true ? data.user.id : null;
  } catch { return null; }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------- correctie (admin, altijd productie, los van sender_mode) ----------
async function handleCorrection(sb: SupabaseClient, adminId: string, c: Row) {
  const rideId = String(c?.ride_id ?? "");
  const reason = String(c?.reason ?? "").trim();
  const preview = c?.preview !== false;
  if (!UUID_RE.test(rideId)) return json({ error: "Ongeldig ride_id" }, 400);
  if (reason.length < 10) return json({ error: "Reden van correctie moet minstens 10 tekens bevatten" }, 400);

  const { data: ride } = await sb.from("rides").select("id, status").eq("id", rideId).maybeSingle();
  if (!ride) return json({ error: "Rit niet gevonden" }, 404);

  // Succesvolle registratie per event (legacy log of outbox sent/sent_with_warnings)
  const { data: okLogs } = await sb.from("chiron_logs").select("event_type").eq("ride_id", rideId).eq("success", true);
  const { data: okOuts } = await sb.from("chiron_outbox").select("event_type").eq("ride_id", rideId).in("status", ["sent", "sent_with_warnings"]);
  const reg = new Set([...(okLogs ?? []), ...(okOuts ?? [])].map((x: Row) => x.event_type));
  const d = decideCorrectionEvent(ride.status, { vertrek: reg.has("vertrek"), aankomst: reg.has("aankomst") });
  if (!d.ok) return json({ error: d.error }, 400);

  const b = await buildFor(sb, { ride_id: rideId, event_type: d.event, broncreatiedatum: new Date().toISOString() });
  if (preview) {
    return json(b.ok
      ? { preview: true, event: d.event, ok: true, body: b.body, payload: b.payload, sources: b.sources }
      : { preview: true, event: d.event, ok: false, errors: b.errors, sources: b.sources });
  }
  const logBase = { ride_id: rideId, event_type: d.event, reason, requested_by: adminId, environment: "production" };
  if (!b.ok) {
    await sb.from("chiron_corrections").insert({ ...logBase, outcome: "invalid", codes: [], response: { errors: b.errors } });
    return json({ outcome: "invalid", errors: b.errors }, 422);
  }

  let cls: Classification;
  let resp: Awaited<ReturnType<typeof postRide>>;
  let forced = false;
  while (true) {
    const tok = await getToken(forced);
    if (!tok.token) {
      resp = { httpStatus: tok.status || null, json: tok.body, networkError: tok.status ? null : "oauth", ms: 0 };
      cls = classifyResponse(resp);
    } else {
      resp = await postRide(tok.token, b.body);
      cls = classifyResponse(resp);
    }
    if (cls.tokenInvalid && !forced) { forced = true; continue; }
    break;
  }

  await sb.from("chiron_corrections").insert({
    ...logBase, request_body: b.body, http_status: resp.httpStatus, response: resp.json ?? null, codes: cls.codes, outcome: cls.outcome,
  });
  const { data: ob } = await sb.from("chiron_outbox").select("id, status").eq("ride_id", rideId).eq("event_type", d.event).maybeSingle();
  if (ob) {
    await sb.from("chiron_attempts").insert({
      outbox_id: ob.id, ride_id: rideId, event_type: d.event, request_payload: b.payload ?? null,
      response_payload: resp.json ?? null, http_status: resp.httpStatus, error_codes: cls.codes,
      error_message: `correctie: ${cls.outcome}${resp.networkError ? `: ${String(resp.networkError)}` : ""}`,
      environment: "production", duration_ms: resp.ms,
    });
  }
  const success = cls.outcome === "sent" || cls.outcome === "sent_with_warnings";
  if (success) {
    // Sluit de wachtrij af zodat geen andere weg dit bericht later opnieuw verstuurt
    if (ob && !["sent", "sent_with_warnings"].includes(ob.status)) {
      const { error: uErr } = await sb.from("chiron_outbox").update({
        status: "sent_with_warnings", sent_at: new Date().toISOString(), request_body: b.body, payload: b.payload ?? null,
        last_error_code: "CORRECTIE", last_http_status: resp.httpStatus, last_error_message: null,
      }).eq("id", ob.id);
      if (uErr) console.error("outbox close after correction", uErr.message);
    }
    const { error: lErr } = await sb.from("chiron_logs").insert({
      ride_id: rideId, event_type: d.event, request_payload: b.payload ?? null, response_payload: resp.json ?? null,
      http_status: resp.httpStatus, success: true, error_message: null,
    });
    if (lErr && lErr.code !== "23505") console.error("chiron_logs insert (correctie)", lErr.message);
  }
  return json({ outcome: cls.outcome, codes: cls.codes, http_status: resp.httpStatus, response: resp.json });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function sendAlarm(p: { ride_id: string; event_type: string; status: string; codes: string[]; message: string; kind: string; oldApp?: boolean }) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  const from = Deno.env.get("RESEND_FROM_EMAIL") || "Frades Chiron <taxi@frades.be>";
  const rideLink = `https://frades.be/admin/rides?edit_ride=${encodeURIComponent(p.ride_id)}`;
  const invalidBlock = p.status === "invalid"
    ? `<p style="font-size:14px"><strong>Reden:</strong> ${esc(p.message)}</p>
       <p style="font-size:14px">Vul de ontbrekende gegevens aan en sla op; de rit wordt binnen een minuut automatisch verstuurd.</p>
       ${p.oldApp ? `<p style="font-size:14px;color:#b45309"><strong>Mogelijk een verouderde app-versie bij de chauffeur.</strong></p>` : ""}
       <p><a href="${rideLink}" style="background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Rit openen in admin</a></p>`
    : "";
  const html = `<div style="font-family:Arial,sans-serif;color:#111;line-height:1.5">
    <h2 style="margin:0 0 12px">Chiron outbox: ${esc(p.status)}${p.kind === "config" ? " (configuratie)" : ""}</h2>
    <table style="font-size:14px">
      <tr><td style="padding:4px 12px 4px 0;color:#666">Rit ID</td><td><code>${esc(p.ride_id)}</code></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Event</td><td>${esc(p.event_type)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Status</td><td>${esc(p.status)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Codes</td><td>${esc(p.codes.join(", ") || "—")}</td></tr>
    </table>
    ${invalidBlock}
    <pre style="background:#f5f5f5;padding:12px;border-radius:6px;font-size:12px;white-space:pre-wrap">${esc(p.message).slice(0, 4000)}</pre>
    <p><a href="https://frades.be/admin/rides" style="background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Open status panel</a></p></div>`;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from, to: ALERT_EMAIL, subject: `[Chiron outbox] ${p.event_type} ${p.status} — rit ${p.ride_id.slice(0, 8)}`, html }),
    });
  } catch (e) { console.error("alarm mail error", e); }
}

// ---------- token cache ----------
let cached: { token: string; exp: number } | null = null;
async function getToken(force = false): Promise<{ token?: string; status: number; body: unknown }> {
  if (!force && cached && cached.exp > Date.now() + 60_000) return { token: cached.token, status: 200, body: null };
  cached = null;
  const id = Deno.env.get("CHIRON_CLIENT_ID")!, secret = Deno.env.get("CHIRON_CLIENT_SECRET")!;
  try {
    const res = await fetch(`${PROD_BASE}/oauth/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await res.json().catch(() => null);
    const t = (body as any)?.access_token;
    if (res.ok && t) cached = { token: t, exp: Date.now() + parseInt((body as any).expires_in || "3500", 10) * 1000 };
    return { token: t, status: res.status, body };
  } catch (e) {
    return { status: 0, body: { error: String(e) } };
  }
}

async function postRide(token: string, body: string) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${PROD_BASE}/chiron/taxirit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text();
    let j: unknown = null;
    try { j = text ? JSON.parse(text) : null; } catch { j = { raw: text }; }
    return { httpStatus: res.status as number | null, json: j, networkError: null as unknown, ms: Date.now() - t0 };
  } catch (e) {
    return { httpStatus: null, json: { error: String(e) }, networkError: e, ms: Date.now() - t0 };
  }
}

// ---------- shared helpers ----------
type Row = Record<string, any>;

async function legacySuccess(sb: SupabaseClient, r: Row) {
  const { data } = await sb.from("chiron_logs").select("created_at").eq("ride_id", r.ride_id)
    .eq("event_type", r.event_type).eq("success", true).limit(1).maybeSingle();
  return data as { created_at: string } | null;
}

async function buildFor(sb: SupabaseClient, r: Row) {
  const { data: ride } = await sb.from("rides").select(
    "id, started_at, completed_at, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, actual_start_lat, actual_start_lng, actual_end_lat, actual_end_lng, actual_distance_km, distance_source, price, vehicle_id, driver_id",
  ).eq("id", r.ride_id).maybeSingle();
  if (!ride) return { ok: false as const, errors: ["Rit niet gevonden"], sources: null };
  const plate = ride.vehicle_id
    ? (await sb.from("vehicles").select("license_plate").eq("id", ride.vehicle_id).maybeSingle()).data?.license_plate : null;
  const pas = ride.driver_id
    ? (await sb.from("drivers").select("license_number").eq("id", ride.driver_id).maybeSingle()).data?.license_number : null;
  const num = (v: unknown) => (v == null ? null : Number(v));
  // Werkelijke positie heeft voorrang; anders het geplande adres
  const hasActStart = ride.actual_start_lat != null && ride.actual_start_lng != null;
  const hasActEnd = ride.actual_end_lat != null && ride.actual_end_lng != null;
  const sources = {
    vertrekpunt: hasActStart ? "werkelijk" : "gepland",
    aankomstpunt: hasActEnd ? "werkelijk" : "gepland",
    afstand: ride.actual_distance_km != null ? (ride.distance_source ?? "onbekend") : "ontbreekt",
  };
  // Afstand: ENKEL actual_distance_km (nooit estimated_distance_km rechtstreeks). Bron gps/manual/admin/route (route = geplande routeafstand, door trigger of app ingevuld)
  const extraErrors: string[] = [];
  if (r.event_type === "aankomst" && (ride.actual_distance_km == null || !(Number(ride.actual_distance_km) > 0))) {
    extraErrors.push("Afgelegde afstand ontbreekt");
  }
  const res = buildChironPayload({
    event: r.event_type,
    ritnummer: ride.id,
    broncreatiedatum: new Date(r.broncreatiedatum),
    kbo: { registratie: Deno.env.get("CHIRON_KBO_NUMMER") ?? "", naam: Deno.env.get("CHIRON_KBO_NAAM") ?? "" },
    nummerplaat: plate,
    bestuurderspasnummer: pas,
    started_at: ride.started_at,
    completed_at: ride.completed_at,
    vertrek: hasActStart
      ? { lat: num(ride.actual_start_lat), lng: num(ride.actual_start_lng) }
      : { lat: num(ride.pickup_lat), lng: num(ride.pickup_lng) },
    aankomst: hasActEnd
      ? { lat: num(ride.actual_end_lat), lng: num(ride.actual_end_lng) }
      : { lat: num(ride.dropoff_lat), lng: num(ride.dropoff_lng) },
    afstand_km: num(ride.actual_distance_km),
    prijs: num(ride.price),
    contract: null,
  });
  if (extraErrors.length) {
    const errs = res.ok ? extraErrors : [...extraErrors, ...res.errors.filter((e) => e !== "Afstand ontbreekt")];
    return { ok: false as const, errors: errs, sources };
  }
  return res.ok ? { ...res, sources } : { ...res, sources };
}

async function writeLog(sb: SupabaseClient, r: Row, status: string, payload: unknown, response: unknown, http: number | null, msg: string | null) {
  const success = status === "sent" || status === "sent_with_warnings";
  const { error } = await sb.from("chiron_logs").insert({
    ride_id: r.ride_id, event_type: r.event_type, request_payload: payload ?? null, response_payload: response ?? null,
    http_status: http, success, error_message: success ? null : `[outbox ${status}] ${msg ?? ""}`,
  });
  if (error && error.code !== "23505") console.error("chiron_logs insert", error.message);
}

// ---------- dry run ----------
async function dryRun(sb: SupabaseClient) {
  const { data: rows } = await sb.from("chiron_outbox").select("*").in("status", ["pending", "invalid"]).order("created_at");
  const { data: all } = await sb.from("chiron_outbox").select("ride_id, event_type, status");
  const out: unknown[] = [];
  for (const r of rows ?? []) {
    const base = { outbox_id: r.id, ride_id: r.ride_id, event_type: r.event_type, status: r.status };
    if (await legacySuccess(sb, r)) { out.push({ ...base, action: "legacy_reconcile" }); continue; }
    if (Date.now() > new Date(r.deadline_at).getTime()) { out.push({ ...base, action: "expired" }); continue; }
    if (r.event_type === "aankomst") {
      const v = (all ?? []).find((x) => x.ride_id === r.ride_id && x.event_type === "vertrek");
      if (!v || !FINAL.includes(v.status)) { out.push({ ...base, action: "wacht_op_vertrek" }); continue; }
    }
    if (r.request_body) { out.push({ ...base, action: "would_send", body: r.request_body }); continue; }
    const b = await buildFor(sb, r);
    out.push(b.ok
      ? { ...base, action: "would_send", body: b.body, sources: b.sources }
      : { ...base, action: "invalid", errors: b.errors, sources: b.sources });
  }
  return out;
}

// ---------- worker ----------
async function processRow(sb: SupabaseClient, r: Row) {
  const upd = (patch: Row) => sb.from("chiron_outbox").update(patch).eq("id", r.id);

  // a) legacy reconcile
  const leg = await legacySuccess(sb, r);
  if (leg) {
    await upd({ status: "sent", sent_at: leg.created_at, last_error_code: "LEGACY" });
    return { id: r.id, result: "legacy_reconcile" };
  }
  // b) deadline
  if (Date.now() > new Date(r.deadline_at).getTime()) {
    await upd({ status: "expired", last_error_code: "DEADLINE", last_error_message: "Deadline overschreden vóór verzending" });
    await writeLog(sb, r, "expired", r.payload, null, null, "Deadline overschreden");
    await sendAlarm({ ride_id: r.ride_id, event_type: r.event_type, status: "expired", codes: [], message: "Deadline overschreden vóór verzending", kind: "normal" });
    return { id: r.id, result: "expired" };
  }
  // c) body
  let body: string = r.request_body;
  let payload: unknown = r.payload;
  if (!body) {
    const b = await buildFor(sb, r);
    if (!b.ok) {
      const firstTime = r.last_error_code !== "INVALID";
      const msg = b.errors.join("; ");
      await upd({ status: "invalid", last_error_code: "INVALID", last_error_message: msg, next_attempt_at: new Date(Date.now() + 3600_000).toISOString() });
      if (firstTime) await sendAlarm({ ride_id: r.ride_id, event_type: r.event_type, status: "invalid", codes: [], message: msg, kind: "normal" });
      return { id: r.id, result: "invalid", errors: b.errors };
    }
    body = b.body; payload = b.payload;
    await upd({ payload, request_body: body });
  }

  // d) send (token refresh once on tokenInvalid)
  let attempts = r.attempts ?? 0;
  let cls: Classification;
  let resp: Awaited<ReturnType<typeof postRide>>;
  let forced = false;
  while (true) {
    const tok = await getToken(forced);
    if (!tok.token) {
      resp = { httpStatus: tok.status || null, json: tok.body, networkError: tok.status ? null : "oauth", ms: 0 };
      cls = classifyResponse(resp);
      if (tok.status && cls.outcome !== "config_error" && tok.status < 500) cls = { ...cls, outcome: "config_error", alarm: "config", retryable: false };
    } else {
      resp = await postRide(tok.token, body);
      cls = classifyResponse(resp);
    }
    attempts++;
    // e) audit
    await sb.from("chiron_attempts").insert({
      outbox_id: r.id, ride_id: r.ride_id, event_type: r.event_type, request_payload: payload ?? null,
      response_payload: resp.json ?? null, http_status: resp.httpStatus, error_codes: cls.codes,
      error_message: cls.outcome === "sent" ? null : `${cls.outcome}${resp.networkError ? `: ${String(resp.networkError)}` : ""}`,
      environment: "production", duration_ms: resp.ms,
    });
    if (cls.tokenInvalid && !forced) { forced = true; continue; }
    break;
  }

  // f) state
  const next = decideNextState({ attempts, deadline_at: r.deadline_at }, cls, new Date());
  const msg = cls.outcome === "sent" ? null : JSON.stringify(resp.json).slice(0, 2000);
  await upd({
    status: next.status, sent_at: next.sent_at, attempts,
    next_attempt_at: next.next_attempt_at ?? new Date().toISOString(),
    last_error_code: next.last_error_code, last_http_status: resp.httpStatus, last_error_message: msg,
  });
  // g) legacy log for final states
  if (next.final) await writeLog(sb, r, next.status, payload, resp.json, resp.httpStatus, msg);
  if (next.alarm !== "none") {
    await sendAlarm({ ride_id: r.ride_id, event_type: r.event_type, status: next.status, codes: cls.codes, message: msg ?? cls.outcome, kind: next.alarm });
  }
  return { id: r.id, result: next.status, codes: cls.codes };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const url = Deno.env.get("SUPABASE_URL")!, key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  let reqBody: Row = {};
  try { reqBody = await req.clone().json(); } catch { /* empty body ok */ }

  if (reqBody?.correction) {
    const adminId = await adminUserId(req, url, key);
    if (!adminId) return json({ error: "Unauthorized" }, 401);
    return await handleCorrection(createClient(url, key), adminId, reqBody.correction);
  }

  if (!(await isAuthorized(req, url, key))) return json({ error: "Unauthorized" }, 401);
  const sb = createClient(url, key);

  if (reqBody?.dry_run === true) return json({ dry_run: true, rows: await dryRun(sb) });

  const { data: s, error: sErr } = await sb.from("chiron_settings").select("sender_mode, outbox_environment").eq("id", 1).maybeSingle();
  if (sErr || !s) return json({ error: "chiron_settings niet leesbaar" }, 500);
  if (s.sender_mode !== "outbox") return json({ skipped: "legacy" });
  if (s.outbox_environment !== "production") return json({ error: "outbox vereist production" }, 500);

  const started = Date.now();
  const results: unknown[] = [];
  const { data: rows, error } = await sb.rpc("claim_chiron_outbox", { p_limit: BATCH });
  if (error) return json({ error: error.message }, 500);
  const sorted = [...(rows ?? [])].sort((a: Row, b: Row) => a.created_at.localeCompare(b.created_at));
  for (const r of sorted) {
    if (Date.now() - started > BUDGET_MS) {
      // release unprocessed claims
      await sb.from("chiron_outbox").update({ status: "pending" }).eq("id", r.id).eq("status", "sending");
      continue;
    }
    try { results.push(await processRow(sb, r)); }
    catch (e) {
      console.error("processRow", r.id, e);
      await sb.from("chiron_outbox").update({ status: "pending", last_error_message: String(e).slice(0, 500), next_attempt_at: new Date(Date.now() + 60_000).toISOString() }).eq("id", r.id);
      results.push({ id: r.id, result: "error" });
    }
  }
  return json({ processed: results.length, results });
});
