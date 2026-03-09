

## Plan: Audit alle routes — visueel en functioneel

### Alle routes in de applicatie (47 totaal)

**Publiek (11)**
| # | Route | Pagina |
|---|-------|--------|
| 1 | `/` | Index (homepage) |
| 2 | `/auth` | Login/registratie |
| 3 | `/reset-password` | Wachtwoord reset |
| 4 | `/about` | Over ons |
| 5 | `/jobs` | Vacatures |
| 6 | `/contact` | Contactformulier |
| 7 | `/faq` | Veelgestelde vragen |
| 8 | `/terms` | Algemene voorwaarden |
| 9 | `/cookies` | Cookiebeleid |
| 10 | `/privacy` | Privacybeleid |
| 11 | `/business/landing` | Zakelijk landingspagina |

**Services (4)**
| # | Route | Pagina |
|---|-------|--------|
| 12 | `/services/airport-transfers` | Luchthavenvervoe |
| 13 | `/services/private-chauffeur` | Privéchauffeur |
| 14 | `/services/horeca-events` | Horeca & events |
| 15 | `/services/mobile-app` | Mobiele app |

**Publiek met token/param (1)**
| # | Route | Pagina |
|---|-------|--------|
| 16 | `/manage/:token` | Rit beheren (access token) |

**Klantportal — vereist `customer` rol (5)**
| # | Route | Pagina |
|---|-------|--------|
| 17 | `/portal/wallet` | Wallet |
| 18 | `/portal/activity` | Ritgeschiedenis |
| 19 | `/portal/account` | Accountinstellingen |
| 20 | `/portal/preferences` | Voorkeuren |
| 21 | `/rate/:rideId` | Rit beoordelen |

**Tracking — vereist auth (1)**
| # | Route | Pagina |
|---|-------|--------|
| 22 | `/track/:rideId` | Rit volgen |

**Admin — vereist `admin` rol (15)**
| # | Route | Pagina |
|---|-------|--------|
| 23 | `/admin` | Dashboard |
| 24 | `/admin/calendar` | Kalender |
| 25 | `/admin/availability` | Beschikbaarheid |
| 26 | `/admin/rides` | Ritten |
| 27 | `/admin/live-map` | Live kaart |
| 28 | `/admin/vehicles` | Voertuigen |
| 29 | `/admin/drivers` | Chauffeurs |
| 30 | `/admin/customers` | Klanten |
| 31 | `/admin/ratings` | Beoordelingen |
| 32 | `/admin/daily-receipts` | Dagelijkse bonnen |
| 33 | `/admin/revenue` | Omzet |
| 34 | `/admin/pricing` | Prijsengine |
| 35 | `/admin/invoices` | Facturen |
| 36 | `/admin/driver-performance` | Chauffeursperformance |
| 37 | `/admin/settings` | Instellingen |

**Business — vereist `business`/`business_rider` rol (7)**
| # | Route | Pagina |
|---|-------|--------|
| 38 | `/business` | Dashboard |
| 39 | `/business/book` | Boeken |
| 40 | `/business/bookings` | Boekingen |
| 41 | `/business/invoices` | Facturen |
| 42 | `/business/profile` | Profiel |
| 43 | `/business/team` | Team |
| 44 | `/business/preferences` | Voorkeuren |

**Chauffeur — vereist `driver` rol (1)**
| # | Route | Pagina |
|---|-------|--------|
| 45 | `/chauffeur` | Chauffeur dashboard |

**Overig (2)**
| # | Route | Pagina |
|---|-------|--------|
| 46 | `*` | 404 Not Found |
| 47 | (MobileBottomNav) | Overlay component |

---

### Aanpak per fase

#### Fase 1 — Publieke pagina's (routes 1–16)
Per route controleren:
- **Visueel**: Laadt zonder errors, responsive (mobile/desktop), header/footer aanwezig, correcte taal (NL/EN/FR/DE), SEO head tags, links kloppen
- **Praktisch**: Navigatielinks werken, formulieren submitten (contact, auth), `/manage/:token` laadt met geldige en ongeldige token

#### Fase 2 — Klantportal (routes 17–22)
- **Auth guard**: Redirect naar `/auth` als niet ingelogd, redirect naar juiste pagina na login
- **Visueel**: Wallet balans laadt, ritlijst toont data, voorkeuren CRUD werkt
- **Praktisch**: Top-up flow, betaalmethode toevoegen, rit annuleren, rating submitten, tracking kaart laadt met driver pin

#### Fase 3 — Admin panel (routes 23–37)
- **Auth guard**: Alleen admin-rol, anders redirect
- **Visueel**: Sidebar navigatie volledig, alle tabs in pricing laden, kaart op live-map, grafieken in dashboard/revenue
- **Praktisch**: CRUD op ritten/chauffeurs/voertuigen/klanten, kalender drag, prijsinstellingen opslaan, facturen genereren, bonnen uploaden

#### Fase 4 — Business portal (routes 38–44)
- **Auth guard**: `business` of `business_rider` rol
- **Visueel**: Sidebar, boekingsformulier, facturenlijst
- **Praktisch**: Rit boeken, team uitnodigen, factuur PDF downloaden

#### Fase 5 — Chauffeur app (route 45)
- **Auth guard**: `driver` rol
- **Visueel**: Bottom nav, tabs (dagplanning, weekplanning, verdiensten, profiel), statusbalk
- **Praktisch**: Status toggle, rit accepteren/starten/voltooien, locatie tracking, chat, bon uploaden, beschikbaarheid instellen

#### Fase 6 — Edge cases
- **404**: Willekeurige URL toont NotFound pagina
- **Rolmismatch**: Customer probeert `/admin` → redirect
- **Deep links**: Directe URL naar beschermde pagina → auth → redirect terug
- **Mobile bottom nav**: Toont alleen op klant-routes, verbergt op admin/driver

---

### Werkwijze

Per route: navigeer → screenshot → check console op errors → verifieer data-calls → noteer bevindingen. Geschatte doorlooptijd: 4-5 iteraties vanwege het volume.

