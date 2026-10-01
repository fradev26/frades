// Chiron ACCEPTANCE test runner. Talks ONLY to mow-acc. No parameter or setting
// can point this function at production. Writes only to chiron_test_runs.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildChironPayload, buildTreeUnchecked, serializeBody, normalizePlate } from "../_shared/chiron/mapping.ts";
import { classifyResponse } from "../_shared/chiron/classify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-chiron-internal",
};

// Hard-coded acceptance endpoint — deliberately not configurable.
const ACC_BASE = "https://mow-acc.api.vlaanderen.be";
const OAUTH_URL = `${ACC_BASE}/oauth/token`;
const RIDE_URL = `${ACC_BASE}/chiron/taxirit`;

const KORENMARKT = { lat: 51.0547, lng: 3.7206 };
const SINT_PIETERS = { lat: 51.0358, lng: 3.7106 };
const NEW_YORK = { lat: 40.7128, lng: -74.006 };

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function isAuthorized(req: Request, url: string, key: string): Promise<boolean> {
  const internalKey = Deno.env.get("CHIRON_INTERNAL_KEY");
  const header = req.headers.get("x-chiron-internal");
  if (internalKey && internalKey.length >= 32 && header && timingSafeEqual(header, internalKey)) return true;
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  try {
    const admin = createClient(url, key);
    const { data, error } = await admin.auth.getUser(auth.slice(7));
    if (error || !data?.user) return false;
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    return isAdmin === true;
  } catch {
    return false;
  }
}

async function getToken(): Promise<{ token?: string; status: number; body: unknown }> {
  const id = Deno.env.get("CHIRON_ACC_CLIENT_ID")!;
  const secret = Deno.env.get("CHIRON_ACC_CLIENT_SECRET")!;
  const res = await fetch(OAUTH_URL, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials" }).toString(),
  });
  const body = await res.json().catch(() => null);
  return { token: (body as any)?.access_token, status: res.status, body };
}

