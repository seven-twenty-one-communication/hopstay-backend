# Indian Travelgo (TravelGo) — Development Phases & Delivery Sequence

**Document Status:** Approved Execution Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [December 2026 Execution Plan](../04_phases/DECEMBER-2026-EXECUTION-PLAN.md) · [Development Status](../DEVELOPMENT-STATUS.md) · [MVP Scope](../product/mvp-scope.md) · [Open Decisions](./open-decisions.md)

---

## 1. Strategic Sequencing Principle

Indian Travelgo delivers in a **two-wave MVP sequence** aligned with the **December 2026 5-Phase Plan** (`Dec 1 – Dec 31, 2026`):

1. **Wave 1 — Stay MVP + Internal Location Core (Phases 1–3, Target Gate 3: Dec 18, 2026):**
   - Complete Identity/OTP (no mandatory traveller Aadhaar/PAN/selfie), Design Token alignment (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`), Internal PostGIS Location Engine (zero Google Places), Accommodation Search & Map/List Discovery, Property Detail, Wishlist, Atomic Stay Booking + Payment Verification, Trips Digital Travel Pass, and baseline Host/Admin moderation.
2. **Wave 2 — Local Rental Vendors + Ask Me AI + Full Operations Polish (Phases 4–5, Target Gates 4–5: Dec 24 – Dec 31, 2026):**
   - Grounded *Ask Me* AI concierge returning structured cards from TravelGo DB, separate Local Rental Vendor onboarding (free onboarding & 0% initial commission), commercial compliance review & 4-photo + OTP handover, double-blind reviews, notifications, security/load hardening, and release candidates.

> **Current Codebase Baseline (Verified Dec 1, 2026):**
> - `backend/app` currently contains Phase 1 Identity scaffolding (`IdentityController`, `IdentityAuthService`, `OtpService`, `SesSmtpEmailOtpSender`, `TwoFactorPhoneOtpSender`, `JwtTokenService`) and Phase 2 Location scaffolding (`LocationController`, `InternalLocationProvider`, `GooglePlacesLocationProvider` stub).
> - `apps/web` and `apps/mobile` contain starter shells (`WelcomeAuthScreen`, `TabsShell`, `ExploreScreen`, `FreeMapAdapter`, `(auth)`, `(guest)`).
> - `packages/design-tokens` exists with legacy `#BC654A` / `#19382F` tokens pending approved migration to `#F36B45` / `#172B3A`.
> - Accommodation, Booking, Payments, Local Rentals, Ask Me, and Admin modules are **not yet implemented** in `backend/app`.

---

## 2. Phase-by-Phase Breakdown

```mermaid
flowchart LR
    P1["Phase 1 (Dec 1-5)\nAuth, Profile & Palette Tokens"] --> P2["Phase 2 (Dec 6-11)\nInternal PostGIS Location & Explore UI"]
    P2 --> P3["Phase 3 (Dec 12-18)\nStay MVP: PDP, Redlock Booking & Trips"]
    P3 --> G3{"Gate 3\nStay MVP Beta"}
    G3 --> P4["Phase 4 (Dec 19-24)\nAsk Me AI & Local Rental Vendors"]
    P4 --> P5["Phase 5 (Dec 25-31)\nPortals, Reviews, Hardening & RC"]
```

### Phase 1: Foundations, Design Tokens & Traveller Identity (`Dec 1 – Dec 5, 2026`)
- **Objective:** Finalize frictionless Email/Phone OTP auth, JWT refresh rotation, lightweight user profile/consent, and migrate `@travellgo/design-tokens` to the approved `#F36B45 / #172B3A / #F7F4EF / #E5E9E8 / #FFFFFF` palette.
- **Mobile Shell:** Lock the 5-tab bottom navigation order: `1. Explore`, `2. Ask Me`, `3. Wishlist`, `4. Trips`, `5. Profile`.
- **Gate 1 Exit:** Traveller signs up/in via OTP (zero Aadhaar/PAN/selfie) on Web and Mobile, edits profile, and sees TravelGo's approved palette.

### Phase 2: Internal Location Engine & Explore / Search / Map (`Dec 6 – Dec 11, 2026`)
- **Objective:** Operationalize TravelGo's owned PostGIS + `pg_trgm` catalog (`loc_` tables + Flyway seeds for initial cities such as Goa, Jaipur, Udaipur, Manali, Indore — *illustrative*), zero Google Places Search calls, Airbnb-style collapsing Search Pill, category rails, and split List + Map views.
- **Maps:** Leaflet + OSM-compatible tiles on Web; native Google Maps SDK display-only bindings on Mobile (`FreeMapAdapter`).
- **Gate 2 Exit:** Sub-100ms internal autocomplete and synchronized List/Map browsing with zero Google Places outbound requests.

### Phase 3: Stay Marketplace, Wishlist, Atomic Checkout & Trips (`Dec 12 – Dec 18, 2026` — **Stay MVP Beta**)
- **Objective:** Deliver the complete revenue-generating stay booking vertical:
  - `prop_` domain: Property CRUD, S3/R2 presigned photo uploads, amenities, house rules, seasonal pricing, Host draft submission & Admin quick-approve baseline.
  - `book_` & `pay_` domains: PostgreSQL transactional availability locking (+ Redis contention guard), price/tax/commission snapshot in paise (`BIGINT`), payment gateway order creation, idempotent webhook verification, double-entry ledger, and Trips Digital Travel Pass.
  - `Wishlist` tab persistence across Web and Mobile.
- **Gate 3 Exit (Stay MVP Beta):** Concurrent booking test passes (zero double bookings); UI waits for backend confirmation before showing `CONFIRMED` Digital Travel Pass; Host can list and Admin can approve a stay.

### Phase 4: Ask Me AI Concierge & Local Rental Vendors (`Dec 19 – Dec 24, 2026`)
- **Objective:** Launch Wave 2 differentiators cleanly on top of the verified Stay + Location foundation:
  - **Ask Me (`askme_`):** Grounded LLM adapter reading strictly from `loc_`, `prop_`, and `veh_` DB records; returns structured JSON cards (Stay Cards, Curated POI Cards, Clarifying Chips, Inventory Gap Notices) with canonical links and explicit Verified vs Suggestion labels.
  - **Local Rental Vendors (`veh_`):** Separate Vendor onboarding flow (FREE onboarding/listing & 0% initial commission policy), commercial plate/permit review queue, fleet search, rental booking, and 4-photo + OTP handover/return inspection.
- **Gate 4 Exit:** Grounded *Ask Me* passes anti-hallucination suite; separate Local Vendor flow lists a verified scooter/car and completes OTP handover.

### Phase 5: Partner/Admin Portals, Reviews, Hardening & Launch Candidate (`Dec 25 – Dec 31, 2026`)
- **Objective:** Complete Host earnings ledger views, Operations/Support Admin moderation & refund console, double-blind verified stay reviews, transactional notifications (Email/SMS), security/privacy audit, load testing, and Web + Mobile release builds.
- **Gate 5 Exit (Dec 31 Launch Candidate):** CI green (`backend` tests, `apps/web` Next.js build, `apps/mobile` TypeScript + Expo export), security & privacy checklist signed off, and open business decisions resolved before public rollout.
