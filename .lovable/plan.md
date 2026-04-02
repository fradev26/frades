

## Plan: Facturatie verbeteren — Automatisch op 1e van de maand + Stripe Invoicing + BTW 6%

### Huidige situatie
- **Cron job** draait op dag 28-31 om 09:00 en genereert facturen voor de *vorige maand*. Maar het gebruikt een "laatste werkdag"-logica die onnodig complex is.
- **Factuur = intern** — er wordt een HTML-bestand in storage gezet, een `invoices`-record aangemaakt, maar er is **geen Stripe-integratie**. Betalingen worden handmatig gemarkeerd als "betaald" door admin.
- **BTW** wordt al correct berekend als 6% inclusief (prijs / 1.06 = netto), geen dubbele belasting.
- **Geen Stripe Invoice** — klanten kunnen niet online betalen via een factuurlink.

### Wat er moet veranderen

**1. Cron job aanpassen: 1e van de maand om 09:00**
- Huidige schedule `0 9 28-31 * *` met "is dit de laatste dag?"-check → wijzigen naar `0 9 1 * *`
- Geen conditional logic meer nodig

**2. Stripe Invoice integratie in `generate-monthly-invoices`**
- Na het berekenen van ritten per klant:
  1. Zoek/maak Stripe Customer op basis van e-mail
  2. Maak Stripe InvoiceItems aan per rit (bedrag in centen, **excl. BTW**)
  3. Voeg een aparte BTW-regel toe (6% tax rate)
  4. Maak een Stripe Invoice aan en finaliseer deze → klant krijgt betaallink
  5. Sla de `hosted_invoice_url` op als `pdf_url` in de `invoices` tabel
- **BTW-aanpak**: Ritprijzen zijn incl. 6% BTW. We splitsen: `netto = prijs / 1.06`, BTW = `prijs - netto`. Stripe krijgt het netto-bedrag + een 6% tax rate → totaal klopt, geen dubbele BTW.

**3. Kolommen toevoegen aan `invoices` tabel**
- `stripe_invoice_id TEXT` — Stripe Invoice ID voor koppeling
- `amount_excl_vat NUMERIC(10,2)` — bedrag exclusief BTW
- `vat_amount NUMERIC(10,2)` — BTW-bedrag

**4. Admin: betaalstatus sync vanuit Stripe**
- Optioneel: bij het laden van facturen, controleer Stripe-status (of via webhook). Voorlopig: admin markeert handmatig + Stripe hosted invoice zorgt dat klant online kan betalen.

### Bestanden

| Bestand | Actie |
|---------|-------|
| `supabase/functions/generate-monthly-invoices/index.ts` | Stripe Invoice integratie + BTW-splitsing |
| Cron job (SQL update via insert tool) | Schedule wijzigen naar `0 9 1 * *` |
| Database migratie | `stripe_invoice_id`, `amount_excl_vat`, `vat_amount` kolommen |

### Stripe Invoice flow (visueel)
```text
Cron (1e van maand, 09:00)
  → generate-monthly-invoices
    → Per zakelijke klant:
        1. Verzamel completed ritten met payment_method='invoice'
        2. Bereken netto per rit (prijs / 1.06)
        3. Stripe: find/create Customer
        4. Stripe: create InvoiceItem per rit (netto bedrag)
        5. Stripe: create Invoice met default_tax_rates=[6% rate]
        6. Stripe: finalize Invoice → hosted_invoice_url
        7. DB: insert invoices record met stripe_invoice_id + hosted URL
        8. Klant ontvangt Stripe e-mail met betaallink
```

### BTW-berekening (voorbeeld)
```text
Rit 1: €53.00 incl. BTW
  → netto: €50.00 (53 / 1.06)
  → BTW:   € 3.00

Rit 2: €106.00 incl. BTW  
  → netto: €100.00
  → BTW:   €  6.00

Factuur totaal: €159.00 incl. BTW
  → Stripe: 2 line items (€50 + €100 netto) + 6% tax = €159.00
```

