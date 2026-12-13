# Booking Flow Screen Specification

> **Document Scope:** Pre-payment booking configuration and review screen (Dates, Guests, Room Selection Review, Guest Contact Details, INR Price Breakdown, Taxes & Fees, Checkout Hold/Lock).  
> **Critical Guardrails:**
> 1. **NEVER display booking success/confirmation before backend confirms booking & payment.**
> 2. **NO mandatory Aadhaar, PAN, selfie, or KYC upload** for ordinary travellers. Collect only practical stay contact info (Full Name, Phone, Email, optional Arrival Time / Special Request).
> **Related Docs:** [Property Details](./property-details.md) · [Payment Flow](./payment-flow.md) · [Payment & Ledger Architecture](../01_architecture/PAYMENT-AND-LEDGER.md)

> **Current React Native build behavior:** Checkout can receive the dates and guest count selected from the Explore search sheet, validates them, then creates a backend reservation request and displays the returned price breakdown/status. Payment processing is not implemented; an `AWAITING_PAYMENT` reservation is not a confirmed booking. The listing search endpoint does not confirm availability for a selected date range.

---

## 1. Screen Purpose
Present a crystal-clear, trustworthy pre-payment booking summary where the traveller verifies their stay dates, guest count, room/unit choice, primary guest contact details, cancellation policy, and itemized INR price & GST breakdown before creating a temporary booking hold and proceeding to payment.

## 2. Target User
- Authenticated travellers ready to lock in and pay for an accommodation stay.

## 3. Entry Points
- Tapping `Reserve` on **Property Details** (directly if signed in, or immediately post-OTP Auth via `pendingIntent`).

## 4. Layout & Visual Hierarchy
1. **Top App Bar (`#FFFFFF`, `1px` `#E5E9E8` border):**
   - Back arrow (`44×44pt`), Title: *"Review & Confirm Stay"* (`18sp` SemiBold `#172B3A`).
   - Step indicator pill on right: `Step 1 of 2` (Step 1 = Review Details, Step 2 = Payment).
2. **Compact Property Summary Card (`#FFFFFF`, `16px` radius, `1px` `#E5E9E8`):**
   - Left `84×84px` thumbnail photo (`12px` radius).
   - Right: Property Title (*"Mewar Courtyard Haveli"*), Room Name (*"Jharokha Deluxe Room"*), Locality (*"Old City, Udaipur"*), Rating (`★ 4.86 (94)`).
3. **Your Trip Section (`#FFFFFF` card):**
   - Row 1: **Dates** — `18 Dec – 21 Dec 2026 (3 nights)` + `Edit` link (`#F36B45`).
   - Row 2: **Guests** — `2 Adults` + `Edit` link (`#F36B45`).
   - Row 3: **Rooms / Units** — `1 Room` (or `2 Rooms` if multi-room).
4. **Guest Details Section (`#FFFFFF` card):**
   - Pre-filled from authenticated profile where available (editable):
     - **Primary Guest Full Name** (Required, e.g., `Aarav Sharma`).
     - **Phone Number** (Pre-filled verified `+91 98765 43210`).
     - **Email Address** (Required for GST tax invoice & booking voucher).
     - **Estimated Arrival Time** (Optional dropdown: `2:00 PM – 4:00 PM`, `4:00 PM – 6:00 PM`, `After 6:00 PM`).
     - **Special Requests** (Optional multiline, max `250` chars: e.g., *"Early check-in if possible, vegetarian breakfast"*).
   - Toggle: `"Booking for someone else?"` -> reveals optional `Guest Name` & `Guest Phone` fields (still **zero** Aadhaar/PAN/selfie fields).
5. **Price Details Card (INR `₹` Breakdown — Mandatory Transparency):**
   - Base Room Tariff: `₹4,800 × 3 nights` = `₹14,400` *(Illustrative)*
   - Cleaning / Property Fee (if applicable): `₹0` (hidden if zero, shown explicitly if > 0)
   - Platform Service Fee (if applicable): shown clearly if charged, or `₹0` *(Note: exact accommodation commission/fee model is still to be finalized; earlier drafts proposed 8% as an open working figure — UI renders whatever itemized lines backend returns)*
   - Discount / Promo Code (optional expandable `"Apply coupon"` row): e.g., `-₹720`
   - Taxes (GST Section 9(5) Slab — e.g., 12% for nightly tariff `<= ₹7,500`, 18% for `> ₹7,500` per ADR-009): `₹1,728` *(12% on ₹14,400 Illustrative)* with `(i)` info tooltip explaining CGST + SGST split.
   - Divider (`1px` `#E5E9E8`).
   - **Total Payable (INR):** `₹16,128` (`18sp` Bold `#172B3A`).
6. **Cancellation & House Rules Summary (`#F7F4EF` Warm Cream card):**
   - Exact date/time cutoff in IST: *"Free cancellation until 13 Dec 2026, 2:00 PM IST. After that, first night + taxes are non-refundable."*
   - Note: *"Check-in requires any valid government ID at the property front desk as per local hotel rules — no upload needed here."*
7. **Sticky Bottom Footer (`#FFFFFF`, `1px` top border `#E5E9E8`):**
   - Left: Total `₹16,128` (`18sp` Bold `#172B3A`) + `"Includes taxes"`.
   - Right: Primary Orange (`#F36B45`) button `Proceed to Pay` (`48px` height, `12px` radius).

## 5. Components
- `CheckoutStepperHeader`
- `BookingStayMiniCard`
- `TripDetailsEditableRows` (with inline Date/Guest modal sheets)
- `PrimaryGuestForm` (with optional `"Booking for someone else"` sub-fields)
- `PromoCodeAccordionInput`
- `ItemizedPriceBreakdownCard` (with GST tooltip popover)
- `CancellationPolicyCallout`
- `StickyProceedToPayBar`

