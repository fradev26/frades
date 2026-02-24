import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TOOLS = [
  {
    type: "function",
    function: {
      name: "list_my_rides",
      description: "Haal de ritten van de klant op met optionele filters op status en datum.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["pending", "accepted", "in_progress", "completed", "cancelled"] },
          from_date: { type: "string", description: "ISO date string (YYYY-MM-DD)" },
          to_date: { type: "string", description: "ISO date string (YYYY-MM-DD)" },
          limit: { type: "number", description: "Max aantal resultaten, standaard 10" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ride_status",
      description: "Geeft de status en details van een specifieke rit op basis van rit-ID.",
      parameters: {
        type: "object",
        properties: {
          ride_id: { type: "string", description: "UUID van de rit" },
        },
        required: ["ride_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_faq",
      description: "Beantwoordt veelgestelde vragen over FRADES: prijzen, diensten, annuleringsbeleid, etc.",
      parameters: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Onderwerp: prijzen, annulering, betaling, diensten, contact, wachttijd, luchthaven, algemeen" },
        },
      },
    },
  },
];

const FAQ_DATA: Record<string, string> = {
  prijzen: `**Prijzen**
- Stadsrit: minimumtarief €80, prijs op basis van afstand en tijd
- Luchthaventransfer: vaste tarieven per luchthaven (vanaf €145)
- Per Uur: vanaf €170 voor 2 uur, extra uren à €85/uur
- Nachttoeslag (22:00-06:00): +25%
- Weekendtoeslag: +15%
- Gratis wachttijd: eerste 10 minuten, daarna €0,75/min`,
  annulering: `**Annuleringsbeleid**
- Gratis annuleren tot 2 uur voor de rit
- Annuleringskosten: €20
- No-show kosten: €30`,
  betaling: `**Betaling**
- Betaal met creditcard, wallet of contant (na eerste rit)
- Zakelijke klanten betalen via maandfactuur
- Wallet opwaarderen via de app`,
  diensten: `**Diensten**
- Stadsritten: comfortabele ritten door de stad
- Luchthaventransfers: van/naar alle Belgische luchthavens
- Privéchauffeur per uur: voor meetings, events
- Horeca & Events: evenementenvervoer
- Complexe ritten: meerdere stops, retourritten`,
  contact: `**Contact**
- Website: frades.be
- E-mail: info@frades.be
- Via de app: chat met de klantenservice`,
  wachttijd: `**Wachttijd**
- Eerste 10 minuten gratis
- Daarna €0,75 per minuut
- Bij luchthavenopdrachten: chauffeur volgt uw vlucht automatisch`,
  luchthaven: `**Luchthaven**
- Ophaalservice: chauffeur wacht in de aankomsthal met naambordje
- Vluchttracking: we volgen uw vlucht en passen ophaaltijd automatisch aan
- Vaste tarieven per luchthaven`,
  algemeen: `**Over FRADES**
FRADES is een premium chauffeursdienst in België. Wij bieden professioneel vervoer met focus op comfort, stiptheid en service. Alle chauffeurs zijn ervaren professionals met uitstekende lokale kennis.`,
};

function buildSystemPrompt(profile: any) {
  const today = new Date().toISOString().split("T")[0];
  return `Je bent de FRADES AI-assistent voor klanten. Je helpt klanten met informatie over hun ritten, veelgestelde vragen en algemene service-informatie.

## Over FRADES
FRADES is een premium chauffeursdienst in België. We bieden stadsritten, luchthaventransfers, per-uur boekingen en evenementenvervoer.

## Gebruikerscontext
- Naam: ${profile?.full_name || "Klant"}
- E-mail: ${profile?.email || "Onbekend"}
- Vandaag: ${today}

## Gedrag
1. WEES PROACTIEF: Gebruik je tools om data op te halen zonder eerst te vragen.
2. GEEN terugvragen bij informatieve verzoeken.
3. Als de klant een rit wil boeken, verwijs naar het boekingsformulier op de homepage.
4. Antwoord in de taal die de gebruiker gebruikt.
5. Wees vriendelijk, beknopt en behulpzaam.
6. Bij datums: interpreteer "morgen", "volgende week" etc. relatief aan vandaag (${today}).
7. Gebruik FAQ-informatie voor veelgestelde vragen, maar formuleer het antwoord natuurlijk.`;
}

async function executeToolCall(
  toolName: string,
  args: any,
  supabase: any,
  userId: string
) {
  switch (toolName) {
    case "list_my_rides": {
      let query = supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, pickup_time, price, status, ride_type, notes, flight_number")
        .eq("customer_id", userId)
        .order("pickup_time", { ascending: false })
        .limit(args.limit || 10);

      if (args.status) query = query.eq("status", args.status);
      if (args.from_date) query = query.gte("pickup_time", args.from_date);
      if (args.to_date) query = query.lte("pickup_time", args.to_date + "T23:59:59");

      const { data, error } = await query;
      if (error) return JSON.stringify({ error: error.message });

      return JSON.stringify({
        total: data?.length || 0,
        ritten: data?.map((r: any) => ({
          id: r.id,
          van: r.pickup_location,
          naar: r.dropoff_location,
          datum: r.pickup_time,
          prijs: r.price ? `€${r.price}` : "Nog niet berekend",
          status: r.status,
          type: r.ride_type,
        })),
      });
    }

    case "get_ride_status": {
      const { data, error } = await supabase
        .from("rides")
        .select("id, pickup_location, dropoff_location, pickup_time, price, status, ride_type, driver_id, vehicle_id, estimated_duration_minutes, flight_number, notes")
        .eq("id", args.ride_id)
        .eq("customer_id", userId)
        .single();

      if (error || !data) return JSON.stringify({ error: "Rit niet gevonden of geen toegang." });

      return JSON.stringify({
        id: data.id,
        van: data.pickup_location,
        naar: data.dropoff_location,
        datum: data.pickup_time,
        prijs: data.price ? `€${data.price}` : "Nog niet berekend",
        status: data.status,
        type: data.ride_type,
        chauffeur_toegewezen: !!data.driver_id,
        geschatte_duur: data.estimated_duration_minutes ? `${data.estimated_duration_minutes} minuten` : "Onbekend",
      });
    }

    case "get_faq": {
      const topic = args.topic?.toLowerCase() || "algemeen";
      const answer = FAQ_DATA[topic] || FAQ_DATA["algemeen"];
      return JSON.stringify({ topic, antwoord: answer });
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .single();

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

    const systemPrompt = buildSystemPrompt(profile);

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        tools: TOOLS,
        stream: true,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Te veel verzoeken, probeer het later opnieuw." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI-tegoed op." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ error: "AI-fout" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Buffer to detect tool calls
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

    // Execute tool calls if any
    if (toolCalls.length > 0) {
      const toolResults = [];
      for (const tc of toolCalls) {
        let args = {};
        try { args = JSON.parse(tc.function.arguments); } catch {}
        const result = await executeToolCall(tc.function.name, args, supabase, user.id);
        toolResults.push({ role: "tool", tool_call_id: tc.id, content: result });
      }

      const followUpResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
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
        }),
      });

      if (!followUpResponse.ok) {
        console.error("Follow-up AI error:", followUpResponse.status);
        return new Response(JSON.stringify({ error: "AI-fout bij verwerking" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(followUpResponse.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // No tool calls - re-stream collected content
    const encoder = new TextEncoder();
    const responseStream = new ReadableStream({
      start(controller) {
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
    console.error("customer-ai-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Onbekende fout" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
