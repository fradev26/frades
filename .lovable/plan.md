
# Analyse — waar loopt het fout?

De faalmail komt uit de **catch-blok** van `send-chiron-ride`. De foutmelding:

```
error sending request from 10.30.6.173:34148 for https://mow.api.vlaanderen.be/oauth/token
client error (SendRequest): connection error: peer closed connection without sending TLS close_notify
```

Dit is **geen Chiron business-fout** (CH-codes), maar een **transiente TLS/netwerkfout** tijdens `getAccessToken()` → `fetch(oauthUrl)`. De Vlaamse OAuth-server sluit af en toe de TCP-verbinding zonder nette TLS-close. Dit gebeurt typisch bij:

- Keep-alive connectie die net is verlopen aan serverkant
- Korte hapering / load balancer recycling bij `mow.api.vlaanderen.be`
- Cold start van een edge-functie die een stale connection probeert te hergebruiken

Symptomen die dit bevestigen:
- HTTP status = `—` (geen response ontvangen, fetch zelf gooide)
- Route / Pickup leeg in de mail (catch-pad geeft `ride: null` mee)
- Dezelfde rit zou bij een handmatige retry vrijwel altijd direct lukken

**Conclusie:** de code probeert het maar 1× en stuurt onmiddellijk een alert. Voor transiente netwerkfouten moeten we **automatisch retryen** vóór we iemand wakker maken.

# Plan

## 1. Generieke fetch-met-retry helper in `send-chiron-ride/index.ts`

Nieuwe functie `fetchWithRetry(url, init, opts)`:
- Max 3 pogingen
- Exponentiële backoff: 300ms → 800ms → 2000ms (+ kleine jitter)
- Retry alleen bij:
  - Thrown errors (TLS / connection reset / DNS / abort)
  - HTTP 502 / 503 / 504 / 408 / 429
- AbortController met 15s timeout per poging
- Logt elke retry met poging-nummer en reden

## 2. Toepassen op beide externe calls

- `getAccessToken`: wrap de `fetch(oauthUrl, …)` in `fetchWithRetry`. Bij **elke** fout het `cachedToken` invalideren (zodat een stale token niet blijft hangen).
- Hoofdflow: wrap `fetch(rideUrl, …)` in `fetchWithRetry`.

## 3. Onderscheid transient vs permanent in catch

In de outer `catch`:
- Detecteer of de message een netwerk/TLS-patroon bevat (`peer closed`, `SendRequest`, `connection`, `ECONNRESET`, `timeout`, `fetch failed`).
- Indien transient **én alle retries waren al uitgeput**: log nog steeds in `chiron_logs`, maar markeer in de alert duidelijk als `transient network error (na 3 pogingen)` zodat ops weet dat manuele retry waarschijnlijk volstaat.
- Indien permanent (CH-code, ontbrekende data, 4xx behalve 408/429): zoals nu, directe alert.

## 4. Alert verrijken

- Voeg `pogingen: n` toe aan het mail-template (klein veld onder HTTP-status).
- Behoud bestaande retry-deeplink — die werkt al.

## 5. Geen frontend-wijzigingen

`ChironStatusPanel` en de retry-deeplink blijven ongewijzigd. Dit is puur een edge-function robustness fix.

# Files te wijzigen

- `supabase/functions/send-chiron-ride/index.ts` (helper toevoegen, twee fetch-calls wrappen, alert template uitbreiden met `Pogingen`)

# Verwacht effect

- Transiente `peer closed connection` fouten → automatisch opgelost binnen ~3s, geen alert
- Echte fouten (auth invalid, payload-validatie, server down) → nog steeds alert, maar nu met `Pogingen: 3`
- Aanzienlijk minder false-positive faalmails zoals de screenshot
