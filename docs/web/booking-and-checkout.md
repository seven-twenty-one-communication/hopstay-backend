# Screen Specification: Booking & Checkout (`/checkout/[holdId]`)

**Cross-References:** [Web Overview](./web-overview.md) · [Property Details](./property-details.md) · [Trips](./trips.md) · [API Documentation](../03_api/API-DOCUMENTATION.md)

---

## 1. Screen Purpose

Guide an authenticated traveller from an active reservation hold (`/checkout/[holdId]`) through guest contact review, server-verified INR price & tax breakdown, online payment initiation, **asynchronous backend payment reconciliation**, and final confirmed Travel Pass presentation — strictly enforcing the rule that **booking success is NEVER displayed until backend confirms `CONFIRMED` status**.

## 2. Target User

- Authenticated travellers finalizing payment for a time-bounded stay reservation hold.

## 3. Entry Points

- Clicking `Reserve` on `/stays/[slug]` (after hold creation).
- Returning via active hold recovery link before the 10-minute hold expires.

## 4. Layout & Visual Hierarchy

Distraction-free checkout layout (minimal header with TravelGo logo + `Secure Checkout` lock badge + hold countdown pill; no footer, no mobile bottom nav):

1. **Top Progress & Hold Timer Bar (`#FFFFFF`, `1px` `#E5E9E8` border):**
   - Step indicator: `1. Review & Details` → `2. Payment` → `3. Verification & Confirmation`.
   - Live Hold Countdown Pill (e.g., `Hold expires in 09:42` in Deep Navy `#172B3A`, shifting to `#F36B45` warning under `02:00`).
2. **2-Column Checkout Layout (Desktop `>=1280px`):**
   - **Left Column (`58%`) — Interactive Checkout Steps:**
     - **Card 1: Your Trip Summary:** Check-in / Check-out dates, Guests (`2 Adults`), Room type, Cancellation Policy summary (`Free cancellation until 16 Dec 2026, 2:00 PM`).
     - **Card 2: Primary Guest Details (NO Mandatory KYC):**
       - Pre-filled from authenticated profile: `Full Name`, `Phone (+91...)` or `Email`.
       - Optional: `Special Requests / Arrival Time` (e.g., *"Arriving around 4 PM, vegetarian breakfast preference"*).
       - Optional GSTIN field (`"Add GST details for business travel"` — optional, collapsed by default).
       - Explicit clarity banner: *"No Aadhaar, PAN, or document upload is required to book on TravelGo. Standard property check-in rules apply at arrival."*
     - **Card 3: Payment Method & Gateway Initiation:**
       - Supported Indian rails notice: `UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, NetBanking, Wallets` via hosted/approved Payment Gateway (e.g., Razorpay).
       - Primary CTA (`#F36B45`): `Proceed to Pay ₹21,504` (labelled cleanly; no raw card storage on TravelGo).
   - **Right Column (`42%`, Sticky Summary Card `#FFFFFF`, `16px` radius):**
     - Property thumbnail, title (*Casa Sol Boutique Villa*), locality (*Anjuna, Goa*), star rating.
     - **Itemized Price & Tax Breakdown (`tabular-nums`):**
       - `₹6,400 × 3 nights` → `₹19,200`
       - `GST (12% — Section 9(5))` → `₹2,304` *(Illustrative)*
       - `Discount / Promo (if applied)` → `-₹0`
       - **Total Payable (INR)** → **`₹21,504`**
3. **Step 3A — Verification / Reconciliation State (`/checkout/[holdId]/verifying`):**
   - Displayed immediately after hosted gateway modal closes or returns.
   - Deep Navy (`#172B3A`) animated verification card: *"Verifying your payment with the bank and locking your reservation..."*
   - Polls backend booking/payment status (`GET /api/v1/bookings/{id}/status`) until `CONFIRMED`, `FAILED`, or timeout (`PENDING_RECONCILIATION`). **NEVER shows green checkmark or booking confirmation during client callback alone.**
4. **Step 3B — Backend-Confirmed Success State:**
   - Transitions only upon `bookingStatus === "CONFIRMED"` and `paymentStatus === "CAPTURED"`.
   - Renders Scapia-inspired matte **Deep Navy (`#172B3A`) Digital Travel Pass** with Booking Reference (`TG-STAY-849201`), exact unlocked property address, check-in/out times, total paid `₹21,504`, `View in Trips` CTA (`#F36B45`), and `Download Tax Receipt`.

## 5. Components

- `HoldCountdownBadge`: Synced with server `expiresAt` timestamp (resilient to client clock skew).
- `TripSummaryCard` & `GuestDetailsForm` (no Aadhaar/PAN/selfie fields).
- `ServerPriceBreakdownCard` (locked hold snapshot; never recalculated on client).
- `GatewayCheckoutLauncher` (opens server-created order in Razorpay / approved gateway checkout).
- `ReconciliationStatusPanel` (polls backend truth, handles late webhook recovery).
- `ConfirmedTravelPassCard` (rendered exclusively post-backend confirmation).

## 6. User Interactions

