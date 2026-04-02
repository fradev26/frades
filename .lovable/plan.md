

## Plan: Admin pagina mobiel toegankelijk maken

### Probleem
De admin sidebar is op desktop een vast paneel, maar op mobiel is er **geen zichtbare knop** om het navigatiemenu te openen. De shadcn `Sidebar` component rendert op mobiel al als een Sheet (overlay), maar er ontbreekt een trigger-knop. Daarnaast zijn tabellen en content niet responsive.

### Oplossing

**1. `AdminLayout.tsx` — Mobiele menu-trigger toevoegen**
- Op mobiel: een hamburgermenu-knop (☰) tonen in een sticky topbar boven de content
- Deze knop roept `toggleSidebar()` aan vanuit de `useSidebar` context
- De sidebar opent dan als een Sheet-overlay (al ingebouwd in shadcn)
- Op desktop: geen wijziging, sidebar blijft zichtbaar

**2. `AdminLayout.tsx` — Content padding verkleinen op mobiel**
- `p-6` → `p-3 md:p-6` voor de main content area
- Zorgt voor meer ruimte op kleine schermen

**3. `AdminSidebar.tsx` — Sidebar sluiten na navigatie op mobiel**
- Na het klikken op een menu-item, automatisch `setOpenMobile(false)` aanroepen
- Voorkomt dat de overlay open blijft na navigatie

**4. Admin pagina's — Responsieve tabellen en grids**
- Tabellen wrappen in horizontaal scrollbare containers (`overflow-x-auto`)
- KPI-grids aanpassen: `grid-cols-2 md:grid-cols-4`
- Page titles verkleinen op mobiel: `text-2xl md:text-3xl`

### Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/admin/AdminLayout.tsx` | Mobiele topbar met menu-trigger + responsive padding |
| `src/components/admin/AdminSidebar.tsx` | Auto-close na navigatie op mobiel |
| `src/pages/admin/AdminInvoices.tsx` | Responsive tabel (overflow-x-auto) |
| `src/pages/admin/AdminRides.tsx` | Responsive tabel |
| `src/pages/admin/AdminCustomers.tsx` | Responsive tabel |
| `src/pages/admin/AdminDashboard.tsx` | Responsive titel |

### Technische aanpak

**AdminLayout — mobiele trigger:**
```tsx
function AdminMobileHeader() {
  const { toggleSidebar } = useSidebar();
  const isMobile = useIsMobile();
  if (!isMobile) return null;
  return (
    <div className="sticky top-16 z-30 flex items-center gap-2 border-b bg-background px-3 py-2 md:hidden">
      <Button variant="ghost" size="icon" onClick={toggleSidebar}>
        <Menu className="h-5 w-5" />
      </Button>
      <span className="text-sm font-semibold">Admin</span>
    </div>
  );
}
```

**AdminSidebar — auto-close op mobiel:**
```tsx
// Wrap NavLink onClick to close mobile sidebar
const { setOpenMobile, isMobile } = useSidebar();
const handleNavClick = () => { if (isMobile) setOpenMobile(false); };
```

