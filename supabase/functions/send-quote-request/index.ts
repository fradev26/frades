import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Simple HTML escape to prevent XSS in email templates
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@frades.be";
    const adminEmail = "info@frades.be";

    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const resend = new Resend(resendApiKey);
    const body = await req.json();

    // Input validation and sanitization
    const customerName = ((body.customerName as string) || "").trim().substring(0, 100);
    const customerEmail = ((body.customerEmail as string) || "").trim().substring(0, 255);
    const customerPhone = ((body.customerPhone as string) || "").trim().substring(0, 20);
    const pickupAddress = ((body.pickupAddress as string) || "").trim().substring(0, 300);
    const destinationAddress = ((body.destinationAddress as string) || "").trim().substring(0, 300);
    const date = ((body.date as string) || "").trim().substring(0, 100);
    const time = ((body.time as string) || "").trim().substring(0, 20);
    const passengers = Math.min(Math.max(parseInt(body.passengers) || 1, 1), 50);
    const notes = ((body.notes as string) || "").trim().substring(0, 1000);
    const zoneInfo = body.zoneInfo;
    const routeDistance = typeof body.routeDistance === "number" ? body.routeDistance : null;
    const routeDuration = typeof body.routeDuration === "number" ? body.routeDuration : null;

    // Required field validation
    if (!customerName || !customerEmail) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: name and email" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerEmail)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Escape all user inputs for HTML email
    const safeName = escapeHtml(customerName);
    const safeEmail = escapeHtml(customerEmail);
    const safePhone = escapeHtml(customerPhone);
    const safePickup = escapeHtml(pickupAddress);
    const safeDest = escapeHtml(destinationAddress);
    const safeDate = escapeHtml(date);
    const safeTime = escapeHtml(time);
    const safeNotes = escapeHtml(notes);

    // Prepare zone information for email
    const hubName = escapeHtml(zoneInfo?.hub?.name || "Onbekend");
    const distanceToHub = zoneInfo?.distanceToHub?.toFixed(1) || "N/A";
    const zoneName = escapeHtml(zoneInfo?.zone?.zone_name || "Zone 5+");

    // Send email to admin
    const { error: adminEmailError } = await resend.emails.send({
      from: fromEmail,
      to: adminEmail,
      replyTo: customerEmail,
      subject: `Offerte aanvraag - ${safeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Nieuwe Offerte Aanvraag</h2>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #666;">Klantgegevens</h3>
            <p><strong>Naam:</strong> ${safeName}</p>
            <p><strong>E-mail:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
            <p><strong>Telefoon:</strong> ${safePhone || "Niet opgegeven"}</p>
          </div>

          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #ffc107;">
            <h3 style="margin-top: 0; color: #856404;">Zone Informatie</h3>
            <p><strong>Zone:</strong> ${zoneName}</p>
            <p><strong>Dichtstbijzijnde hub:</strong> ${hubName}</p>
            <p><strong>Afstand tot hub:</strong> ${distanceToHub} km</p>
            <p style="color: #856404; margin-bottom: 0;"><em>Deze locatie valt buiten het standaard servicegebied en vereist een offerte.</em></p>
          </div>

          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #666;">Ritdetails</h3>
            <p><strong>Van:</strong> ${safePickup}</p>
            <p><strong>Naar:</strong> ${safeDest}</p>
            <p><strong>Datum:</strong> ${safeDate}</p>
            <p><strong>Tijd:</strong> ${safeTime}</p>
            <p><strong>Passagiers:</strong> ${passengers}</p>
            ${routeDistance ? `<p><strong>Geschatte afstand:</strong> ${routeDistance} km</p>` : ""}
            ${routeDuration ? `<p><strong>Geschatte duur:</strong> ${routeDuration} min</p>` : ""}
          </div>

          ${safeNotes ? `
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #666;">Extra opmerkingen</h3>
            <p>${safeNotes}</p>
          </div>
          ` : ""}

          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            Dit bericht werd automatisch verzonden via de Swift Ride boekingsmodule.
          </p>
        </div>
      `,
    });

    if (adminEmailError) {
      console.error("Error sending admin email:", adminEmailError);
      throw new Error("Failed to send admin notification");
    }

    // Send confirmation email to customer
    const { error: customerEmailError } = await resend.emails.send({
      from: fromEmail,
      to: customerEmail,
      subject: "Uw offerte aanvraag is ontvangen - Swift Ride",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Bedankt voor uw aanvraag, ${safeName}!</h2>
          
          <p>We hebben uw offerte aanvraag ontvangen voor onderstaande rit:</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Van:</strong> ${safePickup}</p>
            <p><strong>Naar:</strong> ${safeDest}</p>
            <p><strong>Datum:</strong> ${safeDate}</p>
            <p><strong>Tijd:</strong> ${safeTime}</p>
            <p><strong>Passagiers:</strong> ${passengers}</p>
          </div>

          <p>Ons team zal uw aanvraag zo snel mogelijk beoordelen en u contacteren met een passende offerte.</p>

          <p>Heeft u nog vragen? Neem gerust contact met ons op via <a href="mailto:info@frades.be">info@frades.be</a></p>

          <p style="margin-top: 30px;">Met vriendelijke groeten,<br><strong>Het Swift Ride Team</strong></p>
        </div>
      `,
    });

    if (customerEmailError) {
      console.error("Error sending customer confirmation:", customerEmailError);
    }

    return new Response(
      JSON.stringify({ success: true }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );

  } catch (error) {
    console.error("Error in send-quote-request:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});
