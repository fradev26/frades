// Copies paid APEX Tracker invoices (excl. BTW) into monthly_external_revenue. Called hourly by cron (x-sync-key)
// and by an admin from the APEX tab. Tracker revenue up to October 2026 was entered by hand as external
// revenue, so SYNC_FROM must stay at November 2026 or those months are counted twice.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SYNC_FROM = "2026-11-01";
const TRACKER_URL = "https://sbehsnndszeamowstrya.supabase.co";
const TRACKER_PUBLISHABLE_KEY = "sb_publishable_WYsSHbg-M_kZRKnH7pw_2w_vd8T4sOT";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: row, error: secretError } = await admin.from("integration_secrets").select("secret").eq("name", "apex_tracker_revenue").single();
  if (secretError) return json({ error: "Koppeling niet ingesteld" }, 500);

  if (req.headers.get("x-sync-key") !== row.secret) {
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: "Niet aangemeld" }, 401);
    const { data: role } = await admin.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!role) return json({ error: "Geen toegang" }, 403);
  }

  try {
    const res = await fetch(`${TRACKER_URL}/rest/v1/rpc/export_revenue_lines`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: TRACKER_PUBLISHABLE_KEY },
      body: JSON.stringify({ p_key: row.secret, p_from: SYNC_FROM }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Tracker antwoordde ${res.status}`);
    const lines = await res.json();
    const { data: count, error } = await admin.rpc("replace_tracker_revenue", { p_from: SYNC_FROM, p_lines: lines });
    if (error) throw new Error(error.message);
    return json({ ok: true, count });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[SYNC-TRACKER-REVENUE]", message);
    // Keep the lines of the last good run; only record the failure.
    await admin.from("revenue_syncs").update({ last_attempt_at: new Date().toISOString(), last_error: message }).eq("source", "apex_tracker");
    return json({ error: message }, 502);
  }
});
