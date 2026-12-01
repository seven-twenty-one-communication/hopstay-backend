# Indian Travelgo (TravelGo) — Functional Requirements

**Document Status:** Approved Functional Specification  
**Last Updated:** December 1, 2026  
**Cross-References:** [MVP Scope](./mvp-scope.md) · [User Stories](./user-stories.md) · [Acceptance Criteria](./acceptance-criteria.md) · [API Documentation](../03_api/API-DOCUMENTATION.md)

> **Implementation Alignment Note:** In the current repository, Phase 01 Identity scaffolding (`IdentityController`, Email/Phone OTP adapters, JWT) and Phase 02 Location scaffolding (`LocationController`, `InternalLocationProvider`) exist as baseline code. All other domain endpoints referenced below represent **Proposed API Contracts (Not Yet Implemented)** until their respective phases are built.

---

## FR-01: Identity, Authentication & Role-Based Access

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-01.1** | Users can register and sign in using Email OTP or Indian Mobile Phone (`+91`) OTP. | P0 (MVP) | Uses existing `auth_` OTP challenge + throttling pipeline; verify live SES/2Factor credentials before beta. |
| **FR-01.2** | Ordinary traveller registration and stay booking MUST NOT require Aadhaar, PAN, selfie, or government ID document upload. | P0 (MVP) | Mandatory policy rule. |
| **FR-01.3** | One user identity supports multiple additive roles (`TRAVELLER`, `HOST`, `RENTAL_VENDOR`, `OPS_ADMIN`, `FINANCE_ADMIN`, `SUPER_ADMIN`). | P0 (MVP) | Server-side RBAC enforces actor, role, and resource ownership on every request. |
| **FR-01.4** | Users can view and edit their display name, preferred contact email/phone, notification consent, and logout / revoke active sessions. | P0 (MVP) | Account deletion / correction request workflow required for privacy compliance. |

---

## FR-02: TravelGo-Owned Location & Discovery Engine (Zero Google Places)

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-02.1** | Autocomplete MUST query TravelGo's internal PostgreSQL catalog (`pg_trgm` + PostGIS) for states, cities, localities, landmarks, beaches, monuments, and approved stays. | P0 (MVP) | **Zero calls** to Google Places Autocomplete, Details, or Nearby Search. |
| **FR-02.2** | Search results support bounding-box (`bbox`) and radial (`lat`, `lng`, `radiusKm`) spatial queries via PostGIS. | P0 (MVP) | Straight-line coordinate distance must be labelled clearly as approximate distance, not road travel time. |
| **FR-02.3** | Web maps render via Leaflet with an attributed OSM-compatible tile source; Mobile maps render via native Google Maps SDK display-only bindings. | P0 (MVP) | All map markers originate exclusively from TravelGo backend API responses. |
| **FR-02.4** | Curated destination guides and nearby POIs (beaches, forts, cafés, rental hubs) include provenance metadata, category tags, coordinates, and freshness timestamps. | P0 (MVP) / Stage B | Deterministic `nearby` endpoint serves both Explore UI and Ask Me AI retrieval. |

---

## FR-03: Accommodation Marketplace & Search

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-03.1** | Travellers can search stays by destination/locality, check-in/check-out dates, and guest count (adults, children). | P0 (MVP) | Search results never imply availability until a date-range availability check succeeds. |
| **FR-03.2** | Travellers can filter stays by price range (`INR`), property type (Villa, Homestay, Heritage Haveli, Boutique Resort, Apartment, Hostel), amenities, rating, instant-book vs request, and cancellation policy tier. | P0 (MVP) | Filter state synchronizes between List view and Map view. |
| **FR-03.3** | Stay Detail Page displays up to 5+ curated photos, host card, verified amenities, house rules, check-in/out times, cancellation policy, approximate/approved map pin, reviews, and a live server-calculated price breakdown. | P0 (MVP) | All prices returned in paise (`BIGINT`) and formatted in `INR (₹)`. |
| **FR-03.4** | Only listings in `APPROVED` + `ACTIVE` state appear in public search and direct SEO pages. `DRAFT`, `UNDER_REVIEW`, `REJECTED`, and `SUSPENDED` listings are hidden from travellers. | P0 (MVP) | Enforced at query/service layer. |

---

## FR-04: Wishlist & Trip Management

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-04.1** | Authenticated travellers can save/remove stays and curated destinations to their Wishlist, accessible from the `Wishlist` bottom tab. | P0 (MVP) | Unauthenticated taps prompt lightweight OTP login and preserve intent. |
| **FR-04.2** | The `Trips` tab displays bookings segmented into `Upcoming`, `Completed`, and `Cancelled` with booking reference ID, stay summary, dates, payment status, and cancellation eligibility. | P0 (MVP) | Includes Scapia-polished Digital Travel Pass UI for confirmed stays. |
| **FR-04.3** | Travellers can initiate eligible booking cancellations and track refund status (`PENDING`, `INITIATED`, `PROCESSED`, `FAILED`) inside `Trips`. | P0 (MVP) | Refund amount calculated strictly on server using booking-time policy snapshot. |

---

