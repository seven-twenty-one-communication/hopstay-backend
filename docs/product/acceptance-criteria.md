# Indian Travelgo (TravelGo) — Product Acceptance Criteria

**Document Status:** Approved QA & Release Gate Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [User Stories](./user-stories.md) · [Functional Requirements](./functional-requirements.md) · [Implementation Checklist](../implementation/implementation-checklist.md)

---

## 1. Identity & Traveller Registration Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-ID-01** | New traveller completes Email OTP or Phone (`+91`) OTP registration and reaches the `Explore` screen without any Aadhaar, PAN, passport, or selfie input field or upload prompt. | Manual UI + E2E test across Web `/login` & Mobile `WelcomeAuthScreen`. |
| **AC-ID-02** | Submitting an expired or incorrect OTP returns a deterministic error without issuing tokens; exceeding retry threshold triggers rate-limit feedback with retry countdown. | Backend integration test + UI error state test. |
| **AC-ID-03** | Switching roles (e.g., `TRAVELLER` → `HOST`) requires server-side role grant; accessing `/host/*` or `/admin/*` endpoints without the matching role returns `403 Forbidden`. | API authorization test suite. |

---

## 2. Location, Maps & Discovery Criteria (Zero Google Places)

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-LOC-01** | Typing `"Goa"`, `"Anjuna"`, `"Jaipur"`, or `"Indore"` in Search Pill invokes only TravelGo backend endpoints (`/api/v1/locations/autocomplete`). Zero outbound requests to `maps.googleapis.com/maps/api/place/*`, `geocode/*`, or `directions/*` occur across Web and Mobile. | Network proxy / DevTools audit during search session. |
| **AC-LOC-02** | Web map renders using Leaflet + attributed OSM-compatible tile layer; Mobile map renders using native Google Maps SDK display-only view with markers sourced exclusively from TravelGo API responses. | Code inspection + runtime network trace. |
| **AC-LOC-03** | Distances shown to landmarks (e.g., *"~1.8 km from Anjuna Beach (straight-line)"*) never misrepresent straight-line PostGIS distance as driving time. | UI copy & tooltip audit. |
| **AC-LOC-04** | Properties in `DRAFT`, `UNDER_REVIEW`, `REJECTED`, or `SUSPENDED` states never appear in `/search`, map pins, or direct `/stays/{slug}` public views (`404` returned to public). | Integration + API visibility test. |

---

## 3. Stay Booking, Concurrency & Payment Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-BK-01** | Property Detail Page displays server-computed nightly tariff, fees, GST breakdown, and cancellation summary in `INR (₹)` matching backend paise calculation (`1 INR = 100 paise`). | API vs UI price parity test. |
| **AC-BK-02** | Two concurrent checkout requests for the exact same single-unit property and overlapping dates result in **1 reservation hold (`201/200`)** and **1 conflict error (`409 Conflict`)** — never two confirmed bookings. | Multi-threaded backend concurrency test. |
| **AC-BK-03** | If payment gateway client SDK reports success before webhook arrives, UI enters `"Verifying your payment..."` state and **does NOT display "Booking Confirmed"** until backend status returns `CONFIRMED`. | Simulated delayed-webhook E2E test. |
| **AC-BK-04** | Replaying the same payment success webhook 3 times creates **1** confirmed booking and **1** balanced double-entry ledger journal (`SUM(debit) == SUM(credit)`). | Webhook idempotency + ledger assertion test. |
| **AC-BK-05** | Confirmed booking appears in `Trips` tab (`Upcoming`) with Digital Travel Pass, booking ID, property address/directions coordinates, and server-calculated cancellation eligibility. | E2E Web + Mobile Trips verification. |

---

## 4. UI/UX, Palette & Navigation Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-UX-01** | Mobile bottom navigation renders exactly 5 tabs in exact order: `1. Explore`, `2. Ask Me`, `3. Wishlist`, `4. Trips`, `5. Profile`. | Mobile snapshot & navigation test. |
| **AC-UX-02** | Approved TravelGo colour palette (`#F36B45` Primary Orange, `#172B3A` Deep Navy, `#F7F4EF` Warm Cream, `#E5E9E8` Soft Grey, `#FFFFFF` White) is applied consistently once token migration is completed (see [Open Decisions](../implementation/open-decisions.md)); zero Scapia branding, credit card promos, or coin widgets appear anywhere. | Visual QA & design-token audit. |
| **AC-UX-03** | Every screen implements defined Loading (skeleton), Empty, Error (with retry), and Success states. | Screen-level QA checklist across Web & Mobile. |

---

## 5. Partner, Vendor & Admin Separation Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-SUP-01** | Accommodation Partner onboarding and Local Rental Vendor onboarding are distinct routes/flows with separate data models and approval checklists. | Route & schema verification. |
| **AC-SUP-02** | Local Rental Vendor onboarding displays `₹0` onboarding/listing fee and `0%` initial platform commission alongside explicit notice that the 0% rate is an initial launch policy subject to future change with notice. | UI copy + policy version snapshot check. |
| **AC-SUP-03** | Admin moderation actions (`APPROVE`, `REJECT`, `SUSPEND`, `REFUND`) fail without a reason string and write an immutable audit log entry with actor ID and timestamp. | Backend audit-log integration test. |

---

## 6. Ask Me AI Grounding Criteria (Stage B)

| ID | Criterion | Verification Method |
|---|---|---|
| **AC-AI-01** | *Ask Me* responses referencing stays or curated POIs include canonical TravelGo record IDs/slugs and match current DB pricing/attributes; zero fabricated property names or prices appear. | Grounding evaluation test suite (adversarial prompts for non-existent hotels/dates). |
| **AC-AI-02** | When user query omits dates/budget or matches zero DB stays, *Ask Me* returns structured clarifying question chips or explicitly reports no verified inventory found. | Prompt regression suite. |
| **AC-AI-03** | UI badges clearly separate **Verified TravelGo Stays/Rentals** from **Curated Suggestions / AI Itinerary Framing**. | UI component & payload schema check. |
