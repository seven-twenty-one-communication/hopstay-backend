# Screen Specification: Trips, Booking Details & Refunds (`/trips` & `/trips/[bookingRef]`)

**Cross-References:** [Web Overview](./web-overview.md) · [Booking & Checkout](./booking-and-checkout.md) · [Property Details](./property-details.md) · [Profile](./profile.md)

---

## 1. Screen Purpose

Give authenticated travellers a single authoritative hub (`/trips` and `/trips/[bookingRef]`) to view upcoming, past, and cancelled stays (plus any local rental enquiries), access Scapia-inspired Digital Travel Passes with unlocked exact check-in details, download GST tax invoices, initiate policy-transparent cancellations, track live refund progress, and submit verified post-stay reviews.

## 2. Target User

- Authenticated travellers with upcoming, active, past, or cancelled bookings (and/or local service vendor enquiries).

## 3. Entry Points

- Mobile Bottom Tab 4 (`Trips`).
- Desktop Header `Trips` link or User Menu `Trips & Bookings`.
- `View in Trips` CTA after confirmed checkout (`/checkout/[holdId]`).
- Email/SMS/WhatsApp booking notification deep link (`/trips/TG-STAY-849201`).

## 4. Layout & Visual Hierarchy

### Trips List (`/trips`)
1. **Header & Filter Tabs (`#FFFFFF` / `#F7F4EF`):**
   - `Upcoming` (default) · `Past` · `Cancelled` · `Local Rental Requests`.
2. **Upcoming Trips — Scapia-Inspired Digital Travel Pass Cards (`#172B3A` Deep Navy surface, `24px` radius):**
   - Subtle perforated ticket divider aesthetic.
   - Left/Top: Status pill (`CONFIRMED` in `#52765B` / emerald tint, or `PENDING RECONCILIATION` in `#F36B45` if bank confirmation pending), Booking Ref `TG-STAY-849201`, Property Title (*Casa Sol Boutique Villa, Anjuna, Goa*), Check-in / Check-out dates & times (`18 Dec 2:00 PM` → `21 Dec 11:00 AM`), Guest count (`2 Adults`).
   - Right/Bottom: Property thumbnail (`12px` radius), Total Paid (`₹21,504`), Primary action `View Pass & Directions` (`#F36B45`), Secondary `Message Host / Support`.
3. **Past & Cancelled Trips:** Clean White (`#FFFFFF`) cards with `#E5E9E8` borders, showing `Leave a Review` (for eligible completed stays) or `Refund Credited · ₹19,200` status pills.

### Booking Detail Page (`/trips/[bookingRef]`)
1. **Back Bar & Status Banner:** Booking Ref, Current Booking State (`CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`), and Independent Payment State (`CAPTURED`, `REFUND_INITIATED`, `REFUNDED`).
2. **2-Column Detail Layout (Desktop):**
   - **Left Column:**
     - **Digital Check-In Pass & Unlocked Location:** Exact street address, host check-in instructions/door code (if provided), internal Leaflet pin with `Open in Maps` link (hand-off URL, zero paid Places API).
     - **Host / Support Contact Card:** Approved in-app/masked contact channel for host & 24×7 TravelGo trip support.
     - **Cancellation & Modification Card:** Shows exact active cancellation tier (e.g., *"Cancel before 16 Dec 2:00 PM for 100% refund of ₹21,504"*).
     - **Cancellation & Refund Timeline (when cancelled):** 3-step live tracker (`Cancellation Confirmed` → `Refund Initiated to Original Method` → `Refund Credited · UTR/Ref #...`).
   - **Right Column (Financial & Invoice Summary):**
     - Itemized payment receipt in `₹` (`tabular-nums`), payment method summary (`UPI ••••@okaxis`), `Download Tax Invoice (PDF)` button.

## 5. Components

- `DigitalTravelPassCard`: Matte `#172B3A` card with `#FFFFFF` crisp typography and `#F36B45` primary action.
- `TripTabsBar`: `Upcoming (2)`, `Past (3)`, `Cancelled (1)`, `Rental Requests (1)`.
- `CancellationPreviewModal`: Fetches exact server-calculated refund amount (`Booking Total`, `Cancellation Deduction per Policy`, `Net Refundable Amount in ₹`) and requires explicit confirmation checkbox before calling cancel API.
- `RefundStatusStepper`: Visual 3-stage progress tracker with timestamps and gateway refund reference ID.
- `VerifiedReviewModal`: Unlocked strictly after `bookingStatus === "COMPLETED"`; overall star rating (1–5) + 6 sub-ratings + comment (max 1,000 chars).

## 6. User Interactions

