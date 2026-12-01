# Feature Specification: Availability Calendar & Dynamic Pricing Engine

**Feature ID:** `FEAT-05`  
**Status:** Proposed / Phase 03 & Phase 06 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** Traveller Property Detail (`Explore` -> Stay Detail -> Date Picker & Price Breakdown), Host Calendar (`Profile` -> `Host Dashboard` -> `Calendar & Pricing`)  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Phase 03 Property Marketplace](../04_phases/phase-03-property-marketplace.md) | [Payment & Ledger Architecture](../01_architecture/PAYMENT-AND-LEDGER.md)

---

## 1. Feature Overview & Business Rules

The Availability & Pricing module ensures travellers always see accurate date availability and transparent server-computed INR (`₹`) price breakdowns before reserving, while giving accommodation hosts full control over blocked dates, minimum stay rules, weekend tariffs, and Indian festival/peak seasonal rates.

### Core Business Rules
1. **Server-Side Pricing Authority:** Clients MUST never compute final totals as authoritative. Every quote is calculated on the backend in **integer paise (`BIGINT`)** and returns a transparent itemized breakdown.
2. **Commission Rate Status (Proposed / Open):** Accommodation stays are TravelGo's primary revenue stream. An **8% accommodation commission/take-rate** has been previously proposed (`PROPOSED / OPEN — STILL TO BE FINALIZED`), configurable by Super Admin with policy versioning. Local rental services have `0%` initial commission ([Local Services](local-services.md)).
3. **Immutable Booking-Time Price Snapshot:** When a reservation is created, the exact nightly rates, cleaning/extra-guest fees, taxes/GST, and active commission policy version are persisted in a booking-time snapshot. Subsequent host rate edits or commission changes never retroactively alter existing bookings.
4. **Calendar Availability Precedence:**
   - Confirmed Booking (`BOOKED`) > Active Checkout Hold (`HELD`, 10-min TTL) > Host Manual Block (`BLOCKED_BY_HOST`) > Available (`AVAILABLE`).
5. **Indian Seasonal & Festival Pricing Support:** Hosts can configure date-range overrides (e.g., Diwali long weekend, Goa Sunburn / New Year peak `24 Dec – 02 Jan`, Manali summer peak) and weekend rules (Fri/Sat or Sat/Sun).
6. **Minimum / Maximum Stay & Lead Time Rules:** Hosts can enforce `minNights` (e.g., 2-night minimum on weekends or 3 nights over New Year) and `advanceNoticeDays` / `bookingWindowMonths`.

---

## 2. Traveller Price Breakdown Structure (Illustrative Example)

> **Illustrative Sample:** *Heritage Courtyard Haveli, Jaipur (2 nights, 14–16 Dec, 2 Adults — Illustrative)*

| Line Item | Amount (INR) | Backend (Paise) | Notes |
|---|---:|---:|---|
| Base Accommodation (`₹4,500 × 2 nights`) | `₹9,000` | `900000` | Reflects per-night calendar rates |
| Extra Guest Fee (`0 extra guests`) | `₹0` | `0` | Applied only above base guest threshold |
| Host Cleaning / Prep Fee | `₹500` | `50000` | Optional per-stay fee if configured |
| Platform Service / Convenience Fee *(Proposed/Open)* | `₹0` or policy-defined | `0` | Subject to final fee & commission structure |
| Estimated Taxes / GST | `₹1,140` | `114000` | Calculated per applicable Indian GST slab rules & host GST status (subject to tax review) |
| **Total Payable by Traveller** | **`₹10,640`** | **`1064000`** | Locked for checkout TTL once hold is created |

*(Host payout reconciliation separates accommodation gross, applicable proposed platform commission — currently proposed 8%, still to be finalized — and statutory tax deductions such as Section 194-O TDS where applicable.)*

---

## 3. Host Calendar & Pricing Controls

1. **Monthly & Multi-Date Selection Grid:** Hosts tap/drag date ranges to:
   - **Block / Unblock Dates** (e.g., family stay or maintenance).
   - **Set Custom Nightly Rate (₹)** for specific dates or festival windows.
   - **Override Minimum Stay** for holiday peaks.
2. **Conflict Guard:** A host cannot unblock or lower availability for dates containing an active `CONFIRMED` or `HELD` booking.
3. **Price Preview Calculator:** Hosts can preview *"What the guest pays vs. Estimated host payout (based on current configured commission policy)"* before saving rate rules.

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/properties/{propertyId}/calendar?from=2026-12-01&to=2027-02-28`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns per-date availability status (`AVAILABLE`, `UNAVAILABLE`, `MIN_STAY_START_ONLY`), nightly rate in paise, and `minNights` constraint.
2. **`POST /api/v1/properties/{propertyId}/quote`** — *Proposed API Contract (Not Yet Implemented)*
   - **Request:** `{ "checkIn": "2026-12-14", "checkOut": "2026-12-16", "adults": 2, "children": 0, "infants": 0 }`
   - **Response (`200 OK`):** `{ "available": true, "nights": 2, "nightlyBreakdown": [...], "baseTotalPaise": 900000, "cleaningFeePaise": 50000, "taxPaise": 114000, "totalPayablePaise": 1064000, "cancellationPolicySummary": "...", "quoteHash": "..." }`
   - **Unavailable Response (`200 OK` with `available: false` or `409`):** Returns `unavailableReason` (`DATES_BOOKED`, `MIN_NIGHTS_NOT_MET`, `MAX_GUESTS_EXCEEDED`) and nearest available check-in suggestions.
3. **`PUT /api/v1/host/properties/{propertyId}/calendar`** — *Proposed API Contract (Not Yet Implemented)*
   - Bulk-updates host date availability blocks, custom nightly rates (paise), and `minNights` overrides.

---

## 5. Edge Cases & Validation Rules

- **Midnight / Timezone Boundary:** All property calendar dates are evaluated in **IST (`Asia/Kolkata`, UTC+05:30)**. Same-day check-in after host cut-off time (e.g., `18:00 IST`) respects `sameDayCutoffHour`.
- **Stale Quote Detection:** If a host updates rates between the guest viewing the listing and tapping `Reserve`, `/quote` or booking hold creation returns `PRICE_CHANGED` with the refreshed breakdown and requires explicit guest acknowledgement before payment.
- **Minimum Stay Violation:** Selecting a 1-night stay when a 2-night minimum applies displays a clear `#F36B45` tooltip on the date picker (`"Minimum 2 nights required for 24–26 Dec"`) and disables the `Reserve` CTA.
- **Loading & Error States:** Calendar grid displays `#E5E9E8` shimmer date cells while loading; quote calculation errors display *"Could not calculate live total — tap to retry"* instead of stale estimates.

---

## 6. Acceptance Criteria

1. Selecting valid check-in/check-out dates and guest count returns an exact itemized INR (`₹`) quote computed strictly on the server in paise.
2. Blocked, booked, or actively held dates cannot be selected as check-in or intermediate stay nights in the traveller date picker.
3. If host pricing changes before hold creation, the traveller is shown the updated quote and must confirm before proceeding to payment.
4. All commission references explicitly reflect the currently configured admin policy and note that the 8% accommodation commission rate is proposed/open until finalized.
5. Host calendar bulk updates prevent overwriting dates with active confirmed bookings.