async function post(token: string, body: string) {
  try {
    const res = await fetch(RIDE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body,
    });
    const text = await res.text();
    let parsed: unknown = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = { raw: text }; }
    return { httpStatus: res.status, json: parsed, networkError: null as unknown };
  } catch (e) {
    return { httpStatus: null, json: { error: String(e) }, networkError: e };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!(await isAuthorized(req, url, key))) return json({ error: "Unauthorized" }, 401);

  const sb = createClient(url, key);
  const kbo = { registratie: Deno.env.get("CHIRON_KBO_NUMMER") ?? "", naam: Deno.env.get("CHIRON_KBO_NAAM") ?? "" };
  if (!kbo.registratie || !kbo.naam || !Deno.env.get("CHIRON_ACC_CLIENT_ID") || !Deno.env.get("CHIRON_ACC_CLIENT_SECRET")) {
    return json({ error: "ACC- of KBO-secrets ontbreken" }, 500);
  }

  const { data: veh } = await sb.from("vehicles").select("license_plate").order("created_at").limit(1).maybeSingle();
  const { data: drv } = await sb.from("drivers").select("license_number").not("license_number", "is", null)
    .neq("license_number", "").order("created_at").limit(1).maybeSingle();
  if (!veh?.license_plate || !drv?.license_number) return json({ error: "Geen voertuig of chauffeur met pasnummer" }, 500);
  const nummerplaat = normalizePlate(veh.license_plate);
  const pas = String(drv.license_number).replace(/[^A-Za-z0-9]/g, "");

  const tok = await getToken();
  if (!tok.token) {
    const c = classifyResponse({ httpStatus: tok.status, json: tok.body });
    return json({ error: "OAuth (acceptatie) mislukt", http_status: tok.status, classification: c, response: tok.body }, 502);
  }

  const run_id = crypto.randomUUID();
  const results: unknown[] = [];
  const now = () => new Date();
  const ago = (min: number) => new Date(Date.now() - min * 60_000);

  async function run(scenario: string, expected: string, body: string | null, buildErrors?: string[]) {
    let http_status: number | null = null, response: unknown = null, outcome: string;
    let classification: unknown = null;
    if (body == null) {
      outcome = "build_failed";
      response = { errors: buildErrors };
    } else {
      const r = await post(tok.token!, body);
      http_status = r.httpStatus;
      response = r.json;
      const c = classifyResponse(r);
      classification = c;
      outcome = c.outcome;
    }
    const matches = expected === "onbekend" ? null : outcome === expected;
    await sb.from("chiron_test_runs").insert({ run_id, scenario, request_body: body, http_status, response, outcome, expected, matches });
    const entry = { scenario, expected, outcome, matches, http_status, request_body: body, response, classification };
    results.push(entry);
    return entry;
  }

  const common = { kbo, nummerplaat, bestuurderspasnummer: pas };

  // S1 — valid ride: vertrek then aankomst
  const rit1 = crypto.randomUUID();
  const s1Start = ago(20), s1End = ago(2);
  const v1 = buildChironPayload({ ...common, event: "vertrek", ritnummer: rit1, broncreatiedatum: now(), started_at: s1Start, vertrek: KORENMARKT });
  await run("S1 vertrek", "sent", v1.ok ? v1.body : null, v1.ok ? undefined : v1.errors);
  const a1 = buildChironPayload({ ...common, event: "aankomst", ritnummer: rit1, broncreatiedatum: now(), started_at: s1Start,
    completed_at: s1End, vertrek: KORENMARKT, aankomst: SINT_PIETERS, afstand_km: 2.4, prijs: 18 });
  await run("S1 aankomst", "sent", a1.ok ? a1.body : null, a1.ok ? undefined : a1.errors);

  // S2 — identical aankomst body again
  await run("S2 duplicaat aankomst", "onbekend", a1.ok ? a1.body : null, a1.ok ? undefined : a1.errors);

  // S3 — same ride, changed price, new broncreatiedatum
  await new Promise((r) => setTimeout(r, 1100));
  const a3 = buildChironPayload({ ...common, event: "aankomst", ritnummer: rit1, broncreatiedatum: now(), started_at: s1Start,
    completed_at: s1End, vertrek: KORENMARKT, aankomst: SINT_PIETERS, afstand_km: 2.4, prijs: 21.5 });
  await run("S3 aankomst prijswijziging", "sent_with_warnings", a3.ok ? a3.body : null, a3.ok ? undefined : a3.errors);

  // S4 — aankomst without prior vertrek
  const a4 = buildChironPayload({ ...common, event: "aankomst", ritnummer: crypto.randomUUID(), broncreatiedatum: now(),
    started_at: ago(20), completed_at: ago(2), vertrek: KORENMARKT, aankomst: SINT_PIETERS, afstand_km: 2.4, prijs: 18 });
  await run("S4 aankomst zonder vertrek", "rejected", a4.ok ? a4.body : null, a4.ok ? undefined : a4.errors);

  // S5–S7 — bypass validation to see Chiron's own answer
  const raw = (i: Parameters<typeof buildTreeUnchecked>[0]) => serializeBody(buildTreeUnchecked(i));
  await run("S5 vertrek 6 dagen oud", "expired", raw({ ...common, event: "vertrek", ritnummer: crypto.randomUUID(),
    broncreatiedatum: now(), started_at: ago(6 * 24 * 60), vertrek: KORENMARKT }));

  const rit6 = crypto.randomUUID();
  await run("S6 aankomst vóór vertrek", "rejected", raw({ ...common, event: "aankomst", ritnummer: rit6, broncreatiedatum: now(),
    started_at: ago(5), completed_at: ago(15), vertrek: KORENMARKT, aankomst: SINT_PIETERS, afstand_km: 2.4, prijs: 18 }));

  await run("S7 vertrek New York", "rejected", raw({ ...common, event: "vertrek", ritnummer: crypto.randomUUID(),
    broncreatiedatum: now(), started_at: ago(5), vertrek: NEW_YORK }));

  return json({ run_id, environment: "acceptance", endpoint: RIDE_URL, results });
});
