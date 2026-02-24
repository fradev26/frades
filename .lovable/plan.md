

# Business-gebruikers automatisch naar dashboard redirecten

## Wat verandert
Wanneer een ingelogde business-gebruiker (owner of rider) naar de homepagina (`/`) navigeert, wordt deze automatisch doorgestuurd naar `/business`. De gewone site blijft toegankelijk via directe links (services, FAQ, etc.), maar de standaard landingspagina is het business dashboard.

## Aanpak

### Bestand: `src/pages/Index.tsx`
Een redirect toevoegen bovenin de `Index` component:
- Als de gebruiker is ingelogd EN `isBusinessAccount` of `isBusinessRider` is `true`, dan `navigate("/business")` aanroepen via een `useEffect`
- Tijdens het laden (`isLoading`) wordt niets getoond of de normale pagina geladen
- Dit zorgt ervoor dat business-gebruikers die naar `/` gaan (bijv. via bladwijzer, logo-klik, of na page refresh) automatisch op hun dashboard landen

### Geen wijzigingen nodig in:
- `Auth.tsx` -- redirect na login werkt al correct
- `ProtectedRoute.tsx` -- bestaande logica blijft intact
- Andere pagina's -- directe navigatie naar service-pagina's, FAQ, etc. blijft gewoon werken

## Technisch detail

In `Index.tsx` wordt het volgende toegevoegd:

```typescript
const { user, isLoading, isBusinessAccount, isBusinessRider } = useAuth();
const navigate = useNavigate();

useEffect(() => {
  if (isLoading) return;
  if (user && (isBusinessAccount || isBusinessRider)) {
    navigate("/business", { replace: true });
  }
}, [user, isLoading, isBusinessAccount, isBusinessRider, navigate]);
```

`replace: true` voorkomt dat de gebruiker met de terugknop weer op `/` belandt en opnieuw wordt doorgestuurd.

