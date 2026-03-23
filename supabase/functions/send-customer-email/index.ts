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
  | "refund_processed"
  | "driver_assigned"
  | "ride_reminder_24h"
  | "ride_reminder_2h"
  | "ride_started"
  | "ride_completed"
  | "rating_request"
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
  access_token: string | null;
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
    timeZone: "Europe/Brussels",
  });
};

const formatTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString("nl-BE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Brussels",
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
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    color: #2d3748;
  `;

  // FRADES brand colors matching website
  const brandColors = {
    background: "#ffffff",
    foreground: "#1a202c",
    primary: "#000000",
    secondary: "#f7f8fa",
    muted: "#718096",
    border: "#e2e8f0",
    accent: "#000000",
    success: "#38a169",
    destructive: "#e53e3e",
  };

  const headerHtml = `
    <div style="background: ${brandColors.primary}; padding: 32px 24px; text-align: left;">
      <table style="width: 100%;">
        <tr>
          <td>
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">FRADES</h1>
            <p style="color: rgba(255,255,255,0.7); margin: 4px 0 0; font-size: 13px; font-weight: 400;">Your ride, done right.</p>
          </td>
        </tr>
      </table>
    </div>
  `;

  const footerHtml = `
    <div style="background: ${brandColors.secondary}; padding: 32px 24px; border-top: 1px solid ${brandColors.border};">
      <table style="width: 100%;">
        <tr>
          <td style="text-align: left;">
            <p style="margin: 0 0 16px; color: ${brandColors.muted}; font-size: 14px; font-weight: 500;">
              Vragen? Neem contact met ons op:
            </p>
            <p style="margin: 0 0 8px; color: ${brandColors.foreground}; font-size: 14px;">
              ✉️ <a href="mailto:info@frades.be" style="color: ${brandColors.foreground}; text-decoration: none;">info@frades.be</a>
            </p>
            <p style="margin: 0; color: ${brandColors.foreground}; font-size: 14px;">
              📞 <a href="tel:+32495816007" style="color: ${brandColors.foreground}; text-decoration: none;">+32 495 81 60 07</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding-top: 24px; border-top: 1px solid ${brandColors.border}; margin-top: 24px;">
            <p style="margin: 0; color: ${brandColors.muted}; font-size: 12px;">
              © ${new Date().getFullYear()} Frades BV · Eedstraat 42a, 9052 Zwijnaarde · BTW BE1022.876.282
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;

  const rideDetailsHtml = ride
    ? `
    <div style="background: ${brandColors.secondary}; border-radius: 8px; padding: 24px; margin: 24px 0; border: 1px solid ${brandColors.border};">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 12px 0; color: ${brandColors.muted}; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">📍 Ophaallocatie</td>
          <td style="padding: 12px 0; text-align: right; font-weight: 500; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">${ride.pickup_location}</td>
        </tr>
        <tr>
          <td style="padding: 12px 0; color: ${brandColors.muted}; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">📍 Bestemming</td>
          <td style="padding: 12px 0; text-align: right; font-weight: 500; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">${ride.dropoff_location}</td>
        </tr>
        <tr>
          <td style="padding: 12px 0; color: ${brandColors.muted}; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">📅 Datum</td>
          <td style="padding: 12px 0; text-align: right; font-weight: 500; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">${formatDate(ride.pickup_time)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 0; color: ${brandColors.muted}; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">🕐 Tijd</td>
          <td style="padding: 12px 0; text-align: right; font-weight: 500; font-size: 14px; border-bottom: 1px solid ${brandColors.border};">${formatTime(ride.pickup_time)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 0; color: ${brandColors.muted}; font-size: 14px;">💰 Prijs</td>
          <td style="padding: 12px 0; text-align: right; font-weight: 600; font-size: 16px; color: ${brandColors.foreground};">${formatPrice(ride.price)}</td>
        </tr>
      </table>
    </div>
  `
    : "";

  const driverDetailsHtml =
    driver && vehicle
      ? `
    <div style="background: #f0fdf4; border-radius: 8px; padding: 24px; margin: 24px 0; border: 1px solid #bbf7d0;">
      <h3 style="margin: 0 0 16px; color: #166534; font-size: 16px; font-weight: 600;">🚗 Uw Chauffeur</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 10px 0; color: ${brandColors.muted}; font-size: 14px;">Naam</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 500; font-size: 14px;">${driver.full_name || "Wordt toegewezen"}</td>
        </tr>
        ${driver.phone ? `
        <tr>
          <td style="padding: 10px 0; color: ${brandColors.muted}; font-size: 14px;">Telefoon</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 500; font-size: 14px;">
            <a href="tel:${driver.phone}" style="color: ${brandColors.foreground}; text-decoration: none;">${driver.phone}</a>
          </td>
        </tr>
        ` : ""}
        <tr>
          <td style="padding: 10px 0; color: ${brandColors.muted}; font-size: 14px;">Voertuig</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 500; font-size: 14px;">${vehicle.brand || ""} ${vehicle.model}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; color: ${brandColors.muted}; font-size: 14px;">Kenteken</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 500; font-size: 14px;">${vehicle.license_plate}</td>
        </tr>
        ${vehicle.color ? `
        <tr>
          <td style="padding: 10px 0; color: ${brandColors.muted}; font-size: 14px;">Kleur</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 500; font-size: 14px;">${vehicle.color}</td>
        </tr>
        ` : ""}
      </table>
    </div>
  `
      : "";

  // Generate manage ride URL
  const manageUrl = ride?.access_token 
    ? `https://frades.be/manage/${ride.access_token}`
    : null;

  const manageRideButtonHtml = manageUrl ? `
    <div style="background: #f7f8fa; border-radius: 12px; padding: 32px; margin: 32px 0; text-align: center; border: 1px solid #e2e8f0;">
      <p style="margin: 0 0 8px; color: #1a202c; font-size: 16px; font-weight: 600;">🔗 Uw Rit Beheren</p>
      <p style="margin: 0 0 24px; color: #718096; font-size: 14px;">Wijzig datum, tijd of locatie - of annuleer kosteloos tot 24 uur voor vertrek.</p>
      <a href="${manageUrl}" style="display: inline-block; background: #000000; color: #ffffff; padding: 16px 48px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
        Rit Bekijken & Beheren
      </a>
    </div>
  ` : "";

  // Account activation section for new users
  const isNewAccount = additionalData?.is_new_account === true;
  const accountActivationHtml = isNewAccount ? `
    <div style="background: #eff6ff; border-radius: 12px; padding: 32px; margin: 32px 0; text-align: center; border: 1px solid #bfdbfe;">
      <p style="margin: 0 0 8px; color: #1e40af; font-size: 16px; font-weight: 600;">🔐 Nieuw: Uw Account is Aangemaakt!</p>
      <p style="margin: 0 0 16px; color: #3b82f6; font-size: 14px;">We hebben een account voor u aangemaakt met dit emailadres.</p>
      <p style="margin: 0 0 24px; color: #64748b; font-size: 14px;">Activeer uw account om:</p>
      <ul style="text-align: left; max-width: 280px; margin: 0 auto 24px; color: #64748b; font-size: 14px; padding-left: 20px;">
        <li style="margin-bottom: 8px;">Al uw ritten te bekijken op één plek</li>
        <li style="margin-bottom: 8px;">Voorkeuren en favoriete locaties op te slaan</li>
        <li>Sneller te boeken met opgeslagen gegevens</li>
      </ul>
      <a href="https://frades.be/auth" style="display: inline-block; background: #1e40af; color: #ffffff; padding: 14px 40px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">
        🔑 Account Activeren
      </a>
      <p style="margin: 16px 0 0; color: #94a3b8; font-size: 12px;">U ontvangt apart een email om uw wachtwoord in te stellen.</p>
    </div>
  ` : "";

  const wrapHtml = (content: string): string => `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
      </head>
      <body style="margin: 0; padding: 20px; background: #f7f8fa; ${baseStyles}">
        <div style="max-width: 580px; margin: 0 auto; background: ${brandColors.background}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);">
          ${headerHtml}
          <div style="padding: 32px 24px;">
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
          <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Bedankt voor uw boeking!</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw rit is succesvol geboekt en bevestigd. Hieronder vindt u de details:</p>
          ${rideDetailsHtml}
          ${manageRideButtonHtml}
          ${accountActivationHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Zorg ervoor dat u op het afgesproken tijdstip klaarstaat op de ophaallocatie.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "booking_updated":
      return {
        subject: "Uw rit is bijgewerkt",
        html: wrapHtml(`
          <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Rit Bijgewerkt</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw ritgegevens zijn bijgewerkt. Hieronder vindt u de actuele details:</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          ${manageRideButtonHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Heeft u vragen over deze wijziging? Neem dan gerust contact met ons op.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "booking_cancelled":
      return {
        subject: "Uw rit is geannuleerd",
        html: wrapHtml(`
          <h2 style="color: #e53e3e; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Rit Geannuleerd</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw rit is geannuleerd. De originele ritgegevens waren:</p>
          ${rideDetailsHtml}
          <div style="background: #fef2f2; border-radius: 8px; padding: 24px; margin: 24px 0; text-align: center; border: 1px solid #fecaca;">
            <p style="margin: 0; color: #991b1b; font-size: 15px; font-weight: 500;">
              Indien van toepassing ontvangt u een terugbetaling binnen 5-10 werkdagen.
            </p>
          </div>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Wilt u een nieuwe rit boeken? Bezoek onze website of neem contact met ons op.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "refund_processed":
      const stripeRefundAmount = additionalData?.stripe_refund_amount ? Number(additionalData.stripe_refund_amount) : 0;
      const walletRefundAmount = additionalData?.wallet_refund_amount ? Number(additionalData.wallet_refund_amount) : 0;
      const totalRefund = stripeRefundAmount + walletRefundAmount;
      
      return {
        subject: "Uw terugbetaling is verwerkt",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Terugbetaling Verwerkt ✓</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Goed nieuws! Uw terugbetaling voor de geannuleerde rit is verwerkt.</p>
          
          ${rideDetailsHtml}
          
          <div style="background: #f0fdf4; border-radius: 12px; padding: 32px; margin: 24px 0; border: 1px solid #bbf7d0;">
            <h3 style="margin: 0 0 20px; color: #166534; font-size: 18px; font-weight: 600; text-align: center;">💰 Terugbetaling Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              ${stripeRefundAmount > 0 ? `
              <tr>
                <td style="padding: 12px 0; color: #4a5568; font-size: 14px; border-bottom: 1px solid #bbf7d0;">Via originele betaalmethode</td>
                <td style="padding: 12px 0; text-align: right; font-weight: 600; font-size: 16px; color: #166534; border-bottom: 1px solid #bbf7d0;">€${stripeRefundAmount.toFixed(2)}</td>
              </tr>
              ` : ""}
              ${walletRefundAmount > 0 ? `
              <tr>
                <td style="padding: 12px 0; color: #4a5568; font-size: 14px; border-bottom: 1px solid #bbf7d0;">Terug naar wallet</td>
                <td style="padding: 12px 0; text-align: right; font-weight: 600; font-size: 16px; color: #166534; border-bottom: 1px solid #bbf7d0;">€${walletRefundAmount.toFixed(2)}</td>
              </tr>
              ` : ""}
              <tr>
                <td style="padding: 16px 0; color: #1a202c; font-size: 16px; font-weight: 600;">Totaal terugbetaald</td>
                <td style="padding: 16px 0; text-align: right; font-weight: 700; font-size: 24px; color: #166534;">€${totalRefund.toFixed(2)}</td>
              </tr>
            </table>
          </div>
          
          ${stripeRefundAmount > 0 ? `
          <div style="background: #eff6ff; border-radius: 8px; padding: 20px; margin: 24px 0; border: 1px solid #bfdbfe;">
            <p style="margin: 0; color: #1e40af; font-size: 14px;">
              <strong>ℹ️ Let op:</strong> De terugbetaling via uw originele betaalmethode kan 5-10 werkdagen duren voordat deze op uw rekening staat.
            </p>
          </div>
          ` : ""}
          
          ${walletRefundAmount > 0 ? `
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw wallet-tegoed is direct bijgewerkt en beschikbaar voor uw volgende boeking.</p>
          ` : ""}
          
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Wilt u een nieuwe rit boeken? Bezoek onze website of neem contact met ons op.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "driver_assigned":
      return {
        subject: "Uw chauffeur is toegewezen",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Chauffeur Toegewezen ✓</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Goed nieuws! Er is een chauffeur toegewezen aan uw rit.</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          ${manageRideButtonHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw chauffeur zal op de afgesproken tijd aanwezig zijn op de ophaallocatie.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "ride_reminder_24h":
      return {
        subject: "Herinnering: Uw rit is morgen",
        html: wrapHtml(`
          <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Herinnering: Rit Morgen 🔔</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Dit is een vriendelijke herinnering dat uw rit morgen gepland staat.</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          ${manageRideButtonHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Zorg dat u klaar staat op de ophaallocatie op het afgesproken tijdstip.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "ride_reminder_2h":
      return {
        subject: "Uw chauffeur komt over 2 uur",
        html: wrapHtml(`
          <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Nog 2 uur! ⏰</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw chauffeur komt over ongeveer 2 uur. Zorg dat u klaar staat!</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Tot zo!</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "ride_started":
      return {
        subject: "Uw chauffeur is onderweg",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Rit Gestart 🚗</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw rit is nu onderweg. Geniet van de reis!</p>
          ${rideDetailsHtml}
          ${driverDetailsHtml}
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "ride_completed":
      return {
        subject: "Bedankt voor uw rit met Frades Chauffeurs Service",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Rit Voltooid ✓</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Bedankt dat u voor Frades Chauffeurs Service heeft gekozen! Uw rit is succesvol afgerond.</p>
          ${rideDetailsHtml}
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">We hopen u snel weer te mogen verwelkomen!</p>
          <div style="margin: 32px 0; text-align: center;">
            <p style="margin: 0 0 12px; color: #718096; font-size: 14px;">Tevreden over uw rit? Deel uw ervaring!</p>
            <a href="https://g.page/r/CSxfshTVSXXFECA/review" style="display: inline-block; color: #000000; font-size: 14px; font-weight: 500; text-decoration: underline;">
              ⭐ Schrijf een Google Review
            </a>
          </div>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "rating_request":
      const ratingUrl = `https://frades.be/rate/${ride?.id || ""}`;
      return {
        subject: "Hoe was uw rit? Deel uw ervaring",
        html: wrapHtml(`
          <h2 style="color: #1a202c; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Hoe was uw rit?</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Bedankt dat u met Frades Chauffeurs Service heeft gereisd! We horen graag hoe uw ervaring was.</p>
          ${rideDetailsHtml}
          <div style="background: #f7f8fa; border-radius: 12px; padding: 32px; margin: 32px 0; text-align: center; border: 1px solid #e2e8f0;">
            <p style="margin: 0 0 16px; color: #1a202c; font-size: 18px; font-weight: 600;">Uw mening telt!</p>
            <p style="margin: 0 0 24px; color: #718096; font-size: 14px;">Het duurt minder dan 30 seconden</p>
            <a href="${ratingUrl}" style="display: inline-block; background: #000000; color: #ffffff; padding: 16px 48px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
              ⭐ Beoordeel Uw Rit
            </a>
          </div>
          <div style="margin: 24px 0; text-align: center;">
            <p style="margin: 0 0 8px; color: #718096; font-size: 13px;">Of deel uw ervaring direct op Google</p>
            <a href="https://g.page/r/CSxfshTVSXXFECA/review" style="display: inline-block; background: #ffffff; color: #000000; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 14px; border: 1px solid #e2e8f0;">
              Schrijf een Google Review →
            </a>
          </div>
          <p style="color: #718096; margin: 0; font-size: 13px; text-align: center;">Uw feedback helpt ons onze service te verbeteren voor u en andere klanten.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "payment_received":
      return {
        subject: "Betaling ontvangen",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Betaling Ontvangen ✓</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Wij hebben uw betaling in goede orde ontvangen.</p>
          ${rideDetailsHtml}
          <div style="background: #f0fdf4; border-radius: 8px; padding: 24px; margin: 24px 0; text-align: center; border: 1px solid #bbf7d0;">
            <p style="margin: 0; color: #166534; font-size: 20px; font-weight: 600;">
              Betaald: ${ride ? formatPrice(ride.price) : additionalData?.amount ? `€${Number(additionalData.amount).toFixed(2)}` : ""}
            </p>
          </div>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Bedankt voor uw betaling!</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    case "wallet_topup":
      return {
        subject: "Wallet opgewaardeerd",
        html: wrapHtml(`
          <h2 style="color: #38a169; margin: 0 0 24px; font-size: 22px; font-weight: 600;">Wallet Opgewaardeerd ✓</h2>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Uw wallet is succesvol opgewaardeerd.</p>
          <div style="background: #f0fdf4; border-radius: 8px; padding: 24px; margin: 24px 0; text-align: center; border: 1px solid #bbf7d0;">
            <p style="margin: 0 0 8px; color: #718096; font-size: 14px;">Toegevoegd bedrag:</p>
            <p style="margin: 0; color: #166534; font-size: 32px; font-weight: 700;">
              €${additionalData?.amount ? Number(additionalData.amount).toFixed(2) : "0.00"}
            </p>
          </div>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">U kunt dit tegoed gebruiken voor uw volgende ritten.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
        `),
      };

    default:
      return {
        subject: "Frades Chauffeurs Service Notificatie",
        html: wrapHtml(`
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">Beste ${customerName},</p>
          <p style="color: #4a5568; margin: 0 0 16px; font-size: 15px;">U heeft een nieuwe notificatie van Frades Chauffeurs Service.</p>
          <p style="margin-top: 32px; color: #4a5568; font-size: 15px;">Met vriendelijke groet,<br><strong style="color: #1a202c;">Het Frades Chauffeurs Service Team</strong></p>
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
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "Frades Chauffeurs Service <noreply@frades.be>";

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

    // === INTERNAL NOTIFICATION: send INDEPENDENTLY of customer email ===
    // This runs for booking_confirmation regardless of whether the customer email succeeds
    if (type === "booking_confirmation" && ride) {
      try {
        const internalSubject = `🆕 Nieuwe boeking: ${ride.pickup_location} → ${ride.dropoff_location}`;
        const customerName = customer?.full_name || ride.customer_name || "Onbekend";
        const customerEmailAddr = customer?.email || ride.customer_email || "Onbekend";
        const customerPhone = customer?.phone || ride.customer_phone || "Niet opgegeven";
        
        const internalHtml = `
          <!DOCTYPE html>
          <html>
          <body style="font-family: Arial, sans-serif; color: #333; padding: 20px;">
            <h2 style="color: #000;">🚗 Nieuwe Rit Geboekt</h2>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Klant</td><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">${customerName}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Email</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${customerEmailAddr}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Telefoon</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${customerPhone}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Ophalen</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${ride.pickup_location}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Bestemming</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${ride.dropoff_location}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Datum & Tijd</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${formatDate(ride.pickup_time)} om ${formatTime(ride.pickup_time)}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #888;">Prijs</td><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">${formatPrice(ride.price)}</td></tr>
              <tr><td style="padding: 8px; color: #888;">Status</td><td style="padding: 8px; font-weight: 600;">${ride.status}</td></tr>
            </table>
            <p style="color: #888; font-size: 12px;">Dit is een automatische notificatie van het Frades Chauffeurs Service boekingssysteem.</p>
          </body>
          </html>
        `;

        const { data: internalEmailData, error: internalEmailError } = await resend.emails.send({
          from: fromEmail,
          to: ["ritten@frades.be"],
          subject: internalSubject,
          html: internalHtml,
        });

        if (internalEmailError) {
          console.error("Failed to send internal notification:", internalEmailError);
          await supabase.from("email_logs").insert({
            ride_id: ride.id,
            email_type: "internal_booking_notification",
            recipient_email: "ritten@frades.be",
            subject: internalSubject,
            status: "failed",
            error_message: internalEmailError.message || JSON.stringify(internalEmailError),
          });
        } else {
          console.log("Internal notification sent to ritten@frades.be:", internalEmailData?.id);
          await supabase.from("email_logs").insert({
            ride_id: ride.id,
            email_type: "internal_booking_notification",
            recipient_email: "ritten@frades.be",
            subject: internalSubject,
            status: "sent",
            resend_id: internalEmailData?.id,
          });
        }
      } catch (internalErr) {
        console.error("Failed to send internal notification (exception):", internalErr);
        await supabase.from("email_logs").insert({
          ride_id: ride.id,
          email_type: "internal_booking_notification",
          recipient_email: "ritten@frades.be",
          subject: `Nieuwe boeking: ${ride.pickup_location} → ${ride.dropoff_location}`,
          status: "failed",
          error_message: internalErr instanceof Error ? internalErr.message : String(internalErr),
        }).catch(() => { /* ignore logging failure */ });
      }
    }

    // === CUSTOMER EMAIL ===
    if (!recipientEmail) {
      console.error("No recipient email found — skipping customer email");
      // Still return success since internal notification may have been sent
      return new Response(
        JSON.stringify({ success: true, warning: "No customer email found, internal notification sent if applicable" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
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
