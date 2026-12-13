# Trips Screen Specification (Tab 4 — Trips List, Booking Details & Cancellation)

> **Document Scope:** Root screen of Bottom Navigation Tab 4 (`Trips`), including Upcoming/Completed/Cancelled trips list, full Booking Details view (with offline check-in pass, host contact, and GST invoice), and guided Cancellation flow with transparent refund calculation.  
> **Related Docs:** [Navigation](./navigation.md) · [Booking Flow](./booking-flow.md) · [Payment Flow](./payment-flow.md) · [Support](./support.md)

---

## 1. Screen Purpose
Provide travellers a reliable single hub to manage every confirmed, pending, completed, and cancelled HopStay booking — with offline-accessible check-in passes, host contact actions, GST tax invoices, and a transparent self-serve cancellation & refund flow.

### Current React Native build behavior
The current Trips tab fetches the signed-in traveller’s booking summaries and separates upcoming trips from past/cancelled trips. It does not expose booking details, offline passes, invoices, or cancellation actions because those flows are not implemented in this mobile build. Pending-payment records are explicitly labelled as unconfirmed.

## 2. Target User
- Signed-in travellers preparing for an upcoming check-in, currently staying at a property, reviewing past trips, or needing to cancel/modify a booking.
- Guest users (shown a welcoming sign-in prompt to retrieve their bookings).

## 3. Entry Points
- Tapping **Tab 4 (`Trips`)** in the bottom navigation bar.
- Tapping `View Trip Details` on the **Booking Confirmed** screen.
- Deep link `hopstay://trips` or push notification `hopstay://trips/{bookingId}`.

## 4. Layout & Visual Hierarchy

### 4.1 Trips List Screen (Tab 4 Root)
1. **Header (`#F7F4EF` -> `#FFFFFF`):**
   - Title: *"Trips"* (`24sp` Bold `#172B3A`).
   - Segmented Tabs (`#F7F4EF` pill container): `Upcoming` | `Completed` | `Cancelled`.
2. **Active / Next Check-In Spotlight Card (when check-in is within 48h):**
   - Deep Navy (`#172B3A`) accent border or top pill `"Checking in tomorrow · 2:00 PM"` in `#F36B45`.
   - Quick buttons directly on card: `View Check-In Pass` + `Directions` (opens coordinates in Maps app).
3. **Booking List Cards (`#FFFFFF`, `16px` radius, `1px` `#E5E9E8`):**
   - Cover thumbnail (`72×72px` rounded `12px`), Status Pill (`Confirmed` `#1E7E4E`, `Payment Pending` `#C87A19`, `Completed` `#172B3A`, `Cancelled` `#C93B3B`).
   - Property Title (*"Mewar Courtyard Haveli"*), City (*"Udaipur, Rajasthan"*), Dates (`18–21 Dec 2026 · 3 nights`), Guests (`2 Adults`), Total Paid (`₹16,128` Illustrative), Booking ID (`#TG-2026-84921`).

### 4.2 Booking Details Screen (Stack Push from Trips Card)
1. **Top Bar:** Back arrow, `"Booking Details"`, Status badge (`CONFIRMED`), right `Help` icon -> Support pre-linked with `bookingId`.
2. **Hero Property & Check-In Summary Card (`#FFFFFF`):**
   - Property photo, Name, Exact Check-In Street Address (unlocked once `CONFIRMED`), Check-In / Check-Out blocks (`Fri 18 Dec · 2:00 PM` -> `Mon 21 Dec · 11:00 AM`).
   - **Check-In Code / Voucher Card (`#F7F4EF`):** Booking Reference `#TG-2026-84921`, Primary Guest (`Aarav Sharma`), Room (`Jharokha Deluxe Room`), `Copy ID` button, and `"Available offline"` badge.
3. **Host Contact & Directions Row:**
   - Host Name (`Suryaveer Singh`), action buttons: `Call Host` (masked or verified phone dialer) + `Open Directions` (lat/lng map intent).
4. **Local Rides Add-On Card (Contextual Discovery):**
   - *"Exploring Udaipur? Discover verified local scooters & cars nearby"* -> links to `LocalServices` for property city.
5. **Payment & GST Invoice Summary Card:**
   - Itemized breakdown (`Base ₹14,400 + GST ₹1,728 = ₹16,128 Paid via UPI` Illustrative).
   - `Download GST Invoice (PDF)` button.
6. **Cancellation Policy & Actions Card:**
   - Clear deadline (`"Free cancellation until 13 Dec 2026, 2:00 PM IST"`).
   - If cancellable: Outlined Crimson/Navy text button `Cancel Booking`.
   - If completed: `Write a Verified Review` CTA (`#F36B45`) + `Book Again`.
   - If cancelled: `View Refund Status` button (opens Refund Tracker in Payment Flow spec).

### 4.3 Cancellation Flow Sheet / Screen
1. **Review Cancellation Impact (Before Confirming):**
   - Shows exact refund calculation fetched from backend:
     - Total Paid: `₹16,128`
     - Cancellation Fee (per policy): `₹0` (if within free window) or `₹5,376` (1st night + tax if late) *(Illustrative)*
     - **Refundable Amount:** `₹16,128` (`18sp` Bold `#1E7E4E`) to original UPI/Card within `5–7 business days`.
2. **Reason Selector (Required radio list):**
   - `Change of travel plans`, `Found another stay`, `Dates changed`, `Booked by mistake`, `Other`.
