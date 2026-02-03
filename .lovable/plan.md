
# Booking Wizard Redesign Plan
## 3-Step Wizard with Route/Hourly Modes, Multi-Stop Support, and In-App Stripe Payment

---

## Overview

This plan transforms the current simple booking form into a professional 3-step wizard matching the FRADES UI design. The system supports two booking modes (Route and Hourly), multiple stops, and integrates Stripe for in-app payments without leaving the website.

---

## Phase 1: Component Architecture

### New File Structure
```text
src/components/booking/
  BookingWizard.tsx          # Main wizard container
  BookingModeToggle.tsx      # Route/Hour toggle at top
  WizardStepIndicator.tsx    # Step 1-2-3 visual indicator
  WizardNavigation.tsx       # Previous/Next buttons
  steps/
    RouteTimeStep.tsx        # Step 1: Locations & timing
    VehicleStep.tsx          # Step 2: Vehicle selection
    PaymentStep.tsx          # Step 3: Contact & payment
  LocationInputWithStops.tsx # Enhanced location input with + button for stops
  VehicleCard.tsx            # Selectable vehicle card
  PaymentMethodCard.tsx      # Payment method selector (Visa, MC, Amex)
```

### State Management with Context
A `BookingContext` will manage all wizard state to avoid prop drilling:

- **Booking Mode**: "route" or "hourly"
- **Current Step**: 1, 2, or 3
- **Route Data**:
  - Pickup address
  - Stops array (for multi-stop support)
  - Final destination
  - Date and time
- **Hourly Data**:
  - Pickup address
  - Duration in hours
  - Date and time
- **Vehicle Selection**: Selected vehicle ID and calculated price
- **Contact Info**: Email and phone
- **Payment Method**: Selected payment type

---

## Phase 2: Step 1 - Route & Time

### UI Components

**Booking Mode Toggle (top)**
- Two-segment toggle: "Route" with car icon, "Hour" with clock icon
- Pill-style selector matching the screenshot design
- Active state: filled background, inactive: transparent

**Step Indicator**
- Three circles with icons: MapPin (Route & Time), Car (Vehicle), CreditCard (Payment)
- Active step: Black filled circle with white icon
- Completed: Gray circle with checkmark
- Future: Light gray circle with gray icon

**Route Mode Form Fields**
1. Pick-up Address input with location icon
2. "To" destination input
3. "+ Add stop" button for multi-stop routes (appears below destination)
4. Date picker (dd/mm/yyyy format)
5. Time picker with "Now" quick-select button

**Hourly Mode Form Fields**
1. Pick-up Address input
2. Duration selector (dropdown: 2h, 3h, 4h, 5h, 6h, 8h, custom)
3. Date picker
4. Time picker with "Now" button

### Multi-Stop Logic
- Maximum 5 intermediate stops
- Each stop shows a numbered indicator (1, 2, 3...)
- Remove button (X) on each stop
- Stops affect price calculation (additional km)

---

## Phase 3: Step 2 - Vehicle Selection

### Vehicle Cards Design
Each vehicle card displays:
- Vehicle image (stored in database or placeholder)
- Model name (e.g., "Toyota Corolla Touring")
- Passenger capacity with icon
- Availability status (green "Available" badge)
- Calculated price based on route/hours
- "Select" button (black, rounded)

### Database Integration
Query the `vehicles` table to fetch available vehicles:
- Filter by `status = 'available'`
- Filter by `seats >= requested passengers`
- Check `calendar_entries` for availability at requested time

### Price Calculation Logic
Use `pricing_config` table values:
- **Route mode**: base_price + (distance_km * price_per_km) + (duration_min * price_per_minute)
- **Hourly mode**: base_price + (hours * hourly_rate)
- Apply surcharges: night (22:00-06:00), weekend, airport

---

## Phase 4: Step 3 - Payment

### Contact Information Section
- Email input (required, validated)
- Phone number input with Belgian format (+32...)
- Both fields validated with Zod schema

