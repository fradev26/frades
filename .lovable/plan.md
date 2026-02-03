
# Plan: Admin Development Account Aanmaken

## Samenvatting
Dit plan maakt een admin development account aan met alle rollen (admin, driver, customer) zodat je alle gebieden van de applicatie kunt testen.

---

## Probleem
Momenteel kunnen er geen accounts worden aangemaakt omdat:
1. E-mail bevestiging vereist is (standaard Supabase configuratie)
2. Er nog geen gebruikers in het systeem zijn

---

## Oplossing

### Stap 1: E-mail bevestiging uitschakelen voor development
- Configureer de authenticatie om e-mail bevestiging uit te schakelen
- Dit maakt het mogelijk om accounts direct te gebruiken zonder e-mail verificatie

### Stap 2: Admin account aanmaken via Edge Function
Maak een edge function die:
- Een gebruiker aanmaakt met email `admin@frades.be` en wachtwoord `admin123`
- Automatisch alle drie rollen toekent (admin, driver, customer)

**Bestand: `supabase/functions/seed-admin/index.ts`**
- Gebruikt de Supabase Admin API (service role key)
- Maakt de gebruiker aan in auth.users
- Voegt de drie rollen toe aan user_roles tabel
- Retourneert bevestiging

### Stap 3: Aanroepen van de seed functie
Na deployment kan de edge function eenmalig worden aangeroepen om het admin account te creeren.

---

## Technische Details

### Edge Function Structuur
```text
supabase/functions/seed-admin/
  index.ts
```

### Functionaliteit
1. Controleer of admin@frades.be al bestaat
2. Zo niet, maak gebruiker aan met:
   - Email: admin@frades.be
   - Password: admin123
   - Email confirmed: true (geen verificatie nodig)
3. Voeg rollen toe aan user_roles:
   - admin
   - driver
   - customer

### Rollen Toekenning SQL
De functie voert het volgende uit:
- INSERT INTO user_roles (user_id, role) VALUES (uuid, 'admin')
- INSERT INTO user_roles (user_id, role) VALUES (uuid, 'driver')
- INSERT INTO user_roles (user_id, role) VALUES (uuid, 'customer')

---

## Resultaat
Na implementatie:
- Login met `admin@frades.be` / `admin123`
- Toegang tot alle admin, chauffeur en klant pagina's
- Volledige inspectie van de applicatie mogelijk

---

## Beveiliging
- De edge function is beveiligd met de service role key
- Kan alleen worden aangeroepen door geautoriseerde partijen
- Voor development doeleinden - in productie moet dit account worden verwijderd of wachtwoord gewijzigd