3. **Confirmation CTA:**
   - `Keep My Booking` (`#172B3A` outline) + `Confirm Cancellation` (`#C93B3B` Crimson destructive CTA).

## 5. Components
- `TripsSegmentedTabs` (`Upcoming`, `Completed`, `Cancelled`)
- `BookingSummaryCard`
- `OfflineCheckInPassCard`
- `HostQuickActionsRow` (`Call Host`, `Directions`)
- `PaymentReceiptSummaryCard`
- `CancellationPreviewModal`

## 6. User Interactions
- **Switch Tabs (`Upcoming` / `Completed` / `Cancelled`):** Filters list smoothly without re-fetching unless stale.
- **Tap Booking Card:** Opens **Booking Details**.
- **Tap `Download GST Invoice`:** Fetches presigned PDF URL / streams PDF into native OS share/viewer.
- **Tap `Cancel Booking`:** First fetches authoritative `cancellation-preview` refund quote from backend before letting user confirm cancellation.
- **Pull-to-Refresh:** Updates booking status (helpful if a pending UPI payment just settled via webhook).

## 7. Navigation Behaviour
- Tab 4 root retains the 5-tab bar.
- Booking Details & Cancellation hide the bottom tab bar.
- After successful cancellation, moves booking to `Cancelled` tab and offers `View Refund Status` or `Back to Trips`.

## 8. Data Required
- Paginated user bookings (`bookingId`, `bookingReference`, `status`, `propertyId`, `propertyName`, `city`, `coverPhoto`, `checkInDate`, `checkOutDate`, `guestsCount`, `totalPaidPaise`).
- Detailed booking record (exact address, host phone, room details, check-in instructions, GST invoice URL, policy cutoff timestamp, cancellation preview/refund record).
- **Offline Cache:** Last 5 upcoming confirmed bookings cached encrypted locally for offline check-in access.

## 9. Proposed API Dependencies
All Trips endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/bookings/my?status={UPCOMING|COMPLETED|CANCELLED}&cursor={token}` *(Proposed API Contract — Not Yet Implemented)*
2. `GET /api/v1/bookings/{bookingId}` *(Proposed API Contract — Not Yet Implemented)*
3. `GET /api/v1/bookings/{bookingId}/invoice` *(Proposed API Contract — Not Yet Implemented)*
4. `GET /api/v1/bookings/{bookingId}/cancellation-preview` *(Proposed API Contract — Not Yet Implemented)*
5. `POST /api/v1/bookings/{bookingId}/cancel` *(Proposed API Contract — Not Yet Implemented)* — Request: `{ "reasonCode": "PLANS_CHANGED", "note": "..." }`.

## 10. Loading State
- Trips list displays 3 card skeletons (`#E5E9E8`).
- `Cancel Booking` shows `"Calculating your exact refund..."` spinner before displaying the confirm button.

## 11. Empty State
- **Guest (Not Signed In):**
  - Illustration + *"Sign in to see your trips"* + *"View upcoming check-ins, host contacts, and GST invoices anytime."* + `Sign In with OTP` (`#F36B45`).
- **Signed In — No Upcoming Trips:**
  - *"No upcoming trips planned yet"* + *"Where in India would you like to wake up next?"* + `Explore Stays` (`#F36B45`) + `Plan with Ask Me` (links to Tab 2).
- **No Completed / Cancelled Trips:** Concise centered neutral message.

## 12. Error State
- **Offline Mode (with Cached Bookings):** Shows cached upcoming bookings with subtle header banner: *"Offline mode — showing saved check-in details."*
- **Cancellation Preview / Submit Error:** Crimson alert *"Unable to process cancellation right now. Your booking is still active. Please retry or contact Support."*

## 13. Success State
- **Confirmed Trip Detail:** Shows full check-in pass, address, host contact, and invoice download.
- **Cancellation Confirmed:** Displays Green confirmation sheet (*"Booking #TG-2026-84921 Cancelled · ₹16,128 refund initiated"*), updates booking status to `CANCELLED`, and links to Refund Tracker.

## 14. Validation Rules
- Cancellation button is hidden/disabled once check-in has passed or booking is already `CANCELLED` / `COMPLETED`.
- Cancellation confirmation requires selecting 1 reason code.
- `Call Host` action only enabled for `CONFIRMED` bookings within `[checkIn - 7 days, checkOut + 1 day]` window (privacy protection).

## 15. Accessibility
- Status pills include both colour and explicit text (`"Confirmed"`, `"Payment Pending"`, `"Cancelled"`).
- Booking reference number uses accessible character reading or `"Copy booking reference TG 2026 84921"` button.

## 16. Responsive Behaviour
- **Standard Phones:** Single-column stacked cards; check-in/out dates side-by-side in 2 equal halves.
- **Tablets (`>= 768px`):** Trips list on left (`40%`), Booking Details preview on right (`60%`) master-detail view.

## 17. Acceptance Criteria
- [ ] Trips is Tab 4 in the 5-tab bar with `Upcoming`, `Completed`, and `Cancelled` segments.
- [ ] Guest users see a clear Sign-In prompt; signed-in users see accurate statuses and INR totals.
- [ ] Booking Details caches upcoming confirmed check-in info for offline access and includes Host contact, Directions, and GST Invoice download.
- [ ] Cancellation flow fetches exact server-calculated refund amount BEFORE final confirmation and moves cancelled booking to `Cancelled` tab with Refund Tracker link.
