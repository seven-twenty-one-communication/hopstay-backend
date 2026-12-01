# Screen Specification: Accommodation Partner Portal (`/partner/*`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Vendor Portal](./vendor-portal.md) · [Property Details](./property-details.md) · [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md)

---

## 1. Screen Purpose

Provide a dedicated, operational web workspace (`/partner`, `/partner/onboarding`, `/partner/properties`, `/partner/calendar`, `/partner/bookings`, `/partner/payouts`) for **Accommodation Partners** (homestays, villas, heritage havelis, resorts, boutique hotels) to register, onboard properties, manage room/unit inventory, set dynamic INR pricing and availability, handle guest reservations, and review payouts—**completely separate from Local Service Vendor onboarding**.

## 2. Target User

- Indian property owners, homestay hosts, villa managers, and boutique hotel operators listing accommodation inventory on TravelGo.

## 3. Entry Points

- Header `Partner with Us` → `List a Property (Accommodation Partner)` (`/partner/onboarding`).
- Landing Page & Profile Page `Accommodation Partner` card.
- User Menu `Switch to Accommodation Partner Portal` (when `PARTNER` role is active).

## 4. Layout & Visual Hierarchy

Dedicated Partner Portal shell (`#FFFFFF` top navigation with Deep Navy `#172B3A` Partner badge and `#F7F4EF` workspace background):

1. **Partner Overview (`/partner`):**
   - **4 KPI Summary Cards (`tabular-nums`):** `Today's Check-ins`, `Active Bookings (This Month)`, `Occupancy Rate`, `Net Reconciled Earnings (INR)`.
   - **Action Alerts Strip:** Pending Booking Requests (if manual approval enabled), Draft/Rejected Property moderation notices, Payout verification banner.
   - **Commercial Transparency Note:** Clearly states accommodation is TravelGo's primary revenue vertical and that **the exact accommodation commission rate is still to be finalized (previously proposed at 8%, subject to partner agreement prior to live payout activation)**.
2. **Partner Registration & Payout Compliance (`/partner/onboarding`):**
   - **Step 1 — Partner Identity & Property Business Profile:** Individual Host vs Registered Hospitality Entity, Legal/Display Name, Contact Phone/Email (verified via OTP), Operating City/State.
   - **Step 2 — Payout & Tax Compliance (Handled Separately for Payouts Only):** Bank Account / UPI Payout details & PAN/GSTIN where legally applicable for Indian payment-provider settlement and TDS/GST compliance. *(Explicitly separated from traveller sign-up, where zero KYC is required.)*
   - **Step 3 — Property Eligibility & Partner Terms Acceptance:** Confirmation of lawful hosting rights and local hospitality compliance.
