

## Plan: Volledige applicatie PWA-proof maken

### Aanpak

Geen `vite-plugin-pwa` of service workers gebruiken — die veroorzaken cache-problemen in de Lovable preview. In plaats daarvan: een **manifest-only PWA** die installeerbaar is via "Add to Home Screen" zonder offline caching.

### Wijzigingen

**1. `public/manifest.json` — Web App Manifest aanmaken**
- `name`: "Frades Chauffeurs Service"
- `short_name`: "Frades"
- `start_url`: "/"
- `display`: "standalone"
- `background_color`: "#000000"
- `theme_color`: "#000000"
- `icons`: Array met 192x192 en 512x512 iconen (gegenereerd vanuit bestaande `favicon.png`)
- `lang`: "nl", `categories`: ["transportation", "travel"]

**2. `index.html` — Manifest link + meta tags**
- `<link rel="manifest" href="/manifest.json">`
- `<meta name="mobile-web-app-capable" content="yes">`
- `<meta name="apple-mobile-web-app-capable" content="yes">`
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
- `<meta name="apple-mobile-web-app-title" content="Frades">`

**3. PWA iconen genereren**
- `public/icon-192.png` en `public/icon-512.png` (vanuit bestaand `favicon.png` / `apple-touch-icon.png`)
- `public/maskable-icon-512.png` met `purpose: "maskable"` voor Android

**4. Geen service worker, geen vite-plugin-pwa**
- Geen offline support (niet nodig voor een taxi-booking app die altijd online moet zijn)
- Geen cache-problemen in de Lovable editor
- App is installeerbaar op iOS (Add to Home Screen) en Android (Install prompt)

### Bestanden

| Bestand | Actie |
|---------|-------|
| `public/manifest.json` | Nieuw — Web App Manifest |
| `public/icon-192.png` | Nieuw — PWA icoon 192x192 |
| `public/icon-512.png` | Nieuw — PWA icoon 512x512 |
| `index.html` | Manifest link + Apple meta tags toevoegen |

### Resultaat
- App installeerbaar via browser op iOS en Android
- Opent als standalone app (zonder browser-chrome)
- Geen service worker = geen cache-issues
- Werkt samen met bestaande Capacitor-setup voor native builds

