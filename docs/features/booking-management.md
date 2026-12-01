# Feature Specification: Accommodation Booking Management

**Feature ID:** `FEAT-06`  
**Status:** Proposed / Phase 06 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** Checkout Flow (`Explore` -> Stay Detail -> `Reserve & Pay`), `Trips` tab (Upcoming / Past / Cancelled Bookings & Booking Detail), Host Bookings (`Profile` -> `Host Dashboard` -> `Bookings`)  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Phase 06 Accommodation Booking](../04_phases/phase-06-accommodation-booking.md) | [Payment Integration](payment-integration.md) | [Availability & Pricing](availability-and-pricing.md)

---

## 1. Feature Overview & Business Rules

Booking Management orchestrates the end-to-end accommodation reservation lifecycle from pre-payment inventory hold through confirmation, check-in details, host acceptance (for Request-to-Book listings), cancellation, and post-stay completion.

### Critical Integrity & State Rules
1. **Never Display Booking Success Before Backend Confirmation:** The UI MUST **never** show `"Booking Confirmed"` based on client-side redirect, payment widget callback alone, or optimistic state. Confirmation is displayed **only** after the backend verifies both payment capture/authorization and PostgreSQL booking state transition to `CONFIRMED`.
2. **Independent Booking & Payment States:**
   - **Booking State Machine:** `HOLD_PENDING_PAYMENT` -> `AWAITING_HOST_APPROVAL` (if Request-to-Book) -> `CONFIRMED` -> `CHECKED_IN` -> `COMPLETED`; terminal alternatives: `EXPIRED`, `PAYMENT_FAILED`, `DECLINED_BY_HOST`, `CANCELLED_BY_GUEST`, `CANCELLED_BY_HOST`.
   - **Payment State Machine:** Tracked independently (`INITIATED`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`).
3. **Concurrency Control (Correctness in PostgreSQL):** Redis distributed locks (`lock:property:{id}:{date}`, 10-minute TTL) reduce checkout contention, while **PostgreSQL transactions and exclusion/locking constraints** serve as the authoritative correctness boundary against double bookings.
4. **No Traveller Aadhaar/PAN/Selfie at Booking:** Travellers enter only guest contact details (pre-filled from authenticated account), arrival time estimate, and optional special requests. (Standard physical hotel/homestay check-in ID laws apply at the property front desk per house rules, not via TravelGo registration KYC.)
5. **Cancellation Policy Snapshot:** Every booking freezes the exact cancellation tier (`FLEXIBLE`, `MODERATE`, `STRICT` — final exact tier definitions open/configurable) and refund schedule at booking time.

---

## 2. User Journeys (Mermaid Diagrams)

### 2.1 Property Booking Flow (Instant Book & Request-to-Book + Alternate/Error Scenarios)

```mermaid
flowchart TD
    A["Authenticated Traveller taps 'Reserve' on Property Detail"] --> B["Review Checkout Screen: Dates, Guests, Itemized INR Breakdown, House Rules, Cancellation Policy"]
    B --> C{"Guest Input & Auth Valid?"}
    C -- "Not Logged In" --> C1["Route to OTP Auth Gate -> Return to Checkout with preserved dates/guests"]
    C1 --> B
    C -- "Missing Guest Phone/Name or Unchecked House Rules" --> C2["Highlight missing fields in #F36B45"]
    C2 --> B
    C -- "Valid" --> D["Tap 'Proceed to Pay' -> POST /api/v1/bookings/stays/hold (Idempotency-Key)"]
    D --> E{"Backend Availability + Concurrency Check"}
    E -- "409 Date Conflict (Another guest locked/booked dates)" --> E1["Show 'Dates no longer available' modal + CTA to pick new dates or view similar stays"]
    E -- "409 Price Changed Since Quote" --> E2["Show updated INR total -> Require guest re-confirmation before payment"]
    E2 --> B
    E -- "201 Created (HOLD_PENDING_PAYMENT, 10-min TTL)" --> F["Initiate Razorpay / Payment Gateway Order (see payment-integration.md)"]
    F --> G{"Backend Payment & Hold Verification"}
    G -- "Hold Expired (>10 min) Before Payment" --> G1["Booking marked EXPIRED; if late payment captured, auto-trigger full refund & notify guest"]
    G -- "Payment Failed / Cancelled by User" --> G2["Offer Retry Payment (within remaining TTL) or Cancel Hold"]
    G -- "Backend Verifies Payment + Booking" --> H{"Listing Booking Mode?"}
    H -- "Instant Book" --> I["Backend transitions Booking -> CONFIRMED; reveals exact street address & host contact"]
    H -- "Request to Book" --> J["Backend transitions Booking -> AWAITING_HOST_APPROVAL (24h host SLA)"]
    J --> K{"Host Decision within 24h?"}
    K -- "Host Accepts" --> I
    K -- "Host Declines or 24h SLA Expires" --> K1["Booking -> DECLINED_BY_HOST / EXPIRED; full automatic refund initiated"]
    I --> L["Render Confirmed Booking Screen + Add to Trips Tab + Send Confirmation Notification"]
```

### 2.2 Booking Cancellation & Refund Flow (with Alternate & Error Scenarios)

```mermaid
flowchart TD
    A["Traveller opens Upcoming Booking in Trips Tab"] --> B["Tap 'Cancel Booking'"]
    B --> C["GET /api/v1/bookings/{bookingId}/cancellation-preview"]
    C --> D{"Eligible for Self-Service Cancellation?"}
    D -- "Already Checked-In / Completed / Already Cancelled" --> D1["Hide/Disable Cancel CTA; show Support Contact option"]
    D -- "Eligible" --> E["Display Cancellation Summary Sheet: Original Paid ₹, Policy Deduction ₹, Net Refund ₹, SLA (5-7 business days)"]
    E --> F{"Traveller Action"}
    F -- "Keep Booking" --> G["Close Sheet -> Return to Booking Detail"]
    F -- "Select Cancellation Reason & Tap 'Confirm Cancellation'" --> H["POST /api/v1/bookings/{bookingId}/cancel (Idempotency-Key)"]
    H --> I{"Backend State & Refund Initiation"}
    I -- "409 State Changed (e.g., Check-in started concurrently)" --> I1["Refresh booking state & show updated eligibility message"]
    I -- "502 Gateway Refund API Error" --> I2["Booking marked CANCELLED; Refund marked REFUND_RETRY_PENDING; alert ops & show support reference"]
    I -- "200 OK (Booking CANCELLED_BY_GUEST, Refund Initiated)" --> J["Update Booking Badge to Cancelled + Show Refund Tracking Reference & Timeline in Trips Tab"]
```

---

## 3. Trips Tab & Post-Booking Experience

- **Trips Tab Structure (Bottom Nav #4):**
  - **Upcoming:** Countdown pill (`In 4 days`), cover photo, property name (*Sea Breeze Cottage, Assagao — Illustrative*), check-in/out dates, booking reference (`TG-STAY-849201`), quick actions: `Get Directions` (opens native map with backend coordinates — no Places API), `Message / Call Host` (masked or post-confirm contact), `View Price Receipt`, `Cancel Booking`.
  - **Pending Approval:** Amber `#F36B45` status pill showing host response deadline countdown.
  - **Past:** Completed stays with `Write a Verified Review` CTA (post-Phase 08/13) and `Book Again`.
  - **Cancelled:** Shows cancellation timestamp and live refund status (`Refund Initiated` -> `Refund Credited`).

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`POST /api/v1/bookings/stays/hold`** — *Proposed API Contract (Not Yet Implemented)*
   - Requires `Idempotency-Key` header. Acquires PostgreSQL transaction lock + Redis advisory hold (`10 min` TTL), freezes price/tax/commission snapshot, returns `bookingId`, `holdExpiresAt`, and `totalPayablePaise`.
2. **`GET /api/v1/bookings/{bookingId}`** — *Proposed API Contract (Not Yet Implemented)*
   - Authorizes owner traveller, owning host, or scoped admin; returns full booking state, independent payment state, masked/revealed address based on `CONFIRMED` status, and itemized snapshot.
3. **`GET /api/v1/bookings?scope=UPCOMING|PAST|CANCELLED`** — *Proposed API Contract (Not Yet Implemented)*
   - Powers the `Trips` tab with paginated booking summaries.
4. **`GET /api/v1/bookings/{bookingId}/cancellation-preview`** — *Proposed API Contract (Not Yet Implemented)*
   - Computes exact refund paise based on booking-time policy snapshot and current IST timestamp.
5. **`POST /api/v1/bookings/{bookingId}/cancel`** — *Proposed API Contract (Not Yet Implemented)*
   - Transitions booking atomically, releases future calendar dates, and enqueues gateway refund.
6. **`POST /api/v1/host/bookings/{bookingId}/decision`** — *Proposed API Contract (Not Yet Implemented)*
   - Allows host to `ACCEPT` or `DECLINE` `AWAITING_HOST_APPROVAL` reservations.

---

## 5. Acceptance Criteria

1. Concurrent checkout attempts by two travellers for overlapping dates at the same property result in exactly one `HOLD_PENDING_PAYMENT` and a clear `409 Conflict` for the second traveller.
2. The UI never displays a confirmed booking screen until `GET /api/v1/bookings/{bookingId}` or verified backend confirmation returns `status: CONFIRMED` (or `AWAITING_HOST_APPROVAL` for Request-to-Book).
3. If a 10-minute checkout hold expires before payment completes, dates automatically release back to `AVAILABLE`.
4. Cancelling a confirmed booking shows the exact INR refund calculation prior to confirmation and updates refund tracking state independently of booking cancellation state.
5. Exact property street address and host phone remain hidden until booking reaches `CONFIRMED`.
