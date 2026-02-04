import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    
    // Calculate time windows
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in23Hours = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 1 * 60 * 60 * 1000);

    console.log(`Running ride reminders check at ${now.toISOString()}`);

    // Find rides needing 24h reminder (between 23-24 hours from now)
    const { data: rides24h, error: error24h } = await supabase
      .from("rides")
      .select("id, customer_id, customer_email")
      .gte("pickup_time", in23Hours.toISOString())
      .lt("pickup_time", in24Hours.toISOString())
      .in("status", ["pending", "accepted"])
      .not("customer_email", "is", null);

    if (error24h) {
      console.error("Error fetching 24h rides:", error24h);
    }

    // Find rides needing 2h reminder (between 1-2 hours from now)
    const { data: rides2h, error: error2h } = await supabase
      .from("rides")
      .select("id, customer_id, customer_email")
      .gte("pickup_time", in1Hour.toISOString())
      .lt("pickup_time", in2Hours.toISOString())
      .in("status", ["pending", "accepted"])
      .not("customer_email", "is", null);

    if (error2h) {
      console.error("Error fetching 2h rides:", error2h);
    }

    const results = {
      reminders_24h: 0,
      reminders_2h: 0,
      skipped: 0,
      errors: 0,
    };

    // Process 24h reminders
    for (const ride of rides24h || []) {
      // Check if reminder already sent
      const { data: existingLog } = await supabase
        .from("email_logs")
        .select("id")
        .eq("ride_id", ride.id)
        .eq("email_type", "ride_reminder_24h")
        .eq("status", "sent")
        .single();

      if (existingLog) {
        console.log(`24h reminder already sent for ride ${ride.id}`);
        results.skipped++;
        continue;
      }

      // Send reminder
      try {
        const response = await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            type: "ride_reminder_24h",
            ride_id: ride.id,
            user_id: ride.customer_id,
          }),
        });

        if (response.ok) {
          console.log(`24h reminder sent for ride ${ride.id}`);
          results.reminders_24h++;
        } else {
          const error = await response.text();
          console.error(`Failed to send 24h reminder for ride ${ride.id}:`, error);
          results.errors++;
        }
      } catch (err) {
        console.error(`Error sending 24h reminder for ride ${ride.id}:`, err);
        results.errors++;
      }
    }

    // Process 2h reminders
    for (const ride of rides2h || []) {
      // Check if reminder already sent
      const { data: existingLog } = await supabase
        .from("email_logs")
        .select("id")
        .eq("ride_id", ride.id)
        .eq("email_type", "ride_reminder_2h")
        .eq("status", "sent")
        .single();

      if (existingLog) {
        console.log(`2h reminder already sent for ride ${ride.id}`);
        results.skipped++;
        continue;
      }

      // Send reminder
      try {
        const response = await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            type: "ride_reminder_2h",
            ride_id: ride.id,
            user_id: ride.customer_id,
          }),
        });

        if (response.ok) {
          console.log(`2h reminder sent for ride ${ride.id}`);
          results.reminders_2h++;
        } else {
          const error = await response.text();
          console.error(`Failed to send 2h reminder for ride ${ride.id}:`, error);
          results.errors++;
        }
      } catch (err) {
        console.error(`Error sending 2h reminder for ride ${ride.id}:`, err);
        results.errors++;
      }
    }

    console.log("Reminder job completed:", results);

    return new Response(
      JSON.stringify({ success: true, ...results }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in reminder job:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
