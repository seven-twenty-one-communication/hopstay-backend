# Phase 3 (Dec 12–18): Stay Detail, Redlock Booking & Travel Pass UI/UX

**Goal:** Complete the Stay MVP booking funnel from Airbnb-style Listing Detail Page (PDP) through Redis Redlock checkout, Razorpay payment, and Scapia-style Digital Travel Pass.  
**Backend Modules:** `prop_`, `book_`, `pay_`

---

## 1. Scapia × Airbnb UX Reference

- **Airbnb PDP & Checkout:**
  - **Web:** 5-photo asymmetric bento hero gallery (`Show all photos` modal), Host profile + `Verified Host` badge, 2-column amenity grid, house rules (`Couples Welcome`, `Pure Veg`, `Shoes Off`), nearby internal attractions list, and a **Sticky Right-Rail Booking Card** (`370px`) with live price calculation.
  - **Mobile:** Full-bleed swipeable gallery with `1/12` pill badge, scrollable details, and a **Sticky Bottom Action Bar** (`₹4,200 / night` + `Reserve` terracotta pill button).
- **Scapia Digital Travel Pass (`Trips`):**
  - Confirmed bookings render as a tactile matte-forest (`#19382F`) **Digital Boarding/Stay Pass** with perforated divider, `TG-STAY-XXXX` reference, check-in/out times, one-tap map directions (coordinates only), host call/message, and itemized GST 9(5) receipt drawer.

---

## 2. Screen & Route Inventory

### Mobile (`apps/mobile`)
1. **Stay Detail (`stays/[slug]`)** — Full-bleed carousel, trust badges, amenities bottom sheet, date picker sheet, sticky Reserve bar.
2. **Checkout & Payment Sheet** — 10-minute Redlock hold countdown banner (`Dates held for 09:45`), guest details, `PriceBreakdownSheet` (Base + Weekend/Festive + Cleaning + Service Fee + GST 9(5)), Razorpay native SDK sheet.
3. **Trips Tab (`TripsTab`)** — Scapia-style swipeable stack of upcoming `TravelPassCard`s + past trips list + cancellation modal.

### Web (`apps/web`)
1. `/stays/[slug]` — 5-photo bento grid, description, amenities, Leaflet pin (approximate area until confirmed), sticky booking card, reviews section.
2. `/checkout/[bookingId]` — 2-column Airbnb checkout: left column (Trip summary, Redlock countdown timer, cancellation policy, Razorpay button), right column (sticky price & GST 9(5) breakdown card).
3. `/trips` & `/trips/[ref]` — Scapia-style Digital Travel Pass view + downloadable PDF/print tax invoice.

---

## 3. Backend Alignment (`prop_`, `book_`, `pay_`)

- `prop_` listing detail API (`GET /api/v1/properties/{slug}`) with seasonal/festive pricing rules & S3 presigned photo URLs.
- `book_` initiation (`POST /api/v1/bookings/stays`) acquiring Redis Redlock (`lock:prop:{id}:{date}` 10-min TTL), computing exact paise totals (`BIGINT`), generating `TG-STAY-XXXX`, and ShedLock auto-expiration worker.
- `pay_` Razorpay order creation (`POST /api/v1/payments/orders`), timing-safe HMAC-SHA256 webhook verification (`payment.captured`), and balanced double-entry ledger entries (`pay_ledger_entries`).

---

## 4. Acceptance Criteria (Stay MVP Beta Gate — Dec 18)

- [ ] Two concurrent guests attempting to book overlapping dates for the same property are blocked cleanly via Redis Redlock.
- [ ] All paise math matches between Frontend breakdown, Backend `book_` record, Razorpay Order, and `pay_ledger_entries`.
- [ ] Confirmed stay displays immediately in `Trips` as a Scapia-style Digital Travel Pass on both Web and Mobile.
