# Payment Flow Screen Specification

> **Document Scope:** Complete Indian payment experience — Payment Method Selection (UPI, Cards, Netbanking, Wallets), Gateway Processing/Verification, Backend-Confirmed Booking Success, Payment Failure Recovery, Cancellation Initiated Refund, and Refund Status Tracking.  
> **Critical Rule:** **NEVER show Booking Confirmation / Success until the TravelGo backend verifies payment AND confirms the booking state (`CONFIRMED`).** Gateway SDK callbacks alone are untrusted until backend verification succeeds.  
> **Related Docs:** [Booking Flow](./booking-flow.md) · [Trips](./trips.md) · [Payment & Ledger Architecture](../01_architecture/PAYMENT-AND-LEDGER.md)

---

## 1. Screen Purpose
Enable fast, secure INR (`₹`) payment via India's most trusted rails (UPI Intent/Collect, RuPay/Visa/Mastercard, Netbanking), transparently verify payment status with TravelGo's backend before declaring success, and provide resilient handling for failed payments, cancellations, and refund tracking.

## 2. Target User
- Authenticated travellers completing payment for a held stay (`PENDING_PAYMENT` booking).
- Travellers viewing refund status after a booking cancellation.

## 3. Entry Points
- Tapping `Proceed to Pay` in **Booking Flow** (`bookingId`, `lockExpiresAt`, `totalPayablePaise`).
- Tapping `Retry Payment` from a `PENDING_PAYMENT` / `PAYMENT_FAILED` trip in **Trips** (if hold is still valid or re-quoted).
- Tapping `View Refund Status` inside a cancelled booking in **Trips**.

## 4. Layout & Visual Hierarchy

### 4.1 Payment Method Selection Screen (Step 2 of 2)
1. **Top Bar & Hold Timer Strip:**
   - Back arrow, Title: *"Choose Payment Method"*, `Step 2 of 2`.
   - Warm Cream (`#F7F4EF`) / Warning Amber (`#C87A19` when `< 2 min`) countdown bar: `"Room held for 09:42 · Total ₹16,128"`.
2. **Recommended Indian Payment Methods (`#FFFFFF` cards, `16px` radius, `1px` `#E5E9E8`):**
   - **UPI (Zero Convenience Fee Highlight):**
     - One-tap installed UPI App chips (`GPay`, `PhonePe`, `Paytm`, `BHIM`) via UPI Intent + `"Or enter UPI ID (e.g., name@okaxis)"` input with `Verify & Pay`.
   - **Credit / Debit Cards (Visa, Mastercard, RuPay):**
     - Standard gateway checkout / tokenized card entry (never raw PAN stored on TravelGo app).
   - **Netbanking (Major Indian Banks):**
     - Quick tiles for HDFC, ICICI, SBI, Axis, Kotak + `"All Banks"` dropdown.
   - **Wallets / EMI (if enabled by gateway):** Collapsed secondary option.
3. **Trust & Security Footer:**
   - Lock icon + `"256-bit encrypted · Payments processed via RBI-compliant gateway · INR (₹)"`.
   - Sticky bottom `Pay ₹16,128` button (`#F36B45`, `48px` height).

### 4.2 Payment Processing & Backend Verification Screen (Interstitial — Non-Dismissible)
- **Canvas:** Clean `#FFFFFF` centered state.
- **Visual:** Animated TravelGo progress ring (`#F36B45` on `#E5E9E8` track).
- **Two-Stage Honest Copy:**
  - Stage 1 (Gateway active): *"Completing payment with your bank / UPI app..."*
  - Stage 2 (Gateway returned; polling TravelGo backend): *"Confirming your reservation with Mewar Courtyard Haveli... Do not press back or close the app."*

