import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type EmailType =
  | "booking_confirmation"
  | "booking_updated"
  | "booking_cancelled"
  | "driver_assigned"
  | "ride_reminder_24h"
  | "ride_reminder_2h"
  | "ride_started"
  | "ride_completed"
  | "payment_received"
  | "wallet_topup";

interface EmailRequest {
  type: EmailType;
  ride_id?: string;
  user_id?: string;
  additional_data?: Record<string, unknown>;
}

interface RideDetails {
  id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  price: number | null;
  status: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  driver_id: string | null;
  vehicle_id: string | null;
}

interface DriverInfo {
  full_name: string | null;
  phone: string | null;
}

interface VehicleInfo {
  model: string;
  brand: string | null;
  license_plate: string;
  color: string | null;
}

interface CustomerProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
}

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString("nl-BE", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const formatTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString("nl-BE", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatPrice = (price: number | null): string => {
  if (price === null) return "Op aanvraag";
  return `€${price.toFixed(2)}`;
};

const generateEmailContent = (
  type: EmailType,
  ride: RideDetails | null,
  customer: CustomerProfile | null,
  driver: DriverInfo | null,
  vehicle: VehicleInfo | null,
  additionalData?: Record<string, unknown>
): { subject: string; html: string } => {
  const customerName = customer?.full_name || ride?.customer_name || "Klant";
  const baseStyles = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    line-height: 1.6;
    color: #333;
  `;

  const headerHtml = `
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 30px; text-align: center;">
      <h1 style="color: #c9a962; margin: 0; font-size: 28px; font-weight: 600;">FRADES</h1>
      <p style="color: #ffffff; margin: 5px 0 0; font-size: 14px;">Premium Chauffeursdiensten</p>
    </div>
  `;

  const footerHtml = `
    <div style="background: #f8f9fa; padding: 25px; text-align: center; border-top: 1px solid #e9ecef;">
      <p style="margin: 0 0 10px; color: #666; font-size: 14px;">
        Vragen? Neem contact op met ons team:
      </p>
      <p style="margin: 0; color: #333; font-size: 14px;">
        📧 <a href="mailto:info@frades.be" style="color: #c9a962;">info@frades.be</a> | 
        📱 <a href="tel:+32495816007" style="color: #c9a962;">+32 495 81 60 07</a>
      </p>
      <p style="margin: 20px 0 0; color: #999; font-size: 12px;">
        © ${new Date().getFullYear()} FRADES. Alle rechten voorbehouden.
      </p>
    </div>
  `;

  const rideDetailsHtml = ride
    ? `
    <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #666;">📍 Ophaallocatie</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${ride.pickup_location}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666;">📍 Bestemming</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${ride.dropoff_location}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666;">📅 Datum</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${formatDate(ride.pickup_time)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666;">🕐 Tijd</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${formatTime(ride.pickup_time)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666;">💰 Prijs</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500; color: #c9a962;">${formatPrice(ride.price)}</td>
        </tr>
      </table>
    </div>
  `
    : "";

  const driverDetailsHtml =
    driver && vehicle
      ? `
    <div style="background: #e8f4e8; border-radius: 8px; padding: 20px; margin: 20px 0;">
      <h3 style="margin: 0 0 15px; color: #2d5a2d;">🚗 Uw Chauffeur</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #666;">Naam</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${driver.full_name || "Wordt toegewezen"}</td>
        </tr>
        ${driver.phone ? `
        <tr>
          <td style="padding: 8px 0; color: #666;">Telefoon</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">
            <a href="tel:${driver.phone}" style="color: #c9a962;">${driver.phone}</a>
          </td>
        </tr>
        ` : ""}
        <tr>
          <td style="padding: 8px 0; color: #666;">Voertuig</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${vehicle.brand || ""} ${vehicle.model}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666;">Kenteken</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${vehicle.license_plate}</td>
        </tr>
        ${vehicle.color ? `
        <tr>
          <td style="padding: 8px 0; color: #666;">Kleur</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 500;">${vehicle.color}</td>
        </tr>
        ` : ""}
      </table>
    </div>
  `
      : "";

  const wrapHtml = (content: string): string => `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; ${baseStyles}">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          ${headerHtml}
          <div style="padding: 30px;">
            ${content}
          </div>
          ${footerHtml}
        </div>
      </body>
    </html>
  `;

  switch (type) {
    case "booking_confirmation":
      return {
        subject: `Bevestiging van uw rit op ${ride ? formatDate(ride.pickup_time) : ""}`,
        html: wrapHtml(`
          <h2 style="color: #1a1a2e; margin: 0 0 20px;">Bedankt voor uw boeking!</h2>
          <p>Beste ${customerName},</p>
          <p>Uw rit is succesvol geboekt. Hieronder vindt u de details:</p>
          ${rideDetailsHtml}
          <p>Uw chauffeur wordt binnenkort toegewezen. U ontvangt hierover een aparte bevestiging.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "booking_updated":
      return {
        subject: "Uw rit is bijgewerkt",
        html: wrapHtml(`
          <h2 style="color: #1a1a2e; margin: 0 0 20px;">Rit Bijgewerkt</h2>
          <p>Beste ${customerName},</p>
          <p>Uw ritgegevens zijn bijgewerkt. Hieronder vindt u de actuele details:</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p>Heeft u vragen over deze wijziging? Neem dan gerust contact met ons op.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "booking_cancelled":
      return {
        subject: "Uw rit is geannuleerd",
        html: wrapHtml(`
          <h2 style="color: #c94444; margin: 0 0 20px;">Rit Geannuleerd</h2>
          <p>Beste ${customerName},</p>
          <p>Uw rit is geannuleerd. De originele ritgegevens waren:</p>
          ${rideDetailsHtml}
          <p>Wilt u een nieuwe rit boeken? Bezoek onze website of neem contact met ons op.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "driver_assigned":
      return {
        subject: "Uw chauffeur is toegewezen",
        html: wrapHtml(`
          <h2 style="color: #2d5a2d; margin: 0 0 20px;">Chauffeur Toegewezen! ✓</h2>
          <p>Beste ${customerName},</p>
          <p>Goed nieuws! Er is een chauffeur toegewezen aan uw rit.</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p>Uw chauffeur zal op de afgesproken tijd aanwezig zijn op de ophaallocatie.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "ride_reminder_24h":
      return {
        subject: "Herinnering: Uw rit is morgen",
        html: wrapHtml(`
          <h2 style="color: #1a1a2e; margin: 0 0 20px;">Herinnering: Rit Morgen 🔔</h2>
          <p>Beste ${customerName},</p>
          <p>Dit is een vriendelijke herinnering dat uw rit morgen gepland staat.</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p>Zorg dat u klaar staat op de ophaallocatie op het afgesproken tijdstip.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "ride_reminder_2h":
      return {
        subject: "Uw chauffeur komt over 2 uur",
        html: wrapHtml(`
          <h2 style="color: #c9a962; margin: 0 0 20px;">Nog 2 uur! ⏰</h2>
          <p>Beste ${customerName},</p>
          <p>Uw chauffeur komt over ongeveer 2 uur. Zorg dat u klaar staat!</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p>Tot zo!</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "ride_started":
      return {
        subject: "Uw chauffeur is onderweg",
        html: wrapHtml(`
          <h2 style="color: #2d5a2d; margin: 0 0 20px;">Rit Gestart 🚗</h2>
          <p>Beste ${customerName},</p>
          <p>Uw rit is nu onderweg. Geniet van de reis!</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "ride_completed":
      return {
        subject: "Bedankt voor uw rit met FRADES",
        html: wrapHtml(`
          <h2 style="color: #2d5a2d; margin: 0 0 20px;">Rit Voltooid ✓</h2>
          <p>Beste ${customerName},</p>
          <p>Bedankt dat u voor FRADES heeft gekozen! Uw rit is succesvol afgerond.</p>
          ${rideDetailsHtml}
          <div style="background: #f0f7ff; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
            <p style="margin: 0 0 10px; color: #666;">Tevreden over onze service?</p>
            <p style="margin: 0; font-size: 24px;">⭐⭐⭐⭐⭐</p>
            <p style="margin: 10px 0 0; color: #666; font-size: 14px;">
              Deel uw ervaring door te reageren op deze e-mail.
            </p>
          </div>
          <p>We hopen u snel weer te mogen verwelkomen!</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "payment_received":
      return {
        subject: "Betaling ontvangen",
        html: wrapHtml(`
          <h2 style="color: #2d5a2d; margin: 0 0 20px;">Betaling Ontvangen ✓</h2>
          <p>Beste ${customerName},</p>
          <p>Wij hebben uw betaling in goede orde ontvangen.</p>
          ${rideDetailsHtml}
          <div style="background: #e8f4e8; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
            <p style="margin: 0; color: #2d5a2d; font-size: 18px; font-weight: 600;">
              Betaald: ${ride ? formatPrice(ride.price) : additionalData?.amount ? `€${Number(additionalData.amount).toFixed(2)}` : ""}
            </p>
          </div>
          <p>Bedankt voor uw betaling!</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    case "wallet_topup":
      return {
        subject: "Wallet opgewaardeerd",
        html: wrapHtml(`
          <h2 style="color: #2d5a2d; margin: 0 0 20px;">Wallet Opgewaardeerd ✓</h2>
          <p>Beste ${customerName},</p>
          <p>Uw wallet is succesvol opgewaardeerd.</p>
          <div style="background: #e8f4e8; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
            <p style="margin: 0 0 10px; color: #666;">Toegevoegd bedrag:</p>
            <p style="margin: 0; color: #2d5a2d; font-size: 28px; font-weight: 600;">
              €${additionalData?.amount ? Number(additionalData.amount).toFixed(2) : "0.00"}
            </p>
          </div>
          <p>U kunt dit tegoed gebruiken voor uw volgende ritten.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };

    default:
      return {
        subject: "FRADES Notificatie",
        html: wrapHtml(`
          <p>Beste ${customerName},</p>
          <p>U heeft een nieuwe notificatie van FRADES.</p>
          <p style="margin-top: 30px;">Met vriendelijke groet,<br><strong>Het FRADES Team</strong></p>
        `),
      };
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "FRADES <noreply@frades.be>";

    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY not configured");
    }

    const resend = new Resend(resendApiKey);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { type, ride_id, user_id, additional_data }: EmailRequest = await req.json();

    console.log(`Processing email request: type=${type}, ride_id=${ride_id}, user_id=${user_id}`);

    if (!type) {
      throw new Error("Email type is required");
    }

    let ride: RideDetails | null = null;
    let customer: CustomerProfile | null = null;
    let driver: DriverInfo | null = null;
    let vehicle: VehicleInfo | null = null;
    let recipientEmail: string | null = null;

    // Fetch ride details if ride_id provided
    if (ride_id) {
      const { data: rideData, error: rideError } = await supabase
        .from("rides")
        .select("*")
        .eq("id", ride_id)
        .single();

      if (rideError) {
        console.error("Error fetching ride:", rideError);
      } else if (rideData) {
        ride = rideData;

        // Set recipient email from ride
        recipientEmail = rideData.customer_email;

        // If customer_id exists, fetch full profile
        if (rideData.customer_id) {
          const { data: customerData } = await supabase
            .from("profiles")
            .select("id, email, full_name, phone")
            .eq("id", rideData.customer_id)
            .single();

          if (customerData) {
            customer = customerData;
            recipientEmail = customer.email;
          }
        }

        // Fetch driver info if assigned
        if (rideData.driver_id) {
          const { data: driverData } = await supabase
            .from("drivers")
            .select("profile:profiles!drivers_profile_id_fkey(full_name, phone)")
            .eq("id", rideData.driver_id)
            .single();

          if (driverData?.profile) {
            const profile = driverData.profile as unknown as { full_name: string | null; phone: string | null };
            driver = {
              full_name: profile.full_name,
              phone: profile.phone,
            };
          }
        }

        // Fetch vehicle info if assigned
        if (rideData.vehicle_id) {
          const { data: vehicleData } = await supabase
            .from("vehicles")
            .select("model, brand, license_plate, color")
            .eq("id", rideData.vehicle_id)
            .single();

          if (vehicleData) {
            vehicle = vehicleData;
          }
        }
      }
    }

    // If user_id provided but no customer yet, fetch profile
    if (user_id && !customer) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, email, full_name, phone")
        .eq("id", user_id)
        .single();

      if (profileData) {
        customer = profileData;
        recipientEmail = customer.email;
      }
    }

    if (!recipientEmail) {
      throw new Error("No recipient email found");
    }

    // Generate email content
    const { subject, html } = generateEmailContent(
      type,
      ride,
      customer,
      driver,
      vehicle,
      additional_data
    );

    // Send email via Resend
    const { data: emailData, error: emailError } = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject,
      html,
    });

    if (emailError) {
      console.error("Resend error:", emailError);

      // Log failed email
      await supabase.from("email_logs").insert({
        user_id: customer?.id || null,
        ride_id: ride?.id || null,
        email_type: type,
        recipient_email: recipientEmail,
        subject,
        status: "failed",
        error_message: emailError.message,
      });

      throw new Error(`Failed to send email: ${emailError.message}`);
    }

    console.log(`Email sent successfully: ${emailData?.id}`);

    // Log successful email
    await supabase.from("email_logs").insert({
      user_id: customer?.id || null,
      ride_id: ride?.id || null,
      email_type: type,
      recipient_email: recipientEmail,
      subject,
      status: "sent",
      resend_id: emailData?.id,
    });

    return new Response(
      JSON.stringify({ success: true, email_id: emailData?.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error sending email:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
