
# Plan: AuthForm Herbouwen

## Probleem Analyse
Het huidige registratieformulier gebruikt een complexe combinatie van `react-hook-form` met shadcn/ui `FormControl` wrappers. De `FormControl` component gebruikt intern een Radix UI `Slot` die refs probeert door te geven, wat conflicteert met bepaalde input types en de console error veroorzaakt: "Function components cannot be given refs".

Dit verklaart waarom:
- Wachtwoordvelden WEL werken (andere interne behandeling door browser)
- Naam en email velden NIET werken (ref-conflicten blokkeren input)

## Oplossing
Het formulier volledig herschrijven met een eenvoudig `useState` patroon, zoals de werkende admin-formulieren in het project gebruiken. Dit elimineert alle complexiteit van `FormField`, `FormControl` en `Slot` componenten.

## Technische Aanpak

### Stap 1: Nieuwe state-gebaseerde structuur
Vervang `useForm` van react-hook-form met directe `useState` variabelen:
```text
const [email, setEmail] = useState("")
const [password, setPassword] = useState("")
const [fullName, setFullName] = useState("")
const [confirmPassword, setConfirmPassword] = useState("")
const [errors, setErrors] = useState({})
```

### Stap 2: Directe Input binding
Input velden direct koppelen aan state zonder wrappers:
```text
<Input
  id="email"
  type="email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  placeholder="jouw@email.nl"
/>
```

### Stap 3: Handmatige validatie
Zod validatie behouden maar handmatig uitvoeren bij submit:
```text
const handleSubmit = () => {
  const result = schema.safeParse({ email, password, ... })
  if (!result.success) {
    setErrors(formatErrors(result.error))
    return
  }
  // Proceed with auth
}
```

### Stap 4: Error weergave
Foutmeldingen per veld tonen met een simpele conditie:
```text
{errors.email && (
  <p className="text-sm text-destructive">{errors.email}</p>
)}
```

## Bestanden die worden aangepast

| Bestand | Actie |
|---------|-------|
| `src/components/auth/AuthForm.tsx` | Volledig herschrijven met useState patroon |

## Voordelen van deze aanpak
1. Elimineert alle ref-conflicten
2. Consistent met andere werkende formulieren in het project
3. Eenvoudiger te debuggen en onderhouden
4. Geen afhankelijkheid van complexe form libraries voor een simpel login/registratie formulier

## Wat blijft behouden
- Zod validatie schema's
- Toast notificaties
- Bestaande auth hook integratie
- Visuele styling en layout
- Login/registratie toggle functionaliteit