### 4.3 Booking Confirmed Screen (Shown ONLY after Backend `status === "CONFIRMED"`)
- **Canvas:** Warm Cream (`#F7F4EF`) with `#FFFFFF` confirmation card.
- **Header:** Success Green (`#1E7E4E`) checkmark badge, *"Booking Confirmed!"*, Booking Reference `TG-2026-84921` (copyable).
- **Summary Card:** Stay photo, *"Mewar Courtyard Haveli, Udaipur"*, `18–21 Dec 2026`, `2 Adults`, `Paid ₹16,128 via UPI`, host check-in instructions summary, and `"GST Tax Invoice emailed to aarav.sharma@example.in"`.
- **Actions:** Primary `#F36B45` CTA `View Trip Details` (routes to `Trips` detail) + Secondary outline `Download Receipt / Invoice` + `Explore Local Rides in Udaipur`.

### 4.4 Payment Failure / Timeout Screen
- **Visual:** Crimson (`#C93B3B`) alert icon, Title: *"Payment didn't go through"* (or *"Waiting for bank confirmation"* if ambiguous pending).
- **Context:** Clear reason from gateway/backend (e.g., *"UPI request expired or was declined by your bank. No amount has been charged (if debited, banks auto-refund within 3–5 business days)."*).
- **Actions:** Primary `#F36B45` `Try Another Payment Method` (returns to Payment Method Selection if hold is still active) + Secondary `Contact Support`.

### 4.5 Refund Status Sheet / View (Linked from Cancellation or Trips)
- **Header:** `"Refund Tracker · Booking #TG-2026-84921"`
- **Summary:** Refund Amount `₹14,400` *(Illustrative)* to original payment method (`UPI — Google Pay`).
- **4-Step Vertical Timeline:**
  1. `Cancellation Confirmed` (`12 Dec, 11:15 AM` — Green `#1E7E4E`)
  2. `Refund Initiated by TravelGo` (`12 Dec, 11:16 AM` — Green `#1E7E4E`)
  3. `Processing with Bank / UPI` (`Est. 5–7 business days` — Active `#F36B45`)
  4. `Credited to Account` (`Pending` — `#E5E9E8`)
- Reference ID (`UTR / Gateway Refund ID: rfnd_P9xK2...`) copyable for bank follow-up.

## 5. Components
- `HoldCountdownBanner`
- `UpiIntentMethodSelector` + `VpaInputRow`
- `PaymentMethodAccordionGroup`
- `BackendVerificationSpinnerView`
- `BookingConfirmedReceiptCard`
- `PaymentFailedRecoveryCard`
- `RefundTimelineTracker`

## 6. User Interactions
- **Select UPI App (`GPay`/`PhonePe`):** Launches OS UPI Intent chooser or Razorpay Checkout SDK; upon return, immediately triggers TravelGo backend status verification polling.
- **Tap `Back` during Payment Selection:** Shows confirmation modal (*"Pause payment? Your room hold remains active until 10:15 PM IST."*).
- **Disable Hardware Back** during `BackendVerificationSpinnerView` to avoid orphaned UI state (if user force-closes app, backend webhook reconciles booking and updates `Trips`).
- **Tap `Copy Booking ID` / `Copy Refund ID`:** Copies to clipboard and displays subtle `"Copied"` toast.

## 7. Navigation Behaviour
- `BookingConfirmed` replaces Checkout & Payment screens in stack (`navigation.replace` / reset checkout sub-stack) so pressing Back from Confirmation returns cleanly to `TripsTab` or `ExploreTab` — NEVER back into the payment form (preventing accidental double payment!).

## 8. Data Required
- `bookingId`, `bookingReference`, `lockExpiresAt`, `totalPayablePaise`, `currency: "INR"`.
- Payment Order payload from TravelGo backend (`paymentOrderId`, `gatewayOrderId`, `gatewayKey`, `prefill`).
- Payment Verification polling state (`paymentStatus`: `INITIATED | AUTHORIZED | CAPTURED | FAILED`, `bookingStatus`: `PENDING_PAYMENT | CONFIRMED | EXPIRED | CANCELLED`).
- Refund payload (`refundId`, `refundAmountPaise`, `originalMethodLabel`, `status`, `timelineEvents[]`, `utrNumber`).