## 6. User Interactions
- **Edit Dates / Guests inline:** Opens lightweight sheet, re-validates backend quote & total immediately on save.
- **Apply Promo Code:** Trims uppercase code, calls quote endpoint, updates discount line item or shows inline error.
- **Tap `(i)` next to Taxes:** Opens compact popover: *"GST is computed per Indian GST rules on accommodation tariffs (6% CGST + 6% SGST up to ₹7,500/night; 9% CGST + 9% SGST above ₹7,500/night)."*
- **Tap `Proceed to Pay`:**
  1. Validates form fields client-side.
  2. Calls backend `POST /api/v1/bookings/stay/quote-and-lock` (creates a `PENDING_PAYMENT` booking hold with a 10-minute Redlock TTL).
  3. Only when backend returns `bookingId` + `lockExpiresAt` + `paymentOrder`, transitions to [`payment-flow.md`](./payment-flow.md).

## 7. Navigation Behaviour
- Back arrow prompts no modal if no hold was created yet; if returning from Payment screen where a hold exists, warns *"Your room hold is active for 08:42. Going back will keep or release this hold."*
- Never navigates to Confirmation from this screen — `Proceed to Pay` always goes to `PaymentFlow`.

## 8. Data Required
- Selected property & room summary (`propertyId`, `roomId`, `checkIn`, `checkOut`, `adults`, `children`).
- Authoritative server-calculated quote (`lineItems[]`, `subtotalPaise`, `discountPaise`, `gstPaise`, `totalPayablePaise`, `gstSlabPercent`, `cancellationSummary`).
- User profile defaults (`fullName`, `phoneNumber`, `email`).
- Created booking hold response (`bookingId`, `bookingReference`, `status: "PENDING_PAYMENT"`, `lockExpiresAt`).

## 9. Proposed API Dependencies
All Booking Flow endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `POST /api/v1/bookings/stay/quote` *(Proposed API Contract — Not Yet Implemented)*
   - Calculates authoritative server-side INR price breakdown in paise (including GST and optional promo code).
2. `POST /api/v1/bookings/stay` *(Proposed API Contract — Not Yet Implemented)*
   - Acquires Redis Redlock date mutex (10-min TTL), creates `PENDING_PAYMENT` booking record, and returns `bookingId` + `lockExpiresAt` for payment initiation.

## 10. Loading State
- **Initial Quote Calculation:** `Price Details` card displays 4 shimmer lines (`#E5E9E8`) while quote endpoint responds; `Proceed to Pay` button disabled until authoritative total arrives.
- **Creating Booking Hold (`Proceed to Pay` tapped):** Button shows `"Securing your room..."` spinner and disables inputs to prevent duplicate booking creation.

## 11. Empty State
- N/A for main flow (arrives with pre-selected stay); if `Email` on user profile is empty, Email input displays helpful prompt `"Required for your booking voucher & GST invoice"`.

## 12. Error State
- **Date Conflict / Just Sold Out (`409 BOOKING_DATE_CONFLICT`):**
  - Do NOT proceed to payment. Display Crimson (`#C93B3B`) modal/banner: *"Someone just booked or held these dates for Mewar Courtyard Haveli."*
  - CTAs: `Choose Different Dates` | `View Similar Stays in Udaipur`.
- **Invalid Promo Code (`422`):** Inline message under coupon field: *"Code 'GOA500' is invalid or expired."*
- **Price Changed Since Selection:** Alert banner *"Nightly tariff updated by host from ₹4,800 to ₹5,100. Review updated total ₹17,136 before paying."* and refresh quote.

## 13. Success State
- Authoritative INR total rendered cleanly, guest details validated, backend `PENDING_PAYMENT` hold created, and user smoothly handed off to **Payment Flow** with active 10-minute hold countdown.

## 14. Validation Rules
- **Full Name:** Required, `2–80` chars, alphabetic/space/dot/hyphen.
- **Phone:** Required, valid `+91` 10-digit Indian mobile number (`[6-9]\d{9}`).
- **Email:** Required, valid email format (`max 254` chars) for voucher & invoice delivery.
- **Special Request:** Optional, max `250` chars, stripped of HTML/control characters.
- **Idempotency:** Generate client UUID `idempotencyKey` per booking attempt so retries after network hiccup never create duplicate bookings.

## 15. Accessibility
- Step progress announced: `"Step 1 of 2, Review and Confirm Stay"`.
- Price breakdown rows read cleanly as label + value pairs (`"Base tariff for 3 nights, 14,400 rupees"`, `"Taxes and GST, 1,728 rupees"`, `"Total payable, 16,128 rupees"`).
- Form errors receive focus or polite live-region announcement on submit.

## 16. Responsive Behaviour
- **Standard Phones:** Single-column stacked cards with sticky bottom payment bar.
- **Tablets (`>= 768px`):** 2-column checkout (`Guest Details & Rules` on left `55%`, sticky `Property Summary & Price Breakdown` on right `45%`).

## 17. Acceptance Criteria
- [ ] Displays exact dates, guests, room name, cancellation deadline (in IST), and itemized INR + GST price breakdown.
- [ ] All monetary numbers derive from backend integer paise quote — never hardcoded or floated client-side.
- [ ] Zero Aadhaar, PAN, passport, or selfie upload fields appear anywhere in traveller checkout.
- [ ] Tapping `Proceed to Pay` creates a backend `PENDING_PAYMENT` hold (`bookingId`) before navigating to Payment Flow.
- [ ] `409 Conflict` date lock error prevents checkout and offers alternative dates or similar stays.
- [ ] Booking success is NEVER shown on this screen.
