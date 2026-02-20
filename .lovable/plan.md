
# Fix AI Assistent: Tijdzone, Duplicaatdetectie en Auto-Accept

## Problemen gevonden

### 1. Verkeerde tijd (23:00 i.p.v. 22:00)
De AI stuurt de tijd als string (bijv. "22:00") en deze wordt gecombineerd tot `2025-02-21T22:00:00`. Maar er wordt geen tijdzone meegegeven, waardoor de server het interpreteert als UTC in plaats van Belgische tijd (CET/CEST = UTC+1). Om 22:00 lokaal wordt dus 23:00 UTC opgeslagen.

**Oplossing**: De pickup_time expliciet in de Europese tijdzone (Europe/Brussels) construeren zodat de opslag correct is.

### 2. Dubbele boekingen
Er is geen controle op bestaande ritten voor hetzelfde tijdstip. De AI-tool `book_ride` voert de insert blindelings uit zonder te kijken of er al een rit bestaat rond dezelfde tijd voor dezelfde klant.

**Oplossing**: Voor het aanmaken van een rit, controleren of er al een rit bestaat voor deze business account binnen een tijdvenster van 30 minuten rond de gevraagde ophaaltijd. Als dat zo is, een foutmelding terugsturen naar de AI.

### 3. Geen auto-accept bij beschikbare wagen
Ritten worden nu altijd met status "pending" aangemaakt. De `optimize-assignment` edge function bestaat al maar wordt niet aangeroepen.

**Oplossing**: Na het aanmaken van de rit, de `optimize-assignment` functie aanroepen met `auto_assign: true`. Als een chauffeur+wagen wordt toegewezen, krijgt de rit direct status "accepted".

## Technische wijzigingen

### Bestand: `supabase/functions/business-ai-chat/index.ts`

**A. Tijdzone-fix (rond regel 185-186)**
```typescript
// Huidige code:
const pickupDateTime = `${args.pickup_date}T${args.pickup_time}:00`;
const pickupTime = new Date(pickupDateTime);

// Nieuwe code:
// Construeer de tijd met Belgische tijdzone-offset
const pickupDateTimeLocal = `${args.pickup_date}T${args.pickup_time}:00`;
// Bereken de offset voor Europe/Brussels
const tempDate = new Date(pickupDateTimeLocal + "Z"); // treat as UTC temporarily
const brusselsOffset = getBrusselsOffset(tempDate);
const pickupTime = new Date(pickupDateTimeLocal + brusselsOffset);
```
Plus een helperfunctie `getBrusselsOffset()` die CET (+01:00) of CEST (+02:00) teruggeeft afhankelijk van zomer/wintertijd.

**B. Duplicaatcontrole (voor de insert, rond regel 319)**
```typescript
// Check op bestaande rit binnen 30 min
const windowStart = new Date(pickupTime.getTime() - 30 * 60000);
const windowEnd = new Date(pickupTime.getTime() + 30 * 60000);

const { data: existing } = await supabase
  .from("rides")
  .select("id, pickup_time, pickup_location, dropoff_location")
  .eq("business_account_id", businessAccountId)
  .gte("pickup_time", windowStart.toISOString())
  .lte("pickup_time", windowEnd.toISOString())
  .in("status", ["pending", "accepted", "in_progress"]);

if (existing && existing.length > 0) {
  return JSON.stringify({
    error: "Er staat al een rit gepland rond dit tijdstip",
    bestaande_rit: { ... }
  });
}
```

**C. Auto-accept via optimize-assignment (na de insert, rond regel 343)**
```typescript
// Na succesvolle insert: auto-assign driver+vehicle
try {
  const assignResp = await fetch(`${supabaseUrl}/functions/v1/optimize-assignment`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ride_id: ride.id,
      pickup_lat: ride.pickup_lat,
      pickup_lng: ride.pickup_lng,
      pickup_time: pickupTime.toISOString(),
      estimated_duration_minutes: estDuration,
      passengers: args.passengers || 1,
      auto_assign: true,
    }),
  });
  // Als succesvol, wordt de rit automatisch op "accepted" gezet
} catch (assignErr) {
  console.error("Auto-assign failed:", assignErr);
  // Rit blijft "pending", admin kan handmatig toewijzen
}
```

### Samenvatting
- 1 bestand wordt gewijzigd: `supabase/functions/business-ai-chat/index.ts`
- Geen database-wijzigingen nodig
- De bestaande `optimize-assignment` edge function wordt hergebruikt
