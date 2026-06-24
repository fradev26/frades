import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "taxi@frades.be";
    
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const today = new Date().toISOString().split("T")[0];

    // 1. Auto-mark overdue invoices
    const { data: overdueInvoices, error: overdueError } = await supabase
      .from("invoices")
      .update({ status: "overdue" })
      .eq("status", "pending")
      .lt("due_date", today)
      .select("id, invoice_number, user_id, total_amount, due_date");

    if (overdueError) {
      console.error("Error marking overdue:", overdueError);
    }

    console.log(`Marked ${overdueInvoices?.length || 0} invoices as overdue`);

    // 2. Send reminder emails for overdue invoices
    let emailsSent = 0;
    if (resendApiKey && overdueInvoices && overdueInvoices.length > 0) {
      const resend = new Resend(resendApiKey);

      for (const inv of overdueInvoices) {
        // Get customer profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("email, full_name, company_name")
          .eq("id", inv.user_id)
          .single();

        if (!profile?.email) continue;

        // Check if reminder already sent today
        const { data: existingLog } = await supabase
          .from("email_logs")
          .select("id")
          .eq("email_type", "invoice_overdue")
          .eq("recipient_email", profile.email)
          .gte("sent_at", today)
          .maybeSingle();

        if (existingLog) continue;

        const customerName = profile.company_name || profile.full_name || "Klant";

        try {
          await resend.emails.send({
            from: `Frades Chauffeurs Service <${fromEmail}>`,
            to: profile.email,
            subject: `Herinnering: Factuur ${inv.invoice_number} is vervallen`,
            html: `
              <!DOCTYPE html>
              <html>
              <body style="font-family: 'Inter', sans-serif; margin: 0; padding: 20px; background: #f7f8fa;">
                <div style="max-width: 580px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <div style="background: #000; padding: 32px 24px;">
                    <h1 style="color: #fff; margin: 0; font-size: 24px; font-weight: 700;">FRADES</h1>
                    <p style="color: rgba(255,255,255,0.7); margin: 4px 0 0; font-size: 13px;">Your ride, done right.</p>
                  </div>
                  <div style="padding: 32px 24px;">
                    <h2 style="color: #e53e3e; margin: 0 0 24px; font-size: 22px;">⚠️ Betalingsherinnering</h2>
                    <p style="color: #4a5568; font-size: 15px;">Beste ${customerName},</p>
                    <p style="color: #4a5568; font-size: 15px;">Wij willen u eraan herinneren dat factuur <strong>${inv.invoice_number}</strong> ter waarde van <strong>€${Number(inv.total_amount).toFixed(2)}</strong> vervallen is sinds ${new Date(inv.due_date).toLocaleDateString("nl-BE")}.</p>
                    <div style="background: #fef2f2; border-radius: 8px; padding: 20px; margin: 24px 0; border: 1px solid #fecaca;">
                      <p style="margin: 0; color: #991b1b; font-size: 15px; font-weight: 500;">Gelieve het openstaande bedrag zo snel mogelijk over te maken.</p>
                    </div>
                    <p style="color: #4a5568; font-size: 15px;">Bij vragen kunt u ons bereiken via taxi@frades.be of +32 495 81 60 07.</p>
                    <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong>Het Frades Chauffeurs Service Team</strong></p>
                  </div>
                  <div style="background: #f7f8fa; padding: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="margin: 0; color: #718096; font-size: 12px;">© ${new Date().getFullYear()} Frades BV · BTW BE1022.876.282</p>
                  </div>
                </div>
              </body>
              </html>
            `,
          });

          // Log the email
          await supabase.from("email_logs").insert({
            email_type: "invoice_overdue",
            recipient_email: profile.email,
            user_id: inv.user_id,
            subject: `Herinnering: Factuur ${inv.invoice_number} is vervallen`,
            status: "sent",
          });

          emailsSent++;
        } catch (emailErr) {
          console.error(`Error sending overdue email for ${inv.invoice_number}:`, emailErr);
        }
      }
    }

    // 3. Send weekly summary to business customers (only on Mondays)
    const dayOfWeek = new Date().getDay();
    let weeklySummariesSent = 0;

    if (dayOfWeek === 1 && resendApiKey) {
      const resend = new Resend(resendApiKey);
      
      // Get business customers with rides this week
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 7);
      
      const { data: businessCustomers } = await supabase
        .from("profiles")
        .select("id, email, full_name, company_name")
        .eq("is_business_account", true);

      for (const customer of businessCustomers || []) {
        const { data: weekRides } = await supabase
          .from("rides")
          .select("price, ride_type, status")
          .eq("customer_id", customer.id)
          .eq("payment_method", "invoice")
          .gte("pickup_time", weekStart.toISOString())
          .in("status", ["completed", "pending", "accepted", "in_progress"]);

        if (!weekRides || weekRides.length === 0) continue;

        const total = weekRides.reduce((s, r) => s + (r.price || 0), 0);
        const completed = weekRides.filter(r => r.status === "completed").length;

        try {
          await resend.emails.send({
            from: `Frades Chauffeurs Service <${fromEmail}>`,
            to: customer.email,
            subject: "Wekelijks overzicht — Frades Chauffeurs Service",
            html: `
              <!DOCTYPE html>
              <html>
              <body style="font-family: 'Inter', sans-serif; margin: 0; padding: 20px; background: #f7f8fa;">
                <div style="max-width: 580px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <div style="background: #000; padding: 32px 24px;">
                    <h1 style="color: #fff; margin: 0; font-size: 24px; font-weight: 700;">FRADES</h1>
                  </div>
                  <div style="padding: 32px 24px;">
                    <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px;">📊 Wekelijks Overzicht</h2>
                    <p style="color: #4a5568; font-size: 15px;">Beste ${customer.company_name || customer.full_name},</p>
                    <p style="color: #4a5568; font-size: 15px;">Hier is uw overzicht van de afgelopen week:</p>
                    <div style="background: #f7f8fa; border-radius: 8px; padding: 24px; margin: 24px 0; border: 1px solid #e2e8f0;">
                      <table style="width: 100%;">
                        <tr><td style="padding: 8px 0; color: #718096;">Totaal ritten</td><td style="text-align: right; font-weight: 600;">${weekRides.length}</td></tr>
                        <tr><td style="padding: 8px 0; color: #718096;">Voltooid</td><td style="text-align: right; font-weight: 600;">${completed}</td></tr>
                        <tr><td style="padding: 8px 0; color: #718096; border-top: 1px solid #e2e8f0; padding-top: 12px;">Totaal bedrag</td><td style="text-align: right; font-weight: 700; font-size: 18px; border-top: 1px solid #e2e8f0; padding-top: 12px;">€${total.toFixed(2)}</td></tr>
                      </table>
                    </div>
                    <p style="color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong>Het Frades Chauffeurs Service Team</strong></p>
                  </div>
                </div>
              </body>
              </html>
            `,
          });
          weeklySummariesSent++;
        } catch (err) {
          console.error(`Error sending weekly summary to ${customer.email}:`, err);
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        overdueMarked: overdueInvoices?.length || 0, 
        emailsSent,
        weeklySummariesSent,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
