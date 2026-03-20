

## Analyse: Interne email naar ritten@frades.be komt niet aan

### Gevonden problemen

**Probleem 1: Recente boekingen triggeren geen booking_confirmation email**
De `email_logs` tabel toont dat de laatste `booking_confirmation` van **3 maart** is, terwijl er ritten zijn aangemaakt op 12 en 13 maart. Dit betekent dat de `send-customer-email` functie niet succesvol wordt aangeroepen voor recente boekingen. De fout wordt stilzwijgend opgevangen in `create-direct-ride` (try/catch op regel 195-198).

**Probleem 2: Interne notificatie wordt niet gelogd**
De email naar `ritten@frades.be` (regel 706-711) wordt verstuurd NADAT de klant-email succesvol is verzonden, maar fouten worden stilzwijgend gecatcht (regel 713-714). Er is geen logging naar `email_logs` voor deze interne notificatie, dus er is geen zichtbaarheid of het lukt of faalt.

**Probleem 3: Resend from-domein**
De `from` email gebruikt `RESEND_FROM_EMAIL` (vermoedelijk `noreply@frades.be` of een subdomein). Als het Resend-domein niet correct is geverifieerd of de DNS-records niet kloppen, falen alle emails stilzwijgend.

### Oplossingsplan

#### 1. Logging toevoegen voor interne notificatie
In `supabase/functions/send-customer-email/index.ts`:
- Na succesvolle verzending naar `ritten@frades.be`: log naar `email_logs` met `email_type: 'internal_booking_notification'`
- Bij fout: log ook de error naar `email_logs` met `status: 'failed'`

#### 2. Foutafhandeling verbeteren in create-direct-ride
In `supabase/functions/create-direct-ride/index.ts`:
- Log de exacte fout wanneer `send-customer-email` invocation faalt (momenteel alleen `console.error`)
- Overweeg een retry-mechanisme

#### 3. Resend domeinverificatie controleren
- De `RESEND_FROM_EMAIL` secret moet een geverifieerd domein gebruiken in Resend
- Als het domein `frades.be` is, moeten de SPF/DKIM records correct ingesteld zijn bij Resend

#### 4. Fallback: interne notificatie ook bij falen klant-email
Momenteel wordt de interne notificatie naar `ritten@frades.be` ALLEEN verstuurd als de klant-email succesvol is (na regel 665). Als de klant-email faalt (regel 648-662), wordt er een exception gegooid en de interne notificatie wordt overgeslagen. Fix: verplaats de interne notificatie naar een `finally` block of stuur het onafhankelijk.

### Bestanden
1. `supabase/functions/send-customer-email/index.ts` — logging + onafhankelijke verzending interne notificatie
2. `supabase/functions/create-direct-ride/index.ts` — betere error logging

### Samenvatting
Het hoofdprobleem is waarschijnlijk een combinatie van:
- De email-functie wordt niet aangeroepen voor recente boekingen (geen logs sinds 3 maart)
- Wanneer het wél wordt aangeroepen, faalt de interne notificatie stilzwijgend zonder logging
- De interne notificatie is afhankelijk van het slagen van de klant-email