## FR-05: Transactional Stay Booking & Payments

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-05.1** | Initiating checkout validates date availability in PostgreSQL (supported by optional Redis lock contention guard) and creates a time-bounded reservation hold (e.g., 10 minutes). | P0 (MVP) | PostgreSQL transaction/constraint is the source of truth for concurrency correctness. |
| **FR-05.2** | Backend computes and persists an immutable booking price snapshot: base tariff, fees, GST slab, platform commission (`%` per active policy version — proposed 8% TBD), and total payable in paise. | P0 (MVP) | Historical bookings are immune to later tariff or commission updates. |
| **FR-05.3** | Payment order creation and webhook verification are idempotent. Duplicate gateway webhooks MUST NOT create duplicate bookings or ledger entries. | P0 (MVP) | Booking status transitions to `CONFIRMED` **only** after server-side payment verification + availability check succeed. |
| **FR-05.4** | Client UI MUST NOT render a "Booking Confirmed" state from client-side gateway callbacks alone; it must verify backend booking status (`CONFIRMED`). | P0 (MVP) | Show "Verifying Payment..." state while awaiting webhook/server confirmation. |
| **FR-05.5** | Every financial state change (payment capture, refund, fee, payable) writes balanced Debit/Credit rows to an append-only double-entry ledger. | P0 (MVP) | Settlement is not labelled "escrow" unless legally verified. |

---

## FR-06: Accommodation Partner (Host) Portal

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-06.1** | Users can apply for the Accommodation Partner (`HOST`) role through a dedicated Host onboarding flow (separate from Local Rental Vendors). | P0 (MVP) | Payout/bank verification follows payment-provider compliance requirements. |
| **FR-06.2** | Hosts can create and edit property drafts, upload photos via short-lived presigned S3/R2 URLs, set location pin, amenities, house rules, nightly rates, and calendar availability blocks. | P0 (MVP) | Uploaded media passes size/MIME validation before persistence. |
| **FR-06.3** | Hosts can submit drafts for Operations review, view rejection reasons if returned, manage incoming bookings/cancellations, and inspect earnings derived from reconciled ledger entries. | P0 (MVP) | Hosts only see bookings for properties they own. |

---

## FR-07: Local Rental Vendor Onboarding & Fleet (Stage B)

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-07.1** | Local rental vendors (scooters, bikes, cars, local transport) onboard through a **separate Vendor flow** with **FREE onboarding/listing and 0% initial commission** (initial policy only). | Stage B | Terms record explicit policy version noting initial 0% promo is non-permanent. |
| **FR-07.2** | Vendors submit vehicle details, pickup hub coordinates, daily/hourly tariff, security deposit rules, and required commercial compliance documents (e.g., yellow-plate RC, commercial insurance, permits per state law). | Stage B | Listings remain `UNDER_REVIEW` until Ops Admin approves compliance gate. |
| **FR-07.3** | Rental handover supports 4-angle vehicle condition photos, odometer/fuel recording, and traveller OTP confirmation at pickup and return to prevent deposit disputes. | Stage B | Evidence stored privately with booking audit trail. |

---

## FR-08: Ask Me AI Concierge (Stage B)

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-08.1** | *Ask Me* accepts natural-language trip queries (e.g., *"3-day relaxed North Goa stay under ₹5,000/night near quiet beaches"*) and resolves destination entities against TravelGo's internal database. | Stage B | Accessible from the 2nd bottom navigation tab (`Ask Me`). |
| **FR-08.2** | *Ask Me* MUST ground all stay, rental, and POI references in retrieved TravelGo backend records and MUST NEVER invent prices, availability, ratings, or booking confirmations. | Stage B | Strict anti-hallucination prompt & schema validation. |
| **FR-08.3** | *Ask Me* returns **structured renderable JSON blocks** alongside conversational prose: verified Stay Cards, Curated POI Cards, Itinerary Day Blocks, Clarifying Question Chips, and canonical deep links (`/stays/{slug}`, `/destinations/{slug}`). | Stage B | Distinguishes clearly between `VERIFIED_INVENTORY` (live DB) and `CURATED_SUGGESTION` (editorial/AI framing). |
| **FR-08.4** | When query parameters (dates, budget, party size, destination) are missing or no inventory matches, *Ask Me* asks concise clarifying questions or transparently states the inventory gap. | Stage B | User can clear or delete conversation history. |

---

## FR-09: Operations & Support Admin Portal

| ID | Requirement | Priority | Notes / Constraints |
|---|---|---|---|
| **FR-09.1** | Operations Admins review pending Accommodation Partners, Property Listings, and (Stage B) Local Rental Vendors/Vehicles with Approve / Request Changes / Reject actions requiring a mandatory reason code. | P0 (MVP) / Stage B | Every moderation action is logged with actor ID, timestamp, and reason. |
| **FR-09.2** | Admins can inspect bookings (masked PII by default, case-scoped), trigger policy-compliant manual refunds/cancellations, manage curated destinations/POIs, and configure commission rates (Super Admin, dual-control/audited). | P0 (MVP) | UI hiding is never treated as security; enforced server-side. |
