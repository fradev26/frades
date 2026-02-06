

# Plan: Werkende Admin Instellingen

## Overzicht

De huidige AdminSettings pagina heeft statische input velden die geen data opslaan. Dit plan implementeert:
1. **Systeem-brede bedrijfsgegevens** - Opgeslagen in `system_settings` tabel
2. **Factuurinstellingen** - Opgeslagen in `system_settings` tabel
3. **Admin wachtwoord wijziging** - Via Supabase Auth API

## Architectuur

```text
AdminSettings.tsx
├── Ontwikkelaarsinstellingen (bestaand, werkt)
│   └── demo_mode_payments toggle
├── Bedrijfsgegevens (NIEUW: werkend maken)
│   ├── company_name → system_settings
│   ├── company_vat → system_settings
│   ├── company_email → system_settings
│   └── company_phone → system_settings
├── Factuurinstellingen (NIEUW: werkend maken)
│   ├── invoice_payment_days → system_settings
│   ├── invoice_prefix → system_settings
│   └── vat_percentage → system_settings
└── Wachtwoord wijzigen (NIEUW)
    └── supabase.auth.updateUser()
```

## Implementatiestappen

### Stap 1: Nieuwe Hook voor Meerdere Settings

**Bestand:** `src/hooks/useSystemSettings.ts` (uitbreiden)

Voeg een hook toe om meerdere settings tegelijk op te halen en bij te werken:

```typescript
// Nieuwe hook voor meerdere settings
export const useSystemSettings = (keys: string[]) => {
  return useQuery({
    queryKey: ["system-settings", keys],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*")
        .in("key", keys);
      
      if (error) throw error;
      return data.reduce((acc, item) => {
        acc[item.key] = item.value;
        return acc;
      }, {} as Record<string, Json>);
    },
  });
};

// Bulk update helper
export const useBulkUpdateSettings = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (settings: Record<string, Json>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const operations = Object.entries(settings).map(([key, value]) => ({
        key,
        value,
        updated_at: new Date().toISOString(),
        updated_by: user?.id || null,
      }));
      
      // Upsert all settings
      const { error } = await supabase
        .from("system_settings")
        .upsert(operations, { onConflict: 'key' });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-settings"] });
    },
  });
};
```

### Stap 2: Database - Unique Constraint op Key

**Migratie:** `add_unique_constraint_system_settings.sql`

Voor upsert functionaliteit moet de `key` kolom een unieke constraint hebben:

```sql
ALTER TABLE public.system_settings
ADD CONSTRAINT system_settings_key_unique UNIQUE (key);
```

### Stap 3: AdminSettings Pagina Herschrijven

**Bestand:** `src/pages/admin/AdminSettings.tsx`

Volledig herschrijven met:

**State Management:**
```typescript
// Company settings
const [companyName, setCompanyName] = useState("FRADES");
const [companyVat, setCompanyVat] = useState("");
const [companyEmail, setCompanyEmail] = useState("");
const [companyPhone, setCompanyPhone] = useState("");

// Invoice settings
const [paymentDays, setPaymentDays] = useState(14);
const [invoicePrefix, setInvoicePrefix] = useState("INV-");
const [vatPercentage, setVatPercentage] = useState(21);

// Password change
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
```

**Data Loading:**
```typescript
const settingKeys = [
  'company_name', 'company_vat', 'company_email', 'company_phone',
  'invoice_payment_days', 'invoice_prefix', 'vat_percentage'
];
const { data: settings, isLoading } = useSystemSettings(settingKeys);

useEffect(() => {
  if (settings) {
    setCompanyName(settings.company_name as string || "FRADES");
    setCompanyVat(settings.company_vat as string || "");
    // ... etc
  }
}, [settings]);
```

