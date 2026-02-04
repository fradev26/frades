

# Plan: Klantenoverzicht Filtering & Bedrijfsgegevens

## Samenvatting

Dit plan implementeert twee verbeteringen:
1. **Filteren van admin/chauffeur accounts** uit het klantenoverzicht - alleen "pure" klanten worden getoond
2. **Bedrijfsgegevens toevoegen** bij registratie én achteraf via het profiel

## Huidige Situatie

### Probleem 1: Admin/Chauffeurs in Klantenoverzicht

```text
┌─────────────────────────────────────────────────────────────────┐
│  HUIDIGE QUERY: user_roles WHERE role = 'customer'              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Resultaat bevat:                                               │
│  ✗ admin@frades.be (admin + driver + customer)                  │
│  ✗ avry@frades.be (driver + customer)                           │
│  ✗ thomas@frades.be (driver + customer)                         │
│  ✗ jasper@frades.be (driver + customer)                         │
│  ✗ test-driver@example.com (driver + customer)                  │
│  ✓ Echte klanten                                                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Probleem 2: Geen Zakelijke Registratie

Het huidige registratieformulier vraagt alleen naar naam, email en wachtwoord. Zakelijke klanten kunnen pas na registratie hun bedrijfsgegevens toevoegen via de Account pagina.

## Gewenste Situatie

### Oplossing 1: Gefilterd Klantenoverzicht

```text
┌─────────────────────────────────────────────────────────────────┐
│  NIEUWE QUERY: customer role EXCEPT (admin OR driver role)      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Resultaat bevat alleen:                                        │
│  ✓ Particuliere klanten                                         │
│  ✓ Zakelijke klanten                                            │
│  ✗ Admin accounts worden uitgesloten                            │
│  ✗ Chauffeur accounts worden uitgesloten                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Oplossing 2: Zakelijke Registratie

```text
┌─────────────────────────────────────────────────────────────────┐
│  REGISTRATIEFORMULIER                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─ Account Type Toggle ─────────────────────────────────────┐  │
│  │  [Particulier]  [Zakelijk]                                │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  Volledige naam:        [________________________]              │
│  E-mailadres:           [________________________]              │
│  Wachtwoord:            [________________________]              │
│  Bevestig wachtwoord:   [________________________]              │
│                                                                  │
│  ┌─ Zakelijke velden (indien zakelijk) ──────────────────────┐  │
│  │  Bedrijfsnaam:       [________________________]           │  │
│  │  BTW-nummer:         [________________________]           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  [        Account Aanmaken        ]                             │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Implementatie Details

### 1. Klantenoverzicht Filtering (`useCustomersAdmin.ts`)

De query wordt aangepast om users met admin of driver rollen uit te sluiten:

```typescript
// Stap 1: Haal alle admin en driver user_ids op
const { data: excludedRoles } = await supabase
  .from("user_roles")
  .select("user_id")
  .in("role", ["admin", "driver"]);

const excludedIds = excludedRoles?.map(r => r.user_id) || [];

// Stap 2: Haal customer rollen op, maar exclusief admin/drivers
const { data: customerRoles } = await supabase
  .from("user_roles")
  .select("user_id")
  .eq("role", "customer");

// Stap 3: Filter de customer IDs
const pureCustomerIds = customerRoles
  ?.map(r => r.user_id)
  .filter(id => !excludedIds.includes(id)) || [];
