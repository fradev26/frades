
# Plan: Optimalisatie Booking Formulier Vloeiendheid

## Geidentificeerde Problemen

Na analyse van de codebase zijn de volgende problemen geidentificeerd die de vloeiendheid van het bookingformulier beïnvloeden:

### 1. Console Errors - forwardRef Warnings
De Header en Footer componenten genereren React warnings over refs. Dit veroorzaakt geen directe functionaliteitsproblemen maar vervuilt de console.

### 2. AddressAutocomplete - Debounce te kort
De huidige debounce van 300ms kan voelen als vertraging bij het typen, terwijl API calls al vroeg beginnen.

### 3. Route Calculation - Dubbele debounce
Er is een debounce in `useRouteCalculation` (500ms) EN de AddressAutocomplete start pas zoeken na 3 karakters. Dit zorgt voor onnodige wachttijden.

### 4. Authenticatie vereist voor route berekening
De recent toegevoegde authenticatie-check op `calculate-route` edge function verhindert route berekening voor niet-ingelogde gebruikers. Dit is een breaking change voor de booking flow.

### 5. State updates triggeren onnodige re-renders
De BookingContext update functies triggeren re-renders bij elke toetsaanslag.

### 6. VehicleStep laadt vehicles opnieuw bij elke passagierswijziging
Elke wijziging in passagiersaantal triggert een nieuwe database query.

---

## Oplossingen

### Fix 1: Header/Footer forwardRef (Console cleanup)
Wrap de Header en Footer componenten met `React.forwardRef` om de warnings te verhelpen.

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/Header.tsx` | Wrap met forwardRef |
| `src/components/layout/Footer.tsx` | Wrap met forwardRef |

### Fix 2: AddressAutocomplete optimalisatie
- Verhoog debounce naar 400ms voor betere balans
- Voeg `useMemo` toe voor stabiele suggestion rendering
- Voeg visuele loading state toe direct bij typen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/AddressAutocomplete.tsx` | Debounce verhogen, optimized rendering |

### Fix 3: Route calculation - Verwijder authenticatie vereiste
De route berekening moet werken voor alle gebruikers, ook niet-ingelogde. Verwijder de auth check of maak deze optioneel.

| Bestand | Wijziging |
|---------|-----------|
| `supabase/functions/calculate-route/index.ts` | Auth optioneel maken |
| `supabase/functions/calculate-travel-time/index.ts` | Auth optioneel maken |

### Fix 4: useRouteCalculation verbeteringen
- Reduceer debounce van 500ms naar 300ms
- Voeg `useMemo` toe voor stops array vergelijking
- Betere abort handling

| Bestand | Wijziging |
|---------|-----------|
| `src/hooks/useRouteCalculation.ts` | Optimized debouncing en memoization |

### Fix 5: VehicleStep query caching
Gebruik React Query voor vehicle fetching met caching, zodat herhaalde queries vermeden worden.

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/steps/VehicleStep.tsx` | Vervang useState/useEffect door useQuery |

### Fix 6: BookingContext optimalisatie
- Gebruik `useCallback` voor alle setter functies
- Split context in meerdere contexten voor betere performance

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/BookingContext.tsx` | Memoization van setters |

### Fix 7: Input optimalisatie in RouteTimeStep
- Voeg `transition` classes toe voor smoother animaties
- Optimaliseer de route info box rendering

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/steps/RouteTimeStep.tsx` | Smoother transitions |

---

## Technische Details

### forwardRef Pattern (Header/Footer)
```typescript
const Header = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  (props, ref) => {
    // bestaande component code
    return <header ref={ref} ...>...</header>
  }
);
Header.displayName = "Header";
```

### useQuery voor Vehicles
```typescript
const { data: vehicles = [], isLoading } = useQuery({
  queryKey: ["available-vehicles", passengers],
  queryFn: async () => {
    const { data } = await supabase
      .from("vehicles")
      .select("*")
      .eq("status", "available")
      .gte("seats", passengers)
      .order("seats", { ascending: true });
    return data || [];
  },
  staleTime: 60000, // 1 minuut cache
});
```

### Edge Function Auth Fix
```typescript
// Optionele authenticatie - niet blokkeren
const authHeader = req.headers.get("Authorization");
let userId: string | null = null;

if (authHeader?.startsWith("Bearer ")) {
  const token = authHeader.replace("Bearer ", "");
  const { data } = await supabase.auth.getClaims(token);
  userId = data?.claims?.sub || null;
}

// Proceed zonder auth check te blokkeren
console.log("Route calculation for user:", userId || "anonymous");
```

---

## Verwacht Resultaat

Na implementatie:
- Geen console warnings meer
- Snellere respons bij adres invoer
- Route berekening werkt voor alle gebruikers
- Minder onnodige API calls
- Vloeienere animaties en transitions
- Betere caching van voertuigdata

---

## Prioriteit

1. **Kritiek**: Fix 3 (Auth check) - Breekt booking voor niet-ingelogde users
2. **Hoog**: Fix 2 + 4 (Debouncing) - Verbetert perceived performance
3. **Medium**: Fix 5 (Vehicle caching) - Reduceert database queries
4. **Laag**: Fix 1, 6, 7 - Polish en cleanup