3. **Property Onboarding Wizard (`/partner/properties/new` & `/partner/properties/[id]/edit`):**
   - **Step A — Property Info:** Property Type (`Homestay`, `Boutique Villa`, `Heritage Haveli`, `Resort`, `Cottage`, `Apartment`), Title, Editorial Description, Highlights (`Couples Welcome`, `Pure Veg Kitchen`, `Caretaker on-site`).
   - **Step B — Location Pin:** State, City, Locality (matched to TravelGo's internal destination catalog) + interactive Leaflet pin placement + Full Street Address & Check-in Directions (hidden until guest booking is confirmed).
   - **Step C — Photos & Media:** Drag-and-drop uploader (min 5 photos, max 25, alt/caption tags, cover photo selector).
   - **Step D — Room & Inventory Setup:** Single-unit whole property OR Multi-room types (e.g., *Garden Suite — 3 units, max 2 adults + 1 child*; *Poolside Deluxe — 2 units*).
   - **Step E — Amenities, House Rules & Cancellation Policy:** Check-in/out times, ID policy at property reception, Cancellation tier (`Flexible 48h`, `Moderate 5d`, `Strict`).
   - **Step F — Preview & Submit for Operations Review:** Status moves `DRAFT` → `PENDING_REVIEW` → `APPROVED` (live on TravelGo) or `CHANGES_REQUESTED` with exact reviewer notes.
4. **Pricing & Availability Calendar (`/partner/calendar`):**
   - Interactive monthly/multi-week grid per property/room unit.
   - Base Nightly Tariff (`₹`), Weekend Override (`Fri–Sun`), Seasonal/Festival Tariff Override (e.g., *Diwali Week*, *Goa New Year 24 Dec–2 Jan*), Minimum Stay (`1–7 nights`), and Instant `Block / Unblock Dates` toggle.
   - Shows live GST slab indicator (`12% GST if tariff ≤ ₹7,500/night; 18% GST if > ₹7,500/night` per Indian GST Section 9(5) guidance).
5. **Booking Management (`/partner/bookings`):**
   - Tabs: `Incoming Requests`, `Upcoming Check-ins`, `Checked-in`, `Completed`, `Cancelled`.
   - Each booking row/card shows Booking Ref (`TG-STAY-849201`), Primary Guest Name, Masked Contact / In-app Message trigger, Room Type, Dates, Payment Status (`CAPTURED`), Gross Tariff, Applicable Tax/Commission preview, and Actions (`Confirm/Accept` if Request-to-Book, `Mark Checked-in`, `Cancel with Reason`).

## 5. Components

- `PartnerTopNav` & `PartnerKpiGrid`.
- `PropertyOnboardingStepper`: Persistent multi-step wizard saving draft state automatically on step transitions.
- `LeafletPinPicker`: Display-only Leaflet map letting hosts drag pin to exact rooftop coordinates without Google Places APIs.
- `RoomInventoryBuilder`: Add/edit room categories, bed counts, occupancy limits, and unit counts.
- `AvailabilityPricingCalendar`: Range-selection calendar with right-side bulk price/block drawer (`#FFFFFF` card, `#F36B45` Apply CTA).
- `PartnerBookingTable` (Desktop) / `PartnerBookingCards` (Mobile).

## 6. User Interactions

- Selecting a date range (`24 Dec – 31 Dec`) on `/partner/calendar` opens the bulk editor drawer to set festival rate (`₹9,500/night (Illustrative)`) or block dates for maintenance.
- Uploading photos validates file type/dimensions client-side and uploads via presigned S3 URLs with live progress bars.
- Clicking `Submit Property for Review` locks incomplete fields validation and dispatches listing to TravelGo Admin review queue.
- Clicking `Accept Request` or `Decline` on a booking request updates state immediately with audit confirmation.

## 7. Navigation Behaviour

- Clicking `Preview Public Listing` opens a partner-only preview of `/stays/[slug]?preview=true`.
- Clicking `Switch to Traveller View` returns cleanly to `/explore` without signing out.
- Switching between `Partner Portal` and `Vendor Portal` (if user holds both roles) is explicit and preserves separate dashboards.

## 8. Data Required

- Partner profile (`partnerId`, `legalName`, `verificationStatus: "DRAFT" | "PENDING_REVIEW" | "APPROVED"`, `payoutSetupStatus`).
- Properties & rooms (`propertyId`, `title`, `status`, `roomTypes[]`, `baseNightlyPaise`, `photos[]`).
- Calendar overrides (`date`, `availableUnits`, `nightlyRatePaise`, `blockedReason`, `bookingRef`).
- Partner bookings (`bookingRef`, `guestName`, `roomName`, `checkIn`, `checkOut`, `bookingStatus`, `paymentStatus`, `grossAmountPaise`, `commissionStatus: "PROPOSED_OPEN"`).
- Illustrative property example *(Illustrative)*:
  - *Casa Sol Boutique Villa, Anjuna, Goa* — Base `₹6,400/night`, NYE Override `₹11,500/night`, `4` confirmed Dec bookings.

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/partner/onboarding` — partner registration & payout compliance submission.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/partner/properties`, `PATCH /api/v1/partner/properties/{id}`, `POST /api/v1/partner/properties/{id}/submit`.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/partner/media/presign` — S3 presigned photo upload.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/partner/properties/{id}/calendar`, `PUT /api/v1/partner/properties/{id}/calendar` — bulk pricing & date blocks.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/partner/bookings`, `POST /api/v1/partner/bookings/{ref}/decision`.

## 10. Loading State

- KPI cards and booking tables render Soft Grey (`#E5E9E8`) skeletons; calendar displays smooth month-grid shimmer during date-range switches.

## 11. Empty State

- **New Partner (0 properties):** Prominent onboarding card: `"Welcome to TravelGo Partner Portal — Let's list your first stay in under 10 minutes"` + `#F36B45` CTA `Create Your First Property`.
- **0 Bookings yet:** `"No reservations yet. Ensure your calendar dates and photos are complete to boost visibility."`

## 12. Error State

- Calendar save conflict (`409` if a date already has a confirmed guest booking): `"Dates 25–27 Dec already have confirmed booking TG-STAY-849201 and cannot be blocked here."`
- Photo upload failure shows individual retry icon on the failed thumbnail without discarding already-uploaded photos.

## 13. Success State

- Property submitted badge (`PENDING_REVIEW`) with expected moderation SLA note.
- Calendar price/block saved toast (`"Updated rates for 18–22 Dec"`).

## 14. Validation Rules

- Minimum `5` photos required before `Submit for Review`.
- Base nightly tariff `>= ₹500` (`50000` paise) and `<= ₹5,00,000` (`50000000` paise).
- Room `availableUnits >= 1`; cannot reduce unit count below already-confirmed overlapping bookings.
- Payout PAN / Bank IFSC / GSTIN fields validated only inside Partner Payout Compliance step (never on traveller profiles).
- Commission figures MUST display as `"Proposed / Subject to Final Partner Agreement"` until finalized.

## 15. Accessibility

- Calendar grid supports keyboard arrow navigation across dates and `Shift+Arrow` / accessible date-input fallback for bulk range selection.
- Photo upload dropzone includes standard file-picker button and progress announcements.
- Booking status pills pair colour with clear text labels (`Confirmed`, `Pending Review`, `Cancelled`).

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** Full horizontal portal nav, 4-col KPI row, side-by-side Calendar + Bulk Pricing Drawer, structured booking table.
- **Tablet (`768px–1279px`):** 2-col KPI grid, Calendar with slide-over pricing drawer, horizontal-scroll or compact card bookings.
- **Mobile Web (`<768px`):** Condensed top portal header + slide-out drawer menu, 2-col compact KPI cards, mobile-optimized month calendar tapping into Bottom Sheet price editor, stacked Booking Cards with one-tap `Accept` / `Details`.

## 17. Acceptance Criteria

- [ ] Accommodation Partner onboarding is completely separate from Local Service Vendor onboarding (`/partner/*` vs `/vendor/*`).
- [ ] Partner payouts/tax compliance fields are scoped strictly to Partner onboarding/payouts and never imposed on travellers.
- [ ] Commission UI clearly states the accommodation commission rate is still to be finalized (previously proposed 8%).
- [ ] Hosts cannot block or delete inventory dates that already hold confirmed guest bookings.
- [ ] Draft properties do not appear in public `/search` or `/explore` until admin approval moves status to `APPROVED`.