- Editing `Full Name`, `Email/Phone` (if missing from OTP channel), or `Arrival Note` inline.
- Clicking `Proceed to Pay` locks form, calls `POST /api/v1/payments/orders` with idempotency key, and opens hosted gateway modal.
- Completing or cancelling inside the payment modal transitions directly to `ReconciliationStatusPanel` (if completed) or returns to Card 3 with `"Payment was not completed — your hold is still active for 06:15"` (if dismissed).
- On confirmed pass: clicking `View My Trip` routes to `/trips/TG-STAY-849201`.

## 7. Navigation Behaviour

- Attempting browser back or tab close while payment/verification is in progress triggers standard `beforeunload` warning.
- Expired hold (`holdStatus === "EXPIRED"`) disables payment and provides one-click `Check availability again` back to `/stays/[slug]`.
- Confirmed booking replaces history entry (`router.replace`) so browser Back does not re-submit checkout.

## 8. Data Required

- Active Hold record (`holdId`, `expiresAt`, `propertySummary`, `roomType`, `checkIn`, `checkOut`, `guests`, `priceSnapshotPaise`: `baseSubtotalPaise`, `gstSlab`, `gstPaise`, `totalPayablePaise`, `cancellationPolicyText`).
- Authenticated user profile (`fullName`, `phone`, `email`).
- Gateway Order payload (`orderId`, `amountPaise`, `currency: "INR"`, `keyId`) + Status polling payload (`bookingStatus`, `paymentStatus`, `bookingRef`).

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/bookings/holds/{holdId}` — fetch locked hold & server price snapshot.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/payments/orders` — idempotent gateway order creation linked to `holdId`.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/payments/verify` — submits client gateway payload strictly as a *trigger* for server-side signature verification & capture check (not truth by itself).
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/bookings/holds/{holdId}/status` — authoritative polling endpoint confirming whether backend transaction + webhook reconciliation reached `CONFIRMED`.

## 10. Loading State

- Initial hold fetch displays clean Soft Grey (`#E5E9E8`) 2-column skeleton.
- `Proceed to Pay` enters spinner state (`"Creating secure payment order..."`).
- Verification screen shows calm Deep Navy (`#172B3A`) progress pulse (`"Confirming payment with gateway — please do not refresh"`).

## 11. Empty State

- Invalid or missing `holdId`: `"This checkout session could not be found."` + `Back to Explore` (`/explore`) and `View My Trips` (`/trips`).

## 12. Error State

- **Hold Expired (`410 Gone`):** Clear Warm Cream/White card: `"Your 10-minute reservation hold expired before payment completed."` + `Check Dates Again` CTA (`/stays/[slug]`).
- **Payment Failed (`FAILED` from backend):** `"Payment could not be completed. No booking was created. If any amount was debited, it will auto-refund per bank timelines."` + `Retry Payment` (if hold still active) or `Contact Support` (`/profile/support`).
- **Delayed Bank / Webhook Pending (`PENDING_RECONCILIATION` after 30s polling):** Honest, calm status: `"Your payment is taking slightly longer to confirm with your bank. We have NOT marked this failed—check your Trips page in 1–2 minutes or await SMS/email confirmation."` + `Go to Trips` button. **Never fakes confirmation.**

## 13. Success State

- Rendered **strictly** when `bookingStatus === "CONFIRMED"` and `paymentStatus === "CAPTURED"`:
  - Displays `TG-STAY-XXXXXX` Travel Pass, exact property address, host contact option, and tax breakdown.

## 14. Validation Rules

- `Full Name`: required, `2`–`80` chars.
- `Contact Phone` (`+91` 10-digit) and `Email`: at least the verified channel present, plus valid secondary contact email for tax receipt delivery.
- Optional `GSTIN`: validated against standard 15-char Indian GSTIN regex only if user expands optional business GST section.
- Payment amount sent to gateway MUST come from server `holdId` order creation (`BIGINT` paise), never client DOM values.

## 15. Accessibility

- Live hold countdown uses `aria-live="off"` normally and announces polite warnings at `2 minutes` and `30 seconds` remaining.
- Reconciliation polling screen uses `role="status"` and `aria-live="polite"`.
- Form errors link via `aria-describedby` with clear inline correction instructions.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 58/42 two-column layout with sticky right price summary card.
- **Tablet (`768px–1279px`):** Collapsible Property & Price Summary banner at top, full-width checkout cards below.
- **Mobile Web (`<768px`):** Compact collapsible `Total ₹21,504 (View breakdown)` header card, single-column guest details, mobile bottom nav hidden, sticky bottom payment bar (`Total ₹21,504` + `#F36B45` `Proceed to Pay`).

## 17. Acceptance Criteria

- [ ] Frontend NEVER displays "Booking Confirmed" until backend status endpoint confirms `CONFIRMED` + reconciled payment.
- [ ] Delayed bank confirmation transitions honestly to a `PENDING_RECONCILIATION` state rather than fake success or premature failure.
- [ ] No Aadhaar, PAN, selfie, or ID-document upload is required for ordinary traveller checkout.
- [ ] Server-computed INR price snapshot (tariff + GST slab) cannot be altered by client-side state.
- [ ] Hold expiration handles both pre-payment expiry and retry cleanly without double-booking.