**Save Handlers:**
```typescript
const handleSaveCompanyInfo = async () => {
  await bulkUpdate.mutateAsync({
    company_name: companyName,
    company_vat: companyVat,
    company_email: companyEmail,
    company_phone: companyPhone,
  });
  toast.success("Bedrijfsgegevens opgeslagen");
};

const handleSaveInvoiceSettings = async () => {
  await bulkUpdate.mutateAsync({
    invoice_payment_days: paymentDays,
    invoice_prefix: invoicePrefix,
    vat_percentage: vatPercentage,
  });
  toast.success("Factuurinstellingen opgeslagen");
};

const handleChangePassword = async () => {
  if (newPassword !== confirmPassword) {
    toast.error("Wachtwoorden komen niet overeen");
    return;
  }
  if (newPassword.length < 8) {
    toast.error("Wachtwoord moet minimaal 8 tekens zijn");
    return;
  }
  
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  
  if (error) throw error;
  toast.success("Wachtwoord gewijzigd");
  setNewPassword("");
  setConfirmPassword("");
};
```

### Stap 4: UI Structuur

De pagina krijgt vier secties met opslaan-knoppen:

```text
┌─────────────────────────────────────────────────┐
│ 🔧 Ontwikkelaarsinstellingen                     │
│ ┌─────────────────────────────────────────────┐ │
│ │ [Toggle] Demomodus betalingen               │ │
│ └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ 🏢 Bedrijfsgegevens                             │
│ ┌───────────────────┬─────────────────────────┐ │
│ │ Bedrijfsnaam      │ [FRADES              ]  │ │
│ │ BTW-nummer        │ [BE0123456789        ]  │ │
│ │ E-mailadres       │ [info@frades.be      ]  │ │
│ │ Telefoonnummer    │ [+32 2 123 45 67     ]  │ │
│ └───────────────────┴─────────────────────────┘ │
│            [Opslaan]                            │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ 📄 Factuurinstellingen                          │
│ ┌───────────────────┬─────────────────────────┐ │
│ │ Betalingstermijn  │ [14] dagen              │ │
│ │ Factuurnummer     │ [INV-]                  │ │
│ │ BTW-percentage    │ [21] %                  │ │
│ └───────────────────┴─────────────────────────┘ │
│            [Opslaan]                            │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ 🔐 Wachtwoord Wijzigen                          │
│ ┌───────────────────┬─────────────────────────┐ │
│ │ Nieuw wachtwoord  │ [••••••••]              │ │
│ │ Bevestig          │ [••••••••]              │ │
│ └───────────────────┴─────────────────────────┘ │
│            [Wachtwoord Wijzigen]                │
└─────────────────────────────────────────────────┘
```

## Technische Details

### System Settings Keys

| Key | Type | Default | Beschrijving |
|-----|------|---------|--------------|
| `company_name` | string | "FRADES" | Bedrijfsnaam |
| `company_vat` | string | "" | BTW-nummer |
| `company_email` | string | "" | Contact email |
| `company_phone` | string | "" | Contact telefoon |
| `invoice_payment_days` | number | 14 | Betalingstermijn |
| `invoice_prefix` | string | "INV-" | Factuurnummer prefix |
| `vat_percentage` | number | 21 | BTW-percentage |

### Wachtwoord Validatie

- Minimaal 8 karakters (conform security policy)
- Bevestiging moet overeenkomen
- Supabase Auth handelt de rest af

## Bestanden Overzicht

| Actie | Bestand | Beschrijving |
|-------|---------|--------------|
| Migratie | SQL | Unique constraint op key |
| Update | `src/hooks/useSystemSettings.ts` | Bulk hooks toevoegen |
| Herschrijf | `src/pages/admin/AdminSettings.tsx` | Volledige functionaliteit |

## Voordelen

- **Persistent**: Alle instellingen worden opgeslagen in database
- **Admin-only**: RLS policy beschermt tegen ongeautoriseerde wijzigingen
- **Herbruikbaar**: Settings zijn beschikbaar via hooks voor facturatie, emails etc.
- **Veilig**: Wachtwoord wijziging via Supabase Auth met validatie

