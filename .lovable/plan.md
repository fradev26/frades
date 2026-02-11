
# FRADES - Functionaliteiten Overview en Publicatie-Readiness

## 1. WEBSITE (Klant-facing)

### Homepage en Booking
| Functionaliteit | Status | Score |
|---|---|---|
| Booking Wizard (route + per uur) | Volledig werkend | 9/10 |
| Adres-autocomplete (Apple MapKit) | Werkend | 9/10 |
| Prijsberekening met zones | Werkend | 9/10 |
| WhatsApp CTA | Werkend | 10/10 |
| USP Badges en trust section | Werkend | 9/10 |
| Promo banner voor niet-ingelogde users | Werkend | 8/10 |

### Betalingen
| Functionaliteit | Status | Score |
|---|---|---|
| Stripe Checkout (kaart) | Werkend | 9/10 |
| Wallet betaling | Werkend | 8/10 |
| Contant betalen | Werkend | 8/10 |
| Factuur betaling (zakelijk) | Werkend | 8/10 |
| Wallet top-up via Stripe | Werkend | 8/10 |
| Demo modus (gesimuleerde betaling) | Werkend | 9/10 |

### Authenticatie
| Functionaliteit | Status | Score |
|---|---|---|
| Email/wachtwoord login + registratie | Werkend | 9/10 |
| Wachtwoord-vereisten met visuele feedback | Werkend | 10/10 |
| Zakelijk vs. particulier account | Werkend | 9/10 |
| Sign in with Apple | Uitgeschakeld (commented out) | 3/10 |
| Wachtwoord vergeten | Ontbreekt | 0/10 |
| Email verificatie | Geconfigureerd | 8/10 |

### Klantenportaal
| Functionaliteit | Status | Score |
|---|---|---|
| Activity (geplande + afgelopen ritten) | Werkend | 9/10 |
| Rit bewerken / annuleren | Werkend | 8/10 |
| Rit beoordelen (sterren + feedback) | Werkend | 9/10 |
| Wallet (saldo, transacties, top-up) | Werkend | 9/10 |
| Betaalmethoden beheren | Werkend | 8/10 |
| Account (profiel, wachtwoord, verwijderen) | Werkend | 8/10 |
| Voorkeuren (muziek, locaties, stille rit) | Werkend | 8/10 |
| Herboeken vanuit geschiedenis | Werkend | 8/10 |

### Live Tracking
| Functionaliteit | Status | Score |
|---|---|---|
| Realtime kaart met chauffeur locatie | Werkend | 8/10 |
| ETA en proximity notificatie | Werkend | 8/10 |
| In-app chat (klant-chauffeur) | Werkend | 8/10 |

### Publieke Pagina's
| Functionaliteit | Status | Score |
|---|---|---|
| Over Ons | Werkend, maar niet vertaald (hardcoded NL) | 6/10 |
| Contact (formulier + gegevens) | Werkend, formulier stuurt niet echt | 5/10 |
| Jobs (vacatures) | Werkend, maar in het Engels ipv NL | 6/10 |
| Algemene Voorwaarden | Werkend, dynamische tarieven | 9/10 |
| Privacybeleid | Werkend | 8/10 |
| Cookiebeleid | Werkend | 8/10 |
| Service pagina's (4x) | Werkend | 8/10 |
| Rit beheren via token (publiek) | Werkend | 8/10 |

### SEO en Internationalisatie
| Functionaliteit | Status | Score |
|---|---|---|
| SEO Head met structured data | Volledig | 9/10 |
| i18n (NL, EN, FR, DE) | Gedeeltelijk - sommige pagina's hardcoded | 6/10 |
| Sitemap.xml | Aanwezig | 8/10 |
| Open Graph / Social sharing | Geconfigureerd | 8/10 |

---

## 2. CHAUFFEUR APP

| Functionaliteit | Status | Score |
|---|---|---|
| Dagplanning (ritten overzicht) | Werkend | 9/10 |
| Weekplanning | Werkend | 8/10 |
| Status toggle (online/offline/pauze) | Werkend | 9/10 |
| Rit accepteren/starten/voltooien | Werkend | 9/10 |
| Straatrit taximeter | Werkend | 8/10 |
| Wachttijd timer | Werkend | 8/10 |
| GPS locatie tracking | Werkend | 8/10 |
| Navigatie (Apple Maps deep link) | Werkend | 9/10 |
| Chat met klant | Werkend | 8/10 |
| Beschikbaarheid instellen | Werkend | 8/10 |
| Dagelijkse ontvangstbewijzen uploaden | Werkend | 8/10 |
| Verdiensten overzicht | Werkend | 8/10 |
| Profiel tab | Werkend | 8/10 |

---

## 3. ADMIN DASHBOARD