- Switching tabs filters trips cleanly (`URL ?tab=past`).
- Clicking `View Pass & Directions` opens `/trips/[bookingRef]`.
- Clicking `Cancel Booking` opens `CancellationPreviewModal` displaying exact server-computed `₹` refund *before* committing cancellation.
- Confirming cancellation updates booking status to `CANCELLED` and immediately renders `RefundStatusStepper`.
- Clicking `Leave a Review` on a completed stay submits a verified guest review.

## 7. Navigation Behaviour

- Unauthenticated visitor visiting `/trips` sees clean prompt `"Sign in to view your upcoming trips and passes"` with inline OTP modal trigger (`POST /api/v1/auth/otp/request`).
- Clicking property title on a past trip navigates to `/stays/[slug]` for quick re-booking.
- Clicking `Get Help with this Trip` opens `/profile/support?bookingRef=TG-STAY-849201`.

## 8. Data Required

- Bookings list (`bookingId`, `bookingRef`, `bookingStatus`, `paymentStatus`, `propertySummary`, `roomType`, `checkIn`, `checkOut`, `guests`, `totalPaidPaise`, `canCancel`, `canReview`).
- Full booking detail (`exactAddress`, `checkInInstructions`, `exactLat`, `exactLng`, `hostContact`, `priceBreakdownPaise`, `invoiceUrl`, `cancellationTier`, `refundRecord`: `refundStatus`, `refundAmountPaise`, `gatewayRefundRef`, `initiatedAt`, `creditedAt`).
- Local Rental Enquiries (`enquiryId`, `vendorName`, `serviceSummary`, `pickupCity`, `requestedDate`, `status: "REQUESTED" | "QUOTED" | "CONFIRMED" | "DECLINED"`).

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/bookings/my?status={upcoming|past|cancelled}` — authenticated traveller bookings.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/bookings/{bookingRef}` — full booking pass & unlocked check-in details.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/bookings/{bookingRef}/cancellation-quote` — exact refundable `₹` preview before cancelling.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/bookings/{bookingRef}/cancel` — idempotent cancellation + refund initiation.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/reviews` — submit verified review for completed stay.

## 10. Loading State

- Soft Grey (`#E5E9E8`) rounded (`24px`) pass skeletons on `/trips`.
- Opening `Cancel Booking` disables submit until `cancellation-quote` returns exact `₹` refund breakdown.

## 11. Empty State

- **No Upcoming Trips:** Deep Navy/Warm Cream editorial card: `"No upcoming trips planned yet — India is waiting."` + Primary CTA (`#F36B45`): `Explore Stays` (`/explore`) + Secondary: `Plan a Trip with Ask Me` (`/askme`).
- **No Cancelled Trips:** `"You have no cancelled bookings."`

## 12. Error State

- API error loading trips shows `"Unable to fetch your trips right now."` + `Retry` button + offline/support hotline note (`"Need urgent check-in help? Call TravelGo Support"`).
- Cancellation failure (`409` or policy cutoff passed mid-session): refreshes quote and explains updated refund rule clearly.

## 13. Success State

- Cancellation confirmed toast + immediate display of `RefundStatusStepper` showing exact refundable `₹` amount and expected bank timeline (`3–7 business days`).
- Review submitted updates Past Trip card to `"Review Published — Thank you!"`.

## 14. Validation Rules

- Cancellation reason dropdown required (`Change of plans`, `Found another stay`, `Medical/Travel emergency`, `Other`).
- Review comment: optional or `10`–`1000` chars; overall star rating `1`–`5` required.
- Exact property address & door codes NEVER rendered unless `bookingStatus` is `CONFIRMED` or `CHECKED_IN`.

## 15. Accessibility

- Digital Travel Pass maintains `>= 7:1` contrast (`#FFFFFF` on `#172B3A`).
- Refund stepper uses semantic `<ol>` with `aria-current="step"` on active stage.
- Cancellation modal enforces explicit focus trap and warning heading.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 2-column pass cards on `/trips`; 60/40 detail + financial receipt layout on `/trips/[bookingRef]`.
- **Tablet (`768px–1279px`):** Single-column wide Digital Travel Pass cards; stacked detail & receipt cards.
- **Mobile Web (`<768px`):** Full-width Scapia-style dark `#172B3A` pass cards (`16px` margin), thumb-friendly action buttons, 5-tab mobile bottom nav visible on `/trips` (`Trips` highlighted at position 4).

## 17. Acceptance Criteria

- [ ] Confirmed bookings display unlocked exact address, check-in instructions, and downloadable INR tax receipt.
- [ ] Self-service cancellation always previews the exact server-calculated refund in `₹` before confirmation.
- [ ] Refund status tracker distinguishes cancellation confirmation, refund initiation, and bank credit with gateway ref ID.
- [ ] Bookings in `PENDING_RECONCILIATION` state clearly reflect pending bank confirmation and offer quick refresh.
- [ ] Mobile bottom navigation displays `Trips` accurately at position 4.