```

### 2. Registratieformulier Uitbreiden (`AuthForm.tsx`)

| Veld | Type | Wanneer Zichtbaar | Validatie |
|------|------|-------------------|-----------|
| `isBusinessAccount` | toggle | Altijd | - |
| `companyName` | text | Als zakelijk | Verplicht bij zakelijk |
| `companyVat` | text | Als zakelijk | Optioneel, BE formaat hint |

De signup functie wordt uitgebreid om deze velden door te geven aan de user metadata, zodat de database trigger ze kan opslaan.

### 3. Signup Flow Aanpassen (`useAuth.tsx`)

```typescript
const signUp = async (
  email: string, 
  password: string, 
  fullName?: string,
  isBusinessAccount?: boolean,
  companyName?: string,
  companyVat?: string
) => {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        is_business_account: isBusinessAccount,
        company_name: companyName,
        company_vat: companyVat,
      },
    },
  });
  return { error };
};
```

### 4. Database Trigger Updaten

De bestaande `handle_new_user()` trigger moet worden uitgebreid om de zakelijke velden te verwerken:

```sql
INSERT INTO public.profiles (
  id, 
  email, 
  full_name,
  is_business_account,
  company_name,
  company_vat
)
VALUES (
  NEW.id, 
  NEW.email, 
  NEW.raw_user_meta_data->>'full_name',
  COALESCE((NEW.raw_user_meta_data->>'is_business_account')::boolean, false),
  NEW.raw_user_meta_data->>'company_name',
  NEW.raw_user_meta_data->>'company_vat'
);
```

### 5. Account Pagina - Zakelijk Menu Altijd Tonen

Momenteel wordt het "Business Information" menu alleen getoond als er al bedrijfsgegevens zijn. Dit wordt aangepast zodat klanten ook later zakelijke gegevens kunnen toevoegen:

```typescript
// Van:
const isBusinessAccount = !!(profile.company_name || profile.company_vat);

// Naar: altijd tonen in menu, met optie om zakelijk account te worden
const menuItems = [
  // ... personal
  {
    id: "business",
    icon: Building2,
    title: "Zakelijke Gegevens",
    description: "Bedrijfsgegevens voor facturatie",
  },
  // ... rest
];
```

## Bestanden te Wijzigen

| Bestand | Wijziging |
|---------|-----------|
| `src/hooks/useCustomersAdmin.ts` | Filter admin/driver accounts uit |
| `src/components/auth/AuthForm.tsx` | Voeg zakelijke registratie velden toe |
| `src/hooks/useAuth.tsx` | Breid signUp functie uit met zakelijke params |
| `src/pages/portal/Account.tsx` | Toon zakelijk menu altijd + Nederlandse teksten |
| Database migratie | Update `handle_new_user()` trigger |

## Flow Diagrammen

### Registratieflow met Zakelijke Gegevens

```text
                    ┌─────────────────┐
                    │  Registratie    │
                    │  Formulier      │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │  Particulier    │           │  Zakelijk       │
     │  Account        │           │  Account        │
     └────────┬────────┘           └────────┬────────┘
              │                             │
              │                    ┌────────▼────────┐
              │                    │  + Bedrijfsnaam │
              │                    │  + BTW-nummer   │
              │                    └────────┬────────┘
              │                             │
              └──────────────┬──────────────┘
                             │
                    ┌────────▼────────┐
                    │  Supabase Auth  │
                    │  signUp()       │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Trigger:       │
                    │  handle_new_user│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  profiles tabel │
                    │  met alle data  │
                    └─────────────────┘
```

### Admin Klantenoverzicht Query Flow

```text
                    ┌─────────────────┐
                    │  user_roles     │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │  SELECT         │           │  SELECT         │
     │  role=customer  │           │  role IN        │
     │                 │           │  (admin,driver) │
     └────────┬────────┘           └────────┬────────┘
              │                             │
              └──────────────┬──────────────┘
                             │
                    ┌────────▼────────┐
                    │  FILTER:        │
                    │  customer_ids   │
                    │  NOT IN         │
                    │  excluded_ids   │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Pure Customer  │
                    │  List           │
                    └─────────────────┘
```

## Validatie

### BTW-nummer Validatie (optioneel, hint)

Het Belgische BTW-nummer formaat is: `BE0123456789` (BE + 10 cijfers). Dit wordt als hint getoond, maar niet strikt gevalideerd om internationale klanten te ondersteunen.

## Nederlandse Teksten

Alle nieuwe UI elementen worden in het Nederlands weergegeven:
- "Particulier" / "Zakelijk" toggle
- "Bedrijfsnaam" label
- "BTW-nummer" label  
- "Zakelijke Gegevens" menu item
- Success/error messages in het Nederlands

