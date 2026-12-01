# Indian Travelgo (TravelGo) — Implementation & Verification Checklist

**Document Status:** Living Execution Checklist  
**Last Updated:** December 1, 2026  
**Cross-References:** [Development Phases](./development-phases.md) · [Parallel Plan](./frontend-backend-parallel-plan.md) · [Acceptance Criteria](../product/acceptance-criteria.md) · [Open Decisions](./open-decisions.md)

---

## 0. Current Baseline Status (Verified Dec 1, 2026)

- [x] Repository monorepo structure (`backend/`, `apps/web/`, `apps/mobile/`, `packages/design-tokens/`) initialized.
- [x] Phase 1 Identity backend scaffolding present (`IdentityController`, OTP challenge/throttle, SES SMTP & 2Factor adapters, JWT service).
- [x] Phase 2 Location backend scaffolding present (`LocationController`, `InternalLocationProvider`, `GooglePlacesLocationProvider` stub).
- [ ] Live SES SMTP & 2Factor SMS credentials verified in staging environment.
- [ ] `packages/design-tokens` migrated from legacy `#BC654A / #19382F` to approved `#F36B45 / #172B3A / #F7F4EF / #E5E9E8 / #FFFFFF`.

---

## 1. Wave 1: Stay MVP + Internal Location Core

### 1.1 Design System & Navigation Shell
- [ ] Update `packages/design-tokens` to approved palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) and verify WCAG AA contrast for all text/CTA pairings.
- [ ] Implement exact 5-tab mobile bottom navigation: `1. Explore`, `2. Ask Me`, `3. Wishlist`, `4. Trips`, `5. Profile`.
- [ ] Ensure zero Scapia branding, credit card promos, coin systems, or fintech elements exist anywhere in UI copy or components.
- [ ] Implement Skeleton Loading, Empty, Error (retry), and Success states across every Web and Mobile screen.

### 1.2 Identity & Profile (`auth_`, `user_`)
- [ ] Verify Email OTP and `+91` Phone OTP end-to-end flows on Web and Mobile.
- [ ] Confirm **zero** Aadhaar, PAN, passport, or selfie fields exist in traveller registration or stay checkout.
- [ ] Implement JWT refresh rotation, logout/session revocation, and `GET/PATCH /users/me` profile + consent persistence.
- [ ] Implement additive multi-role switcher (`TRAVELLER` / `HOST` / `RENTAL_VENDOR`) with server-side RBAC enforcement (`403` on unauthorized access).

### 1.3 Internal Location Engine & Maps (`loc_`)
- [ ] Create Flyway migrations for `loc_` tables (countries, states, cities, localities, POIs) with PostGIS `GEOMETRY(Point, 4326)` and `pg_trgm` indexes.
- [ ] Seed curated Indian launch destinations and landmarks (e.g., Goa, Jaipur, Udaipur, Manali, Indore — pending final launch city selection).
- [ ] Implement `GET /api/v1/locations/autocomplete`, `GET /api/v1/locations/nearby`, and `GET /api/v1/destinations/{slug}` using `InternalLocationProvider` only.
- [ ] Configure Web Leaflet + attributed OSM-compatible tiles; configure Mobile native Google Maps SDK display-only bindings with restricted API keys & billing alerts.
- [ ] Run network audit confirming **zero** calls to Google Places Autocomplete, Details, Nearby Search, Geocoding, or Directions APIs.

### 1.4 Accommodation Marketplace, Wishlist & Booking (`prop_`, `book_`, `pay_`)
- [ ] Implement `prop_` Flyway schema, Host draft/submit/publish states, S3/R2 presigned image upload pipeline, and seasonal pricing rules.
- [ ] Implement `GET /api/v1/stays/search` (paginated, filterable by dates, guests, INR range, property type, amenities, cancellation tier, radius/bbox) and `GET /api/v1/stays/{slug}`.
- [ ] Implement Wishlist APIs (`GET/POST/DELETE /api/v1/wishlists`) wired to `Wishlist` tab and stay cards.
- [ ] Implement atomic availability check + time-bounded reservation hold (`book_`) using PostgreSQL transactional locking (+ Redis lock contention guard).
- [ ] Implement server-side price/GST/commission snapshot in **paise (`BIGINT`)** with `policy_version` (using admin-configurable accommodation commission rate — proposed 8% TBD).
- [ ] Integrate payment gateway order creation + HMAC-verified idempotent webhook handler + append-only double-entry ledger (`SUM(debit) == SUM(credit)`).
- [ ] Verify frontend **never** renders "Booking Confirmed" until backend confirms `CONFIRMED` status.
- [ ] Implement `Trips` tab (`Upcoming`, `Completed`, `Cancelled`), Digital Travel Pass, cancellation eligibility check, and refund state tracker.

### 1.5 Host & Admin MVP Baseline
- [ ] Build **Accommodation Partner Onboarding** flow (completely separate from Local Rental Vendors).
- [ ] Build Host property wizard, calendar block manager, booking list, and reconciled INR earnings view.
- [ ] Build Operations Admin review queue (`APPROVE` / `REQUEST_CHANGES` / `REJECT` with mandatory reason + immutable audit log).
- [ ] Build case-scoped Admin booking lookup & audited refund tool (with masked PII by default).

---

## 2. Wave 2: Ask Me AI & Local Rental Vendors

### 2.1 Grounded "Ask Me" Concierge (`askme_`)
- [ ] Implement `POST /api/v1/askme/query` retrieving exclusively from TravelGo `loc_`, `prop_`, and `veh_` database records.
- [ ] Enforce strict structured JSON response schema (`summaryText`, `clarifyingQuestions[]`, `verifiedListings[]`, `curatedSuggestions[]`, `dataGapNotice`).
- [ ] Add UI attribution badges clearly separating **Verified TravelGo Inventory** from **Curated Suggestions**.
- [ ] Run anti-hallucination adversarial test suite (non-existent hotels, unverified availability, made-up prices).
- [ ] Implement conversation history clear/delete controls and per-user rate/budget limits.

### 2.2 Local Rental Vendors & Handover (`veh_`)
- [ ] Build **separate Local Rental Vendor Onboarding** flow with **FREE listing and 0% initial commission** (explicitly documented as initial policy only).
- [ ] Implement commercial eligibility upload (commercial plate RC, insurance, state permit per legal review) and Admin approval gate (`UNDER_REVIEW` → `APPROVED`).
- [ ] Implement vehicle discovery & rental booking flow with independent state machine and deposit terms.
- [ ] Implement 4-photo pickup/return inspection upload + traveller OTP confirmation workflow.

---

## 3. Pre-Launch Security, Quality & Operations Sign-Off

- [ ] Concurrency test: 20 simultaneous booking attempts for same dates → 1 success, 19 clean `409` conflicts.
- [ ] Webhook replay test: 3x duplicate payment webhook → 1 booking confirmation, 1 ledger journal.
- [ ] PII log redaction verified across backend logs (no OTPs, JWTs, phone numbers, or emails in plaintext logs).
- [ ] Automated PostgreSQL + PostGIS backup and tested restore drill completed.
- [ ] SEO metadata, canonicals, sitemaps, and `noindex` tags verified on Web routes.
- [ ] All [Open Decisions](./open-decisions.md) resolved and signed off by Product, Finance, and Legal leads.
