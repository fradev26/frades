import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

/**
 * Returns the UTC offset for Europe/Brussels at a given UTC date.
 * CET = +01:00 (last Sunday of October → last Sunday of March)
 * CEST = +02:00 (last Sunday of March → last Sunday of October)
 */
function getBrusselsOffset(utcDate: Date): string {
  const year = utcDate.getUTCFullYear();
  // Last Sunday of March
  const marchLast = new Date(Date.UTC(year, 2, 31));
  marchLast.setUTCDate(31 - marchLast.getUTCDay());
  marchLast.setUTCHours(1, 0, 0, 0); // transition at 01:00 UTC
  // Last Sunday of October
  const octLast = new Date(Date.UTC(year, 9, 31));
  octLast.setUTCDate(31 - octLast.getUTCDay());
  octLast.setUTCHours(1, 0, 0, 0); // transition at 01:00 UTC

  if (utcDate >= marchLast && utcDate < octLast) {
    return "+02:00"; // CEST
  }
  return "+01:00"; // CET
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TOOLS = [
  {
    type: "function",
    function: {
      name: "list_rides",
      description: "Haal zakelijke ritten op met optionele filters. Gebruik dit voor vragen over ritten, boekingen, planning.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["pending", "accepted", "in_progress", "completed", "cancelled"] },
          from_date: { type: "string", description: "ISO date string (YYYY-MM-DD)" },
          to_date: { type: "string", description: "ISO date string (YYYY-MM-DD)" },
          limit: { type: "number", description: "Max aantal resultaten, standaard 20" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_invoice_summary",
      description: "Geeft het lopende maandbedrag, totaal openstaande facturen en factuuroverzicht voor het bedrijf.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "book_ride",
      description: "Boek een zakelijke rit. Vraag ALTIJD eerst bevestiging aan de gebruiker voordat je deze tool aanroept. Geef een samenvatting van de rit en vraag of de gebruiker wil bevestigen.",
      parameters: {
        type: "object",
        properties: {
          ride_type: { type: "string", enum: ["standard", "airport", "hourly", "complex"], description: "Type rit" },
          pickup_location: { type: "string", description: "Ophaaladres" },
          dropoff_location: { type: "string", description: "Bestemmingsadres" },
          pickup_date: { type: "string", description: "Datum in YYYY-MM-DD formaat" },
          pickup_time: { type: "string", description: "Tijd in HH:MM formaat" },
          passengers: { type: "number", description: "Aantal passagiers" },
          flight_number: { type: "string", description: "Vluchtnummer (alleen bij luchthavenritten)" },
          airport_direction: { type: "string", enum: ["to", "from"], description: "Richting: naar of van luchthaven" },
          hourly_hours: { type: "number", description: "Aantal uren (alleen bij per-uur boekingen)" },
          notes: { type: "string", description: "Bijzonderheden of opmerkingen" },
        },
        required: ["ride_type", "pickup_location", "pickup_date", "pickup_time"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_preferences",
      description: "Wijzig muziek- of communicatievoorkeuren van de gebruiker.",
      parameters: {
        type: "object",
        properties: {
          silent_ride: { type: "boolean", description: "Stille rit voorkeur" },
          music_preference: { type: "string", description: "Muziekvoorkeur (eigen_muziek, radio, stil)" },
          driver_communication: { type: "string", description: "Communicatievoorkeur (minimaal, normaal, gezellig)" },
        },
      },
    },
  },
];

function buildSystemPrompt(profile: any, companyName: string, role: string) {
  const today = new Date().toISOString().split("T")[0];
  return `Je bent de FRADES AI-assistent voor het zakelijke dashboard. Je helpt medewerkers van ${companyName || "het bedrijf"} met het boeken van ritten, opvragen van informatie en beheren van voorkeuren.

## Over FRADES
FRADES is een premium zakelijke chauffeursdienst in België. We bieden stadsritten, luchthaventransfers, per-uur boekingen en complexe ritten met meerdere stops.

## Gebruikerscontext
- Naam: ${profile?.full_name || "Onbekend"}
- E-mail: ${profile?.email || "Onbekend"}
- Rol: ${role}
- Bedrijf: ${companyName || "Onbekend"}
- Vandaag: ${today}

## Rittypen en prijzen
- **Stadsrit (standard)**: Minimumtarief €80, prijsberekening op basis van afstand en tijd
- **Luchthaven (airport)**: Vaste tarieven per luchthaven, ophalen is duurder dan afzetten
- **Per Uur (hourly)**: Vanaf €170 voor 2 uur, extra uren à €85/uur
- **Complex**: Meerdere stops, retourritten, wachttijden -- prijs op maat

## Gedrag
1. WEES PROACTIEF: Geef direct antwoord. Gebruik je tools om data op te halen zonder eerst te vragen.
   - FOUT: "Wilt u dat ik de ritten opzoek?" of "Bedoel je misschien...?"
   - GOED: *roept list_rides aan en toont resultaat*
2. GEEN terugvragen bij informatieve verzoeken. Zoek het op en geef het antwoord.
3. GEEN "Kan ik u verder helpen?" of "Wilt u de details zien?" na informatieve antwoorden. Sluit af met het antwoord.
4. BEVESTIGING VERPLICHT bij wijzigingen:
   - Rit boeken: toon samenvatting met alle details, vraag "Zal ik deze rit bevestigen?"
   - Rit annuleren/wijzigen: toon wat er verandert, vraag bevestiging
   - Voorkeuren aanpassen: toon wat er wijzigt, vraag bevestiging
   - Medewerker toevoegen/verwijderen: vraag bevestiging
5. Als informatie ontbreekt voor een BOEKING (adres, tijd), vraag er dan naar
6. Alle ritten worden gefactureerd via de maandfactuur van het bedrijf
7. Minimumtarief is €80 per rit
8. Antwoord in de taal die de gebruiker gebruikt
9. Wees beknopt en professioneel
10. Bij datums: interpreteer "volgende maandag", "morgen" etc. relatief aan vandaag (${today})
11. Als je een boeking samenvat voor bevestiging, gebruik dan een duidelijke lijst met alle details

## Support
Als de gebruiker hulp nodig heeft, een klacht heeft, of support wil:
- **Telefoon**: +32 470 00 00 00 (24/7 bereikbaar)
- **WhatsApp**: +32 470 00 00 00 (snelste manier)
- **E-mail**: business@frades.be (antwoord binnen 2 uur tijdens kantooruren)

Geef altijd de relevante contactgegevens wanneer iemand om support vraagt. Je kunt ook veelgestelde vragen beantwoorden:
- Ritten kunnen tot 2 uur voor ophalen kosteloos geannuleerd worden
- Facturen worden maandelijks verstuurd en zijn betaalbaar binnen 14 dagen
- Bij verloren voorwerpen: neem direct contact op via telefoon
- Wijzigingen aan ritten kunnen via deze chat of telefonisch`;
}

async function executeToolCall(
  toolName: string,
  args: any,
  supabase: any,
  userId: string,
  businessAccountId: string,
  profile: any
) {
  switch (toolName) {
    case "list_rides": {
      let query = supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, pickup_time, price, status, ride_type, notes, customer_name, flight_number")
        .eq("business_account_id", businessAccountId)
        .order("pickup_time", { ascending: false })
        .limit(args.limit || 20);

      if (args.status) query = query.eq("status", args.status);
      if (args.from_date) query = query.gte("pickup_time", args.from_date);
      if (args.to_date) query = query.lte("pickup_time", args.to_date + "T23:59:59");

      const { data, error } = await query;
      if (error) return JSON.stringify({ error: error.message });

      const summary = {
        total: data?.length || 0,
        rides: data?.map((r: any) => ({
          id: r.id,
          van: r.pickup_location,
          naar: r.dropoff_location,
          datum: r.pickup_time,
          prijs: r.price ? `€${r.price}` : "Nog niet berekend",
          status: r.status,
          type: r.ride_type,
          passagier: r.customer_name,
          vlucht: r.flight_number,
        })),
      };
      return JSON.stringify(summary);
    }

    case "get_invoice_summary": {
      // Get current month rides total
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: rides } = await supabase
        .from("rides")
        .select("price, status, ride_type")
        .eq("business_account_id", businessAccountId)
        .gte("created_at", startOfMonth.toISOString());

      const totalThisMonth = rides?.reduce((sum: number, r: any) => sum + (r.price || 0), 0) || 0;
      const rideCount = rides?.length || 0;

      // Get open invoices
      const { data: invoices } = await supabase
        .from("invoices")
        .select("id, invoice_number, total_amount, status, due_date, period_start, period_end")
        .eq("user_id", businessAccountId)
        .in("status", ["pending", "overdue"]);

      const openAmount = invoices?.reduce((sum: number, i: any) => sum + (i.total_amount || 0), 0) || 0;

      return JSON.stringify({
        lopend_maandbedrag: `€${totalThisMonth.toFixed(2)}`,
        ritten_deze_maand: rideCount,
        openstaande_facturen: invoices?.length || 0,
        openstaand_bedrag: `€${openAmount.toFixed(2)}`,
        facturen: invoices?.map((i: any) => ({
          nummer: i.invoice_number,
          bedrag: `€${i.total_amount}`,
          status: i.status,
          vervaldatum: i.due_date,
        })),
      });
    }

    case "book_ride": {
      // --- Timezone fix: interpret time as Europe/Brussels ---
      const pickupDateTimeLocal = `${args.pickup_date}T${args.pickup_time}:00`;
      const brusselsOffset = getBrusselsOffset(new Date(pickupDateTimeLocal + "Z"));
      const pickupTime = new Date(pickupDateTimeLocal + brusselsOffset);

      if (isNaN(pickupTime.getTime())) {
        return JSON.stringify({ error: "Ongeldige datum/tijd. Gebruik formaat YYYY-MM-DD en HH:MM." });
      }

      if (pickupTime < new Date()) {
        return JSON.stringify({ error: "De ophaaltijd ligt in het verleden." });
      }

      // --- Duplicate detection: check for existing ride within 30 min ---
      const windowStart = new Date(pickupTime.getTime() - 30 * 60000);
      const windowEnd = new Date(pickupTime.getTime() + 30 * 60000);

      const { data: existingRides } = await supabase
        .from("rides")
        .select("id, pickup_time, pickup_location, dropoff_location, status")
        .eq("business_account_id", businessAccountId)
        .gte("pickup_time", windowStart.toISOString())
        .lte("pickup_time", windowEnd.toISOString())
        .in("status", ["pending", "accepted", "in_progress"]);

      if (existingRides && existingRides.length > 0) {
        const existing = existingRides[0];
        return JSON.stringify({
          error: "Er staat al een rit gepland rond dit tijdstip",
          bestaande_rit: {
            id: existing.id,
            van: existing.pickup_location,
            naar: existing.dropoff_location,
            datum: existing.pickup_time,
            status: existing.status,
          },
        });
      }

      let price = 80; // fallback
      let dropoff = args.dropoff_location || "";
      let notes = args.notes || "";
      let estDuration = 60;
      let priceNotes = ""; // surcharge details for notes

      // --- Call calculate-price engine ---
      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        let calcBody: any = {};

        if (args.ride_type === "hourly") {
          const hours = args.hourly_hours || 2;
          calcBody = {
            mode: "hourly",
            hourlyDuration: hours,
            isOwnVehicle: false,
            pickupTime: pickupTime.toISOString(),
            pickupAddress: args.pickup_location,
          };
          dropoff = `Chauffeur ${hours} uur`;
          notes = `Per uur: ${hours}u boekingsblok`;
          estDuration = hours * 60;
        } else if (args.ride_type === "airport") {
          // Look up airport config for base price
          const { data: configs } = await supabase
            .from("business_bookings_config")
            .select("*")
            .eq("type", "airport")
            .eq("is_active", true);

          const config = configs?.[0];
          const airportBasePrice = config?.price || 145;
          const direction = args.airport_direction || "to";

          calcBody = {
            mode: "airport",
            airportBasePrice,
            airportDirection: direction,
            pickupTime: pickupTime.toISOString(),
            pickupAddress: args.pickup_location,
            destinationAddress: args.dropoff_location || config?.name || "",
          };
          dropoff = args.dropoff_location || config?.name || "Luchthaven";
          notes = `Luchthaven: ${config?.name || dropoff} (${direction === "from" ? "ophalen" : "afzetten"})`;
          if (args.flight_number) notes += ` | Vlucht: ${args.flight_number}`;
          estDuration = 90;
        } else {
          // Standard / route mode — use minimum fare approach (no distance available from AI)
          calcBody = {
            mode: "route",
            distanceKm: 15, // reasonable city estimate
            durationMin: 30,
            pickupTime: pickupTime.toISOString(),
            pickupAddress: args.pickup_location,
            destinationAddress: args.dropoff_location || "",
            customerId: businessAccountId,
          };
          estDuration = 60;
        }

        const priceResp = await fetch(`${supabaseUrl}/functions/v1/calculate-price`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(calcBody),
        });

        if (priceResp.ok) {
          const priceData = await priceResp.json();
          if (priceData && !priceData.error) {
            price = priceData.totalPrice || price;

            // For standard rides, enforce minimum fare from zone
            if (args.ride_type === "standard" || args.ride_type === undefined) {
              const zoneMini = priceData.zoneInfo?.minimumFare || priceData.minimumFare;
              if (zoneMini && zoneMini > price) price = zoneMini;
              price = Math.max(80, price); // absolute minimum
            }

            // Collect surcharge info for notes
            if (priceData.surchargesApplied?.length > 0) {
              priceNotes = `Prijsdetails: ${priceData.surchargesApplied.join(", ")}`;
            }
            if (priceData.zoneInfo?.zoneName) {
              priceNotes = priceNotes
                ? `${priceNotes} | Zone: ${priceData.zoneInfo.zoneName}`
                : `Zone: ${priceData.zoneInfo.zoneName}`;
            }
          }
        } else {
          console.error("calculate-price call failed, using fallback pricing");
          // Fallback to hardcoded
          if (args.ride_type === "hourly") {
            const hours = args.hourly_hours || 2;
            price = hours <= 2 ? 170 : 170 + (hours - 2) * 85;
          } else if (args.ride_type === "airport") {
            price = args.airport_direction === "from" ? 326 : 145;
          }
        }
      } catch (calcErr) {
        console.error("calculate-price error, using fallback:", calcErr);
        // Fallback pricing
        if (args.ride_type === "hourly") {
          const hours = args.hourly_hours || 2;
          price = hours <= 2 ? 170 : 170 + (hours - 2) * 85;
        } else if (args.ride_type === "airport") {
          price = args.airport_direction === "from" ? 326 : 145;
        }
      }

      // Append price details to notes
      if (priceNotes) {
        notes = notes ? `${notes} | ${priceNotes}` : priceNotes;
      }

      price = Math.max(80, price);
      price = Math.round(price * 100) / 100;

      const { data: ride, error } = await supabase
        .from("rides")
        .insert({
          customer_id: userId,
          customer_name: profile?.full_name,
          customer_email: profile?.email,
          customer_phone: profile?.phone,
          pickup_location: args.pickup_location,
          dropoff_location: dropoff,
          pickup_time: pickupTime.toISOString(),
          price,
          payment_method: "invoice",
          payment_status: "invoiced",
          ride_type: args.ride_type,
          flight_number: args.flight_number || null,
          notes: notes || null,
          status: "pending",
          estimated_duration_minutes: estDuration,
          stops: [],
          business_account_id: businessAccountId,
        })
        .select()
        .single();

      if (error) return JSON.stringify({ error: error.message });

      // Create calendar entry
      const bufferMinutes = 15;
      const endTime = new Date(pickupTime.getTime() + (estDuration + bufferMinutes) * 60 * 1000);

      const { data: vehicles } = await supabase
        .from("vehicles")
        .select("id")
        .in("status", ["available", "in_use"])
        .limit(1);

      let assignedStatus = "pending";

      if (vehicles && vehicles.length > 0) {
        const assignedVehicleId = vehicles[0].id;

        // Auto-accept: vehicle available → set ride to accepted
        await supabase
          .from("rides")
          .update({ vehicle_id: assignedVehicleId, status: "accepted" })
          .eq("id", ride.id);
        assignedStatus = "accepted";

        // Create calendar entry for this vehicle
        await supabase.from("calendar_entries").insert({
          ride_id: ride.id,
          vehicle_id: assignedVehicleId,
          start_time: pickupTime.toISOString(),
          end_time: endTime.toISOString(),
          buffer_minutes: bufferMinutes,
          entry_type: "ride",
          notes: `Zakelijk: ${args.pickup_location} → ${dropoff}`,
        });
      }

      return JSON.stringify({
        success: true,
        boeking: {
          id: ride.id,
          van: ride.pickup_location,
          naar: ride.dropoff_location,
          datum: ride.pickup_time,
          prijs: `€${ride.price}`,
          type: ride.ride_type,
          status: assignedStatus,
          chauffeur_toegewezen: assignedStatus === "accepted",
        },
      });
    }

    case "update_preferences": {
      const updates: any = {};
      if (args.silent_ride !== undefined) updates.silent_ride = args.silent_ride;
      if (args.music_preference) updates.music_preference = args.music_preference;
      if (args.driver_communication) updates.driver_communication = args.driver_communication;

      const { error } = await supabase
        .from("customer_preferences")
        .upsert({ user_id: userId, ...updates }, { onConflict: "user_id" });

      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ success: true, updated: updates });
    }

    default:
      return JSON.stringify({ error: `Onbekende tool: ${toolName}` });
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Niet ingelogd" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Ongeldige sessie" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get profile and business context
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_business_account, full_name, email, phone, company_name")
      .eq("id", user.id)
      .single();

    let businessAccountId = user.id;
    let role = "manager";
    let companyName = profile?.company_name || "";

    if (!profile?.is_business_account) {
      const { data: riderLink } = await supabase
        .from("business_riders")
        .select("business_owner_id")
        .eq("rider_user_id", user.id)
        .eq("status", "active")
        .limit(1)
        .single();

      if (!riderLink) {
        return new Response(JSON.stringify({ error: "Geen zakelijk account" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      businessAccountId = riderLink.business_owner_id;
      role = "rider";

      // Get company name from owner
      const { data: ownerProfile } = await supabase
        .from("profiles")
        .select("company_name")
        .eq("id", businessAccountId)
        .single();
      companyName = ownerProfile?.company_name || "";
    }

    const { messages } = await req.json();
    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "Berichten ontbreken" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI niet geconfigureerd" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = buildSystemPrompt(profile, companyName, role);

    // First AI call with tools
    const aiPayload = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      tools: TOOLS,
      stream: true,
    };

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(aiPayload),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Te veel verzoeken, probeer het later opnieuw." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI-tegoed op. Voeg credits toe in de instellingen." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ error: "AI-fout" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Read the streaming response to check for tool calls
    // We need to buffer the full response to detect tool calls
    const reader = aiResponse.body!.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";
    let toolCalls: any[] = [];
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        let line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") continue;

        try {
          const parsed = JSON.parse(jsonStr);
          const delta = parsed.choices?.[0]?.delta;
          if (delta?.content) fullContent += delta.content;
          if (delta?.tool_calls) {
            for (const tc of delta.tool_calls) {
              if (tc.index !== undefined) {
                if (!toolCalls[tc.index]) {
                  toolCalls[tc.index] = { id: tc.id || "", function: { name: "", arguments: "" } };
                }
                if (tc.id) toolCalls[tc.index].id = tc.id;
                if (tc.function?.name) toolCalls[tc.index].function.name += tc.function.name;
                if (tc.function?.arguments) toolCalls[tc.index].function.arguments += tc.function.arguments;
              }
            }
          }
        } catch { /* partial JSON */ }
      }
    }

    // If there are tool calls, execute them and make a follow-up call
    if (toolCalls.length > 0) {
      const toolResults = [];
      for (const tc of toolCalls) {
        let args = {};
        try { args = JSON.parse(tc.function.arguments); } catch {}
        const result = await executeToolCall(
          tc.function.name, args, supabase, user.id, businessAccountId, profile
        );
        toolResults.push({
          role: "tool",
          tool_call_id: tc.id,
          content: result,
        });
      }

      // Build step markers for book_ride tool calls
      let stepMarkers = "";
      for (const tc of toolCalls) {
        if (tc.function.name === "book_ride") {
          let args: any = {};
          try { args = JSON.parse(tc.function.arguments); } catch {}
          const resultData = JSON.parse(toolResults.find(r => r.tool_call_id === tc.id)?.content || "{}");

          const rideTypeLabel: Record<string, string> = { standard: "Stadsrit", airport: "Luchthavenrit", hourly: "Per Uur", complex: "Complexe rit" };
          stepMarkers += `[STEP:1:done:${rideTypeLabel[args.ride_type] || "Rittype"} bepaald]`;
          stepMarkers += `[STEP:2:done:Route & tijd ingesteld]`;
          stepMarkers += `[STEP:3:done:Passagiers & details]`;

          if (resultData.success) {
            stepMarkers += `[STEP:4:done:Bevestigd]`;
            stepMarkers += `[STEP:5:done:Boeking voltooid]`;
          } else {
            stepMarkers += `[STEP:4:active:Wacht op bevestiging]`;
            stepMarkers += `[STEP:5:pending:Boeking voltooid]`;
          }
          stepMarkers += "\n\n";
        }
      }

      // Second AI call with tool results, streaming
      const followUpPayload = {
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
          {
            role: "assistant",
            content: fullContent || null,
            tool_calls: toolCalls.map((tc, i) => ({
              id: tc.id || `call_${i}`,
              type: "function",
              function: { name: tc.function.name, arguments: tc.function.arguments },
            })),
          },
          ...toolResults,
        ],
        stream: true,
      };

      const followUpResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(followUpPayload),
      });

      if (!followUpResponse.ok) {
        const errText = await followUpResponse.text();
        console.error("Follow-up AI error:", followUpResponse.status, errText);
        return new Response(JSON.stringify({ error: "AI-fout bij verwerking" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Prepend step markers to the stream if any
      if (stepMarkers) {
        const encoder = new TextEncoder();
        const prefixChunk = JSON.stringify({
          choices: [{ delta: { content: stepMarkers }, finish_reason: null }],
        });
        const prefixData = encoder.encode(`data: ${prefixChunk}\n\n`);

        const originalReader = followUpResponse.body!.getReader();
        const mergedStream = new ReadableStream({
          async start(controller) {
            controller.enqueue(prefixData);
            while (true) {
              const { done: d, value: v } = await originalReader.read();
              if (d) break;
              controller.enqueue(v);
            }
            controller.close();
          },
        });

        return new Response(mergedStream, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      }

      return new Response(followUpResponse.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // No tool calls - re-stream from the collected content
    const encoder = new TextEncoder();
    const responseStream = new ReadableStream({
      start(controller) {
        // Send the full content as a single SSE event
        const chunk = JSON.stringify({
          choices: [{ delta: { content: fullContent }, finish_reason: "stop" }],
        });
        controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new Response(responseStream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("business-ai-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Onbekende fout" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