### Payment Method Selection
Three selectable cards:
1. **Visa** - Visa credit and debit cards
2. **Mastercard** - Mastercard credit and debit cards  
3. **American Express** - American Express cards

Selection shows blue border and checkmark on active card.

### Stripe Integration

**Why Stripe Elements (embedded)**:
- Payment happens in-app without redirect
- PCI-compliant card collection
- Supports 3D Secure authentication
- Professional, trusted UI

**Implementation Flow**:
1. User selects payment method and enters details
2. On "Confirm & Pay" click:
   - Create ride record in database (status: pending)
   - Call edge function to create Stripe PaymentIntent
   - Use Stripe.js to confirm payment
   - On success: update ride status to confirmed
   - Show success screen with booking reference

---

## Phase 5: Database Updates

### New Columns for Rides Table
```sql
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS
  booking_mode TEXT DEFAULT 'route',
  hourly_duration INTEGER,
  stops JSONB DEFAULT '[]'::jsonb,
  stripe_payment_intent_id TEXT,
  payment_status TEXT DEFAULT 'pending',
  customer_email TEXT;
```

### Vehicle Images
```sql
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS
  image_url TEXT;
```

---

## Phase 6: Edge Functions

### 1. calculate-price
Calculates ride price based on:
- Pickup, destination, and stops (geocoding for distance)
- Booking mode (route vs hourly)
- Date/time for surcharges
- Vehicle type

### 2. create-payment-intent
Creates Stripe PaymentIntent:
- Receives: ride_id, amount, customer_email
- Creates or retrieves Stripe customer
- Returns client_secret for frontend

### 3. confirm-booking
Webhook to handle payment confirmation:
- Updates ride.payment_status
- Sends confirmation email (future enhancement)

---

## Phase 7: Stripe Setup

**Required Actions**:
1. Enable Stripe integration via Lovable connector
2. Install `@stripe/stripe-js` and `@stripe/react-stripe-js`
3. Configure webhook endpoint for payment events

**Frontend Components**:
- `Elements` provider wrapping payment step
- `CardElement` or `PaymentElement` for card input
- Custom styling to match FRADES theme

---

## Implementation Order

| Step | Task | Priority |
|------|------|----------|
| 1 | Create BookingContext and wizard shell | High |
| 2 | Build Step 1: Route & Time with toggle | High |
| 3 | Build Step 2: Vehicle cards with DB query | High |
| 4 | Add database migration for new columns | High |
| 5 | Create calculate-price edge function | High |
| 6 | Enable Stripe and build Step 3: Payment | High |
| 7 | Create payment edge functions | High |
| 8 | Add multi-stop support to Step 1 | Medium |
| 9 | Add hourly booking mode | Medium |
| 10 | Error handling and loading states | Medium |

---

## Technical Considerations

### Validation
- All inputs validated with Zod schemas
- Email format validation
- Belgian phone format validation
- Date must be in future
- Minimum 1 hour advance booking

### Security
- Payment handled entirely by Stripe
- No card data stored in database
- RLS policies protect ride data
- Edge functions use service role for sensitive operations

### Guest vs Authenticated Booking
- Guests can book with email/phone only
- Authenticated users get booking history
- Stripe customer linked to user profile if logged in

---

## Visual Summary

```text
+------------------------------------------+
|    [ Route ]     |     [ Hour ]          |  <- Mode Toggle
+------------------------------------------+
|                                          |
|   (o)  Route & Time                      |
|   ( )  Vehicle                           |  <- Step Indicator (Side by side)
|   ( )  Payment                           |
|                                          |
+------------------------------------------+
|                                          |
|         Book Your Ride                   |
|                                          |
|   Pick-up Address                        |
|   [________________________]             |
|                                          |
|   To                                     |
|   [________________________]             |
|                                          |
|   + Add stop                             |
|                                          |
|   Date              Time                 |
|   [dd/mm/yyyy]      [--:--]   [Now]      |
|                                          |
+------------------------------------------+
|  [ < Previous ]           [ Next > ]     |
+------------------------------------------+
```
