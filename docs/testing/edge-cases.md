# Indian Travelgo — Edge Cases & Failure Scenarios

**Document Status:** Testing & QA Specification  
**Purpose:** Enumerate high-risk real-world Indian travel, network, concurrency, payment, and AI edge cases and define exact expected UI + backend behaviour.

---

## 1. Concurrency, Booking & Payment Edge Cases

| # | Scenario | Expected Backend Behaviour | Expected Frontend Behaviour |
|---|---|---|---|
| **EC-01** | **Two travellers click Reserve for the exact same villa & dates in Goa simultaneously** | First request acquires Redis Redlock (`201 Created`). Second request fails lock acquisition (`409 DATES_LOCKED_OR_BOOKED`). | Second user sees calm inline alert: `"Someone just reserved these dates. Try nearby dates or similar stays in North Goa"` with CTA back to results. |
| **EC-02** | **10-minute Redlock hold expires while user is typing UPI PIN** | Scheduled expiry / validation rejects payment order creation or marks booking `EXPIRED` (`409 BOOKING_HOLD_EXPIRED`). | Checkout countdown reaches `00:00`, disables Pay CTA, offers `"Check availability again"` to refresh quote/hold. |
| **EC-03** | **User closes app/browser tab right after UPI payment succeeds (before callback returns)** | Payment gateway webhook reconciles `payment.captured` and transitions booking to `CONFIRMED`, triggers notification/email. | Next time user opens **Trips**, booking appears as `CONFIRMED` with full check-in pass. |
| **EC-04** | **User taps Pay twice on flaky 4G train/highway connection** | Identical `Idempotency-Key` returns existing `PENDING_PAYMENT` booking / order instead of creating duplicate booking. | Button enters disabled loading state on first tap; prevents duplicate charges. |
| **EC-05** | **Client gateway SDK reports success, but signature verification fails (`400 SIGNATURE_MISMATCH`)** | Backend rejects confirmation, logs security event, awaits authoritative webhook or flags for reconciliation. | **Never shows Booking Confirmed.** Shows `"We could not verify payment yet — check Trips or contact support with reference TG-..."`. |
| **EC-06** | **Host changes nightly tariff while traveller is viewing stale Property Detail tab** | `POST /pricing/quote` and `POST /bookings` always compute current server price. | If total differs from previously quoted preview, checkout displays explicit `"Price updated by host from ₹4,000 to ₹4,500/night"` confirmation step before payment. |

---

## 2. Authentication & Session Edge Cases

| # | Scenario | Expected Backend Behaviour | Expected Frontend Behaviour |
|---|---|---|---|
| **EC-07** | **User enters wrong OTP 5 times** | Challenge locked (`423 OTP_MAX_ATTEMPTS`). | Input clears, shows `"Too many incorrect attempts. Request a new OTP in 45s."` |
| **EC-08** | **SMS OTP fails or delayed on regional carrier** | `502 OTP_DELIVERY_FAILED` or timeout. | Auth sheet offers immediate `"Try Email OTP instead"` link without losing checkout context. |
| **EC-09** | **Stolen/reused refresh token detected** | Backend revokes entire `auth_sessions` family (`401 REFRESH_TOKEN_REUSED`). | App clears local secure storage and prompts clean OTP re-authentication. |

---

## 3. Location, Maps & Network Edge Cases

| # | Scenario | Expected Backend Behaviour | Expected Frontend Behaviour |
|---|---|---|---|
| **EC-10** | **User searches gibberish or unseeded town (`"Xyzpur123"`)** | `autocomplete` and `properties/search` return `200 OK` with empty list `[]`. | Shows Warm Cream empty state: `"No destinations matched 'Xyzpur123'"` with popular Indian chips (`Goa`, `Udaipur`, `Jaipur`, `Manali`). |
| **EC-11** | **Map tiles fail to load (offline or tile CDN outage)** | N/A (Backend pins still served). | Map container displays clean fallback message `"Map preview unavailable offline"` with one-tap `"Switch to List View"` button. |
| **EC-12** | **Traveller in remote Himachal loses data after booking** | N/A | **Trips** reads persisted offline cache for confirmed booking reference, address, and host phone. |

---

## 4. Ask Me AI & Vendor Edge Cases

| # | Scenario | Expected Backend Behaviour | Expected Frontend Behaviour |
|---|---|---|---|
| **EC-13** | **Ask Me AI provider times out (> 10s) or returns malformed JSON** | Backend catches provider failure, queries deterministic top-rated stays/destinations from PostGIS, returns structured fallback blocks. | User receives valid stay cards with subtle banner `"Showing curated TravelGo stays while smart assistant reconnects."` |
| **EC-14** | **Ask Me user asks for `"illegal white-plate bike rental in Goa"`** | Grounded prompt/policy rejects private P2P listings; returns only verified commercial yellow-plate vendors or policy explanation. | Displays verified commercial rental vendors (`0%` initial platform commission) with compliance badge. |
| **EC-15** | **Local vendor attempts onboarding with private white number plate** | `422 COMMERCIAL_PLATE_REQUIRED` | Inline error explains Indian Motor Vehicles Act commercial plate requirement and blocks submission cleanly. |
