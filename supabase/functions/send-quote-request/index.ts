import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@frades.be";
    const adminEmail = "info@frades.be"; // Admin email voor quote requests

    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const resend = new Resend(resendApiKey);

    const {
      customerName,
      customerEmail,
      customerPhone,
      pickupAddress,
      destinationAddress,
      date,
      time,
      passengers,
      notes,
      zoneInfo,
      routeDistance,
      routeDuration,
    } = await req.json();

    // Prepare zone information for email
    const hubName = zoneInfo?.hub?.name || "Onbekend";
    const distanceToHub = zoneInfo?.distanceToHub?.toFixed(1) || "N/A";
    const zoneName = zoneInfo?.zone?.zone_name || "Zone 5+";

    // Send email to admin
    const { error: adminEmailError } = await resend.emails.send({
      from: fromEmail,
      to: adminEmail,
      replyTo: customerEmail,
      subject: `Offerte aanvraag - ${customerName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Nieuwe Offerte Aanvraag</h2>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #666;">Klantgegevens</h3>
            <p><strong>Naam:</strong> ${customerName}</p>
            <p><strong>E-mail:</strong> <a href="mailto:${customerEmail}">${customerEmail}</a></p>
            <p><strong>Telefoon:</strong> ${customerPhone || "Niet opgegeven"}</p>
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
            <p><strong>Van:</strong> ${pickupAddress}</p>
            <p><strong>Naar:</strong> ${destinationAddress}</p>
            <p><strong>Datum:</strong> ${date}</p>
            <p><strong>Tijd:</strong> ${time}</p>
            <p><strong>Passagiers:</strong> ${passengers}</p>
            ${routeDistance ? `<p><strong>Geschatte afstand:</strong> ${routeDistance} km</p>` : ""}
            ${routeDuration ? `<p><strong>Geschatte duur:</strong> ${routeDuration} min</p>` : ""}
          </div>

          ${notes ? `
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #666;">Extra opmerkingen</h3>
            <p>${notes}</p>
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
          <h2 style="color: #333;">Bedankt voor uw aanvraag, ${customerName}!</h2>
          
          <p>We hebben uw offerte aanvraag ontvangen voor onderstaande rit:</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Van:</strong> ${pickupAddress}</p>
            <p><strong>Naar:</strong> ${destinationAddress}</p>
            <p><strong>Datum:</strong> ${date}</p>
            <p><strong>Tijd:</strong> ${time}</p>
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
      // Don't throw - admin email was sent successfully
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
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});