## 9. Proposed API Dependencies
All Payment endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `POST /api/v1/payments/orders` *(Proposed API Contract — Not Yet Implemented)*
   - Creates gateway payment order bound to `bookingId` and `totalPayablePaise`.
2. `POST /api/v1/payments/verify` *(Proposed API Contract — Not Yet Implemented)*
   - Verifies gateway signature/payment ID server-side and checks/transitions booking to `CONFIRMED`.
3. `GET /api/v1/payments/bookings/{bookingId}/status` *(Proposed API Contract — Not Yet Implemented)*
   - Polling fallback (every `2s` up to `30s`) to reconcile webhook-confirmed UPI payments before displaying success.
4. `GET /api/v1/payments/bookings/{bookingId}/refund` *(Proposed API Contract — Not Yet Implemented)*
   - Returns itemized refund amount, gateway refund ID, and timeline milestones.

## 10. Loading State
- **Creating Payment Order:** Button shows `"Starting secure checkout..."`.
- **Post-Gateway Verification:** Full-screen non-dismissible verification loader (`Stage 2`) polling backend up to 30 seconds before transitioning to either Confirmed or Pending Reconciliation state.

## 11. Empty State
- **No Saved Cards / UPI IDs:** Cleanly shows standard UPI app icons and `"Enter UPI ID"` prompt without clutter.
- **No Refund Applicable (Non-refundable late cancellation):** Refund tracker clearly displays `₹0 Refundable` with exact policy breakdown (`"Cancelled within 24h of check-in — non-refundable per property policy"`).

## 12. Error State
- **Hold Timer Expired (`00:00`) Before Payment:** Lock payment button, display `"Your 10-minute room hold expired"` with `Re-check Availability` button returning to `BookingFlow`.
- **Payment Debited but Backend Still Pending after 30s Polling:** Show honest Amber (`#C87A19`) state *"Payment received by bank — finalizing confirmation"*. Explain *"Do not pay again. Check Trips in 2–3 minutes; if unconfirmed, any debited amount is auto-refunded."* -> `Go to Trips`.
- **Signature / Payment Declined:** Show Failure screen with `Try Another Payment Method`.

## 13. Success State
- Backend returns `bookingStatus === "CONFIRMED"` and `paymentStatus === "CAPTURED"`: renders `Booking Confirmed!` screen with `TG-2026-84921`, GST invoice note, and `View Trip Details` CTA.

## 14. Validation Rules
- **UPI VPA Format:** `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$` validated before invoking UPI Collect.
- **Amount Integrity:** Client never passes a payable amount to gateway; gateway `orderId` created by backend binds exact paise amount.
- **Anti-Double-Pay Guard:** Once `bookingStatus === "CONFIRMED"`, all payment buttons for that `bookingId` are permanently disabled.

## 15. Accessibility
- Countdown timer announces milestones at `5 min`, `2 min`, and `30 sec` (not every second, to avoid TalkBack spam).
- Processing screen announces `"Confirming your reservation, please wait"`.
- Confirmation screen focuses on `"Booking Confirmed, reference TG-2026-84921"`.

## 16. Responsive Behaviour
- **Small Phones (`320–360px`):** UPI app grid adapts `4` across -> `2x2` grid; summary amount remains visible above fold.
- **Tablets (`>= 768px`):** Payment methods panel centered (`540px` max width) over Warm Cream (`#F7F4EF`).

## 17. Acceptance Criteria
- [ ] Displays active 10-minute hold timer and exact INR payable (`₹`) matching Booking Flow.
- [ ] Supports Indian UPI Intent/VPA, Cards, and Netbanking options cleanly.
- [ ] NEVER renders Booking Confirmed screen until backend `verify` / `status` API returns `CONFIRMED`.
- [ ] Handles `Payment Failed`, `Hold Expired`, and `Pending Bank Reconciliation` states honestly without encouraging duplicate payments.
- [ ] Pressing Back from Confirmation screen cannot re-open the payment sheet.
- [ ] Refund status view clearly displays refunded INR amount, original method, UTR/reference, and timeline steps.