| Functionaliteit | Status | Score |
|---|---|---|
| KPI Dashboard met trends | Werkend | 9/10 |
| Ritten beheer (CRUD) | Werkend | 9/10 |
| Chauffeurs beheer + uitnodigen | Werkend | 9/10 |
| Voertuigen beheer | Werkend | 8/10 |
| Klanten overzicht | Werkend | 8/10 |
| Kalender | Werkend | 8/10 |
| Beschikbaarheid grid | Werkend | 8/10 |
| Live kaart (Apple MapKit) | Werkend | 8/10 |
| Ratings overzicht | Werkend | 8/10 |
| Dagelijkse ontvangsten | Werkend | 8/10 |
| Omzet dashboard | Werkend | 8/10 |
| Prijsinstellingen (zones, tarieven) | Werkend | 9/10 |
| Systeem instellingen | Werkend | 8/10 |

---

## 4. BACKEND (Edge Functions)

| Functionaliteit | Status | Score |
|---|---|---|
| Route berekening | Werkend | 9/10 |
| Reistijd berekening | Werkend | 8/10 |
| Stripe Checkout + Webhook | Werkend | 9/10 |
| Directe rit aanmaken (cash/wallet/factuur) | Werkend | 8/10 |
| Klant e-mails (Resend) | Werkend | 8/10 |
| Offerte aanvragen | Werkend | 8/10 |
| Rit herinneringen | Werkend | 8/10 |
| Vlucht tracking | Werkend | 7/10 |
| Chauffeur uitnodigen | Werkend | 8/10 |
| MapKit token | Werkend | 9/10 |
| Betaalmethode opslaan | Werkend | 8/10 |
| Apple Sign-in helpers | Geconfigureerd | 5/10 |

---

## 5. KRITIEKE MISSENDE FUNCTIES (prioriteit voor publicatie)

### Hoge Prioriteit
1. **Wachtwoord vergeten / reset flow** - Er is geen "Wachtwoord vergeten?" link op het loginscherm. Dit is essentieel voor elke productie-app.

2. **Contact formulier daadwerkelijk versturen** - Het formulier toont een succesmelding maar stuurt geen e-mail. Moet via een edge function naar Resend gestuurd worden.

3. **i18n consistentie** - About, Jobs en Contact pagina's bevatten hardcoded tekst. Jobs is in het Engels terwijl de site primair Nederlandstalig is.

4. **Cookie consent banner** - Er is een Cookie-beleid pagina maar geen actieve cookie consent banner/popup. Dit is wettelijk verplicht (GDPR).

### Medium Prioriteit
5. **Sign in with Apple activeren** - De code is er maar uitgeschakeld. Belangrijk voor de native app experience.

6. **E-mail templates** - Bevestigingsmail na boeking, herinneringen en statusupdates zijn functioneel maar de kwaliteit/branding van de templates is onbekend.

7. **Error/404 pagina verbetering** - De NotFound pagina zou een betere gebruikerservaring kunnen bieden met terugkeer-links.

8. **Loading states en skeleton screens** - Sommige pagina's tonen alleen een spinner; skeleton loaders geven een professionelere indruk.

### Lage Prioriteit (nice-to-have)
9. **FAQ pagina** - Veelgestelde vragen pagina ontbreekt, terwijl er al FAQ structured data is.

10. **Social media links in footer** - Geen social media links aanwezig.

11. **Google Analytics / tracking** - Geen analytics integratie zichtbaar.

12. **PWA ondersteuning** - Nog niet geconfigureerd, nuttig als tussenoplossing voor de native app.

---

## Totaalscore per Sectie

| Sectie | Score | Opmerking |
|---|---|---|
| Homepage + Booking | 9/10 | Sterk, klaar voor productie |
| Betalingen | 8.5/10 | Goed, alle methoden werken |
| Authenticatie | 6/10 | Wachtwoord vergeten ontbreekt |
| Klantenportaal | 8.5/10 | Compleet en functioneel |
| Live Tracking + Chat | 8/10 | Goed werkend |
| Publieke pagina's | 6.5/10 | Vertaling en formulier ontbreken |
| SEO | 8/10 | Goed fundament |
| Chauffeur App | 8.5/10 | Productie-klaar |
| Admin Dashboard | 8.5/10 | Compleet |
| Backend | 8/10 | Solide |
| **TOTAAL** | **7.9/10** | **Bijna klaar, 4 kritieke items** |

---

## Aanbevolen Actieplan voor Publicatie

**Stap 1** (Must-have): Wachtwoord vergeten flow + Cookie consent banner
**Stap 2** (Must-have): Contact formulier werkend maken + i18n consistentie
**Stap 3** (Aanbevolen): Sign in with Apple activeren + Analytics toevoegen
**Stap 4** (Nice-to-have): FAQ pagina + Social links + PWA
