

## Plan: Chat even breed als dashboard + pagina beter vullen op groot scherm

### Wijzigingen in `src/pages/business/BusinessLanding.tsx`

1. **Chat en dashboard zelfde breedte** — Beide containers krijgen dezelfde `max-w-4xl mx-auto` (chat gaat van `max-w-3xl` naar `max-w-4xl`)

2. **Outer container breder** — De sectie-wrapper gaat van `max-w-6xl` naar `max-w-5xl` zodat het gecentreerd en proportioneel blijft bij de `max-w-4xl` content

3. **Meer ruimte in ChatMockup** — `min-h-[320px]` verhogen naar `min-h-[400px]` voor een voller desktopgevoel

4. **Hero en andere secties breder** — Hero `max-w-5xl` → `max-w-6xl`, benefits/AI secties `max-w-5xl` → `max-w-6xl`, how-it-works `max-w-4xl` → `max-w-5xl`, CTA `max-w-3xl` → `max-w-4xl` — zodat de pagina op grote schermen beter gevuld is

Enkel styling-aanpassingen, geen structurele of copy-wijzigingen.

