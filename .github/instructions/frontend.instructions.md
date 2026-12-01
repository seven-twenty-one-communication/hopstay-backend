---
applyTo: "apps/**,packages/**"
---

# Frontend Engineering Instructions (`apps/**`, `packages/**`)

1. **Design Tokens First:**
   - Import colours, spacing (`8pt` grid), radii, and typography from `@travellgo/design-tokens`.
   - Follow the approved TravelGo palette: `#F36B45` (Primary Orange), `#172B3A` (Deep Navy), `#F7F4EF` (Warm Cream), `#E5E9E8` (Soft Grey), `#FFFFFF` (White).

2. **Component Architecture:**
   - Keep UI primitives reusable in `components/ui/` with well-typed props (`variant`, `size`, `loading`, `disabled`, `error`).
   - Separate presentation components from data-fetching hooks/services.

3. **Currency, Numbers & Dates (India `en-IN`):**
   - Backend APIs transmit money in integer **paise**. Convert and render via a shared INR formatter (`Intl.NumberFormat('en-IN')`) prefixed with `₹`.
   - Always apply `tabular-nums` (`font-variant-numeric: tabular-nums` / `fontVariant: ['tabular-nums']`) on prices, totals, dates, and ratings.
   - Format dates in `DD MMM` / `DD MMM YYYY` (IST-aware) rather than US `MM/DD/YYYY`.

4. **Strict Truthfulness & States:**
   - Every async view MUST implement **Loading** (skeleton), **Empty**, **Error** (with Retry), and **Success** states.
   - Never display a confirmed booking pass or success toast until the backend confirms the booking state.
   - Never call Google Places Search/Autocomplete APIs; use TravelGo's internal location search endpoints.

5. **Validation & TypeScript:**
   - Zero `any` types. Validate user inputs (e.g., `+91` 10-digit Indian mobile, email, date ranges `checkOut > checkIn`) before submission and show accessible inline errors.
   - Run `npm run validate` (or workspace `lint` + `typecheck`) before finishing changes.
