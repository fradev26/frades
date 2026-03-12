

## Plan: Self-Service Kiosk Page (`/selfservice`)

### Concept
A fullscreen, touch-optimized booking page for public kiosks. No authentication, no navigation, no header/footer. Reuses the existing `BookingContext` and booking components but strips away everything irrelevant for a kiosk scenario.

### What's included (from existing booking wizard)
- **Step 1**: Pickup address, destination address, date/time picker, passenger count
- **Step 2**: Vehicle selection with pricing
- **Step 3**: Contact details (email + phone) + Stripe card payment only

### What's excluded
- Login/authentication (fully guest mode)
- Wallet, cash, invoice, Apple Pay payment methods
- Flight number tracking
- Hourly booking mode (route-only for simplicity)
- Intermediate stops
- First-ride discount logic
- Demo mode banner
- All navigation (header, footer, sidebar, bottom nav)

### Kiosk-specific features
- Fullscreen layout with Frades Mobility branding at top
- Larger touch targets (bigger buttons, inputs)
- Auto-reset to step 1 after successful booking (with a 10-second confirmation screen)
- Idle timeout: reset after 2 minutes of inactivity
- Payment redirects back to `/selfservice?payment=success` instead of portal
- "Annuleer" (cancel) button always visible to restart

### Files to create/modify

**1. `src/pages/SelfService.tsx`** (new)
- Fullscreen kiosk container with logo
- Wraps a `SelfServiceWizard` in `BookingProvider`
- Shows confirmation screen on `?payment=success`, auto-resets after 10s
- Idle timeout resets the wizard after 2 min of no interaction

**2. `src/components/selfservice/SelfServiceWizard.tsx`** (new)
- Simplified 3-step wizard reusing `RouteTimeStep`, `VehicleStep`
- Custom payment step that only shows Stripe (card) + contact fields
- Larger step indicator, bigger navigation buttons
- Forces `mode = "route"`, hides hourly toggle
- Cancel/restart button in header

**3. `src/components/selfservice/KioskPaymentStep.tsx`** (new)
- Stripped-down version of `PaymentStep`: only email, phone, and Stripe card
- No wallet, cash, invoice, Apple Pay options
- Price summary displayed prominently

**4. `src/App.tsx`** (modify)
- Add public route: `<Route path="/selfservice" element={<SelfService />} />`
- No `ProtectedRoute` wrapper (public access)

### Layout
```text
┌──────────────────────────────┐
│        FRADES MOBILITY       │  ← Logo + brand
│     Boek hier uw chauffeur   │
├──────────────────────────────┤
│  ●──────●──────○             │  ← Step indicator
│  Route   Voertuig  Betaling  │
├──────────────────────────────┤
│                              │
│   [Current step content]     │  ← Reused/adapted components
│   (larger touch targets)     │
│                              │
├──────────────────────────────┤
│  [Annuleer]      [Volgende]  │  ← Big kiosk buttons
└──────────────────────────────┘
```

### Payment flow
The kiosk wizard uses the same `create-ride-payment-intent` edge function but redirects `return_url` to `/selfservice?payment=success`. The confirmation screen shows a checkmark animation, then auto-resets.

