# HopStay — Product Requirements and MVP

**Status:** Planning baseline; decisions marked proposed/open require approval.  
**Authority:** User brief and clarifications in this session. Existing architecture documents are historical proposals unless revalidated here.  
**Last reviewed:** 2026-11-23

## 1. Executive summary

HopStay is an India-focused travel marketplace for accommodation, locally curated discovery, and (in a subsequent release) eligible vehicle rentals, with AskMe as a grounded travel-planning assistant. The product goal is to take a traveller from destination discovery through a trustworthy stay booking and ongoing trip management, while giving hosts operational tools and administrators review and control.

The recommended initial product includes a responsive Next.js web application and Android/iOS applications built with React Native. They share backend APIs and business rules. The first complete customer release prioritizes stays; internal location discovery and map rendering are part of the platform foundation. Vehicle rentals and AskMe follow the stay MVP, while the initial platform model and APIs leave room for both.

**Strict location rule:** MVP location discovery is served only by HopStay's internal catalog and marketplace records. Google Places APIs and unapproved paid substitutes are excluded. Web maps use a configurable Leaflet renderer with a properly licensed, attributed tile source. Native applications may render Google Maps with the native SDK only; no Places, Geocoding, Directions, Places photos, or hidden search calls are permitted. Rendering costs, quotas, terms, and keys still require review.

## 2. Confirmed requirements, proposals, and open decisions

| Classification | Item |
|---|---|
| Confirmed | India launch; national-capable geography model. Initial live cities/states remain unselected. |
| Confirmed | Web plus native Android/iOS in the initial product scope. React Native is the selected planning assumption; use native Google Maps SDK bindings for maps. |
| Confirmed | Leaflet and OSM-compatible tiles are the proposed web-map approach. Places Search APIs are strictly excluded. |
| Proposed | Accommodation take rate of 8%, admin-configurable and subject to approval. |
| Proposed | Vehicle listings free and platform vehicle commission 0% at launch, configurable for future policy changes. |
| Confirmed | Do not represent settlement as escrow unless the gateway product and legal treatment have been verified. Start from supported gateway settlements plus an auditable internal ledger. |
| Recommended, not confirmed | Maintain internally curated/verified destination content with provenance; ingest third-party datasets only after license, attribution, and quality review. |
| Open | Launch supply regions, exact listing eligibility, provider verification policy, cancellation/refund policy, map tile service at scale, and engineering team/effort assumptions. |

## 3. Product principles

1. Make booking state and financial state independently explicit; frontend success is never proof of payment.
2. Display only listings, rates, availability, ratings, distances, and operating information supported by a current internal record or a clearly identified factual source.
3. Use consent and purpose limitation for precise location, identity, and trip data.
4. Approve hosts, providers, and listings according to documented criteria before publication.
5. Keep one modular backend and shared contracts initially; add distributed services only for measured requirements.
6. Never imply that a map tile or native SDK is cost-free, licensed for all usage, or a source of place data.
7. Prefer a complete, supportable stay booking journey over launching every marketplace vertical simultaneously.

## 4. Personas and role/permission matrix

Users may hold multiple roles. Roles are grants, not mutually exclusive account types. Every server-side authorization check must verify the actor, active role, resource ownership/assignment, record state, and requested action. UI hiding is not authorization.

| Capability | Guest | Host | Vehicle provider | Support/operations admin | Finance admin | Super admin |
|---|---:|---:|---:|---:|---:|---:|
| Search public locations and approved listings | Yes | Yes | Yes | Yes | Yes | Yes |
| Manage own profile, preferences, consent | Yes | Yes | Yes | Limited support view | Limited support view | Audited support view |
| Create/manage own accommodation listings | No | Yes | No | Moderate/approve only | No | Policy override, audited |
| Manage own vehicle fleet and bookings | No | No | Yes | Verify/moderate only | No | Policy override, audited |
| Book/cancel own reservations and submit eligible reviews | Yes | Yes | Yes | No | No | No |
| View bookings for owned/assigned inventory | No | Yes | Yes | Support-scoped, audited | Read-only as needed | Audited |
| Verify KYC/listings, handle safety/support cases | No | No | No | Yes, least privilege | No | Yes |
| Reconcile payments, refunds, payouts, ledger reports | No | No | Own earnings only | Limited case context | Yes | Yes |
| Configure roles, commissions, platform policies | No | No | No | No | No | Yes |
| View/export sensitive identity or financial data | Own records only | Own records only | Own records only | Masked, case-scoped | Masked, finance-scoped | Justified, audited |

Initial permission names should be action-oriented and resource-scoped (for example `property:list`, `property:approve`, `booking:read:owned`, `payment:refund`, `commission:configure`). Super-admin status must not silently bypass audit, authentication, or dual-control policy for high-risk finance operations.

## 5. Feature inventory

### Guest marketplace
- Account creation/sign-in, profile, preferences, consent and secure sessions.
- Search destinations, cities, localities, landmarks, and approved properties using internal data.
- Filter by dates, guests, price, type, amenities, rating, availability, cancellation terms, and distance to an internal location.
- List/map results; detail pages with gallery, host, verified attributes, house rules, location, availability, total-price breakdown, reviews, and cancellation terms.
- Reservation, payment, confirmation, reference, notifications, booking history, cancellation/refund state, and support contact.
- Save/share public destinations and properties. Precise location is optional and permission-gated.

### Host
- Host onboarding and verification; property wizard, draft/review/published/suspended states.
- Property metadata, location pin, photographs, amenities, house rules, pricing, availability, and booking rules.
- Booking request/acceptance management where the selected booking policy requires it; cancellation handling.
- Payout/earnings view derived from reconciled financial records; reviews and profile settings.

### Vehicle rentals (post-stay-MVP release)
- Provider onboarding and review; commercial eligibility and documents subject to state-specific qualified legal review.
- Vehicle details, photos, pickup locations, rate/deposit/conditions, availability, required renter documents, and moderation.
- Search, request/confirmation, independently tracked payment and booking states, pickup/return evidence, disputes, cancellation, and support.
- Distinguish self-drive rental from chauffeur-driven services. Do not publish a vehicle/provider until the documented verification gate passes.

### AskMe (post-stay-MVP release)
- Conversational trip planning and follow-ups, grounded in internal destinations, curated POIs, approved inventory, and explicitly attributed current data.
- Nearby attractions, restaurants, activities, available platform-listed stays/vehicles, and approximate straight-line proximity from stored coordinates.
- No invented businesses, rates, availability, opening hours, route distances, or booking confirmations. If internal evidence is missing or stale, say so.
- User-controlled conversation history, rate/cost limits, privacy controls, and a replaceable model/provider adapter.

### Discovery, admin, and operations
- Own database for countries, states/UTs, cities, destinations, attractions, curated restaurants/activities, rental hubs, and marketplace listings.
- Search around an explicit destination or consented current location; map markers always originate from backend data.
- Admin review queues for users/providers/listings, policy controls, booking support, refunds/disputes, review moderation, configuration, reports, and immutable audit records.
- Email/in-app notifications in the initial operational design; SMS/OTP and push timing/channel remain a cost and launch decision.
- Travel experience/activity providers are a future provider category; they are not part of the stay MVP until inventory, verification, booking and liability policies are defined.

## 6. Functional requirements

### Identity and roles
- Support one identity with multiple roles and explicit role activation/authorization.
- Support verification status and expiration/review history without treating a document upload as verification.
- Provide account recovery, session revocation, rate limits, and auditable role/permission changes.

### Catalog and discovery
- Every location/listing has stable identity, category, display name, description, coordinates where appropriate, status, provenance, timestamps, and image rights/source.
- Search APIs are paginated, bounded, validated, and return source/coordinate semantics (not a route guarantee).
- PostGIS indexes support radius and bounding-box retrieval; trigram/full-text indexes support internal matching.
- Search results never imply availability until a date-specific availability check succeeds.

### Reservations and money
- Accommodation and vehicle booking domains have independent rules and lifecycle state machines. Payment state is separate from reservation state.
- Quote prices on the server and persist a booking-time price/tax/commission snapshot with policy version; do not re-calculate old bookings from current rates.
- Make creation, expiry, cancellation, capture, refund, and webhook handlers idempotent and auditable.
- Resolve concurrent reservations in PostgreSQL transactions and constraints/locking. Redis locks may reduce contention but are not the correctness boundary.
- Confirm booking only after a trusted server-side gateway event and availability validation; define recovery for late/duplicate events and expiry races.
- Model partial refunds, gateway fees/adjustments, deposits, provider payables, and reconciliation without assuming a particular gateway supports escrow or split payouts.

### Content, review, and administration
- Reviews require a qualifying completed booking and are target-specific; moderation and provider replies are auditable.
- Admins can only access the least data needed for an assigned case; sensitive exports and financial actions are logged.
- Published content changes, prices, terms, commission rules, moderation actions, refunds, and role grants have an actor and audit trail.

## 7. Non-functional requirements and proposed acceptance targets

Targets are provisional until measured against an agreed launch load and service tier.

| Quality | Requirement / proposed baseline |
|---|---|
| Security | TLS; least-privilege RBAC; strong password/OTP/session controls; input/output validation; secure cookies as appropriate; webhook signature verification; secrets outside source; protected uploads; audit sensitive actions. Threat model and independent review before launch. |
| Privacy | Data minimization, purpose and retention schedule, clear notices/consent where required, access/correction/deletion workflow, privacy-safe logs, location permission, incident process; verify current applicable law with qualified counsel. |
| Availability | Defined SLOs and recovery objectives before production; restore-tested backups; health checks; graceful degradation for AI/maps/notification vendors. |
| Performance | Establish baseline load tests. Proposed public search/listing API p95 under 500 ms at agreed launch load, excluding third-party map tile and AI latency; revise after measurement. |
| Correctness | No double booking under concurrent requests; duplicate payment webhooks produce one financial effect; every journal balances; no payment is confirmed from client callback alone. |
| Accessibility | Keyboard and screen-reader support; contrast, focus, error messaging, reduced motion, and accessible native controls. Target WCAG 2.2 AA for web subject to assessment. |
| SEO | Public destination and approved public property pages render indexable metadata/canonical URLs/sitemaps/schema where valid. Account, booking, KYC, and admin pages are private/noindex. |
| Operations | Structured redacted logs, traces/metrics, correlation IDs, alerting, runbooks, rate limits, vendor budgets/alerts, rollback, incident and support escalation. |
| Portability | Versioned REST contracts; Flyway migrations; containerized local services; tested database backup/restore; external vendors behind adapters. |

## 8. End-to-end user journeys

### Guest stays
1. Browse a destination or enter a city/locality; results are from internal catalog/listings.
2. Enter dates and party size; inspect filters and map/list results.
3. Open an approved property page; review verified details, host, rules, cancellation policy, and a server-calculated total.
4. Check availability and create a time-bounded reservation hold atomically.
5. Authenticate if necessary, create a server-side gateway order, and complete hosted/approved checkout.
6. Receive server-verified payment result; booking is confirmed only after availability and payment reconciliation succeed.
7. View booking, contact support/host using the approved channel, cancel if eligible, track refund state, and review after completion.

### Host
1. Register/sign in, request host role, accept required notices, and submit verification materials through private upload.
2. Create a draft, add property/location/media/amenities/terms/pricing/availability, preview, and submit.
3. Operations reviews evidence; reject with reason or approve; only approved active listings become public/searchable.
4. Manage inventory/calendar/reservations, view guest booking details permitted for operations, handle cancellations, and reconcile earnings/payout history.

### Vehicle provider (later release)
1. Apply for provider status; submit business/vehicle/insurance/permit evidence requested by the reviewed policy.
2. Admin/legal operations review applicability and validity; vehicle remains unpublished until approved.
3. Set destination, pickup point, rate, deposit, conditions, and availability; request/accept reservation under vehicle-specific rules.
4. Complete documented pickup/return inspection and dispute flow; platform records evidence and settlement/refund status.

### AskMe (later release)
1. User asks about a destination; resolve entities against internal destination/POI data.
2. Retrieve eligible current listings/POIs server-side with provenance, coordinates, freshness, and dates as applicable.
3. Generate an answer from only that context; attach source/listing links and distinguish approximate coordinate distance from road travel.
4. If no verified record or current provider result exists, explain the gap rather than hallucinating.

## 9. MVP boundary

### Launch-critical
- Responsive public web and initial React Native guest experience with shared API.
- Identity/profile/roles; host onboarding; property draft, upload, moderation, publish.
- Internal destination/location catalog and geospatial foundation; maps are display-only and markers come from backend records.
- Accommodation discovery, detail, SEO, availability, transactional booking, payment integration, cancellation/refund tracking, booking management.
- Admin approval/support, configurable commission policy, financial audit/reconciliation baseline, notifications sufficient to operate bookings.
- Security/privacy review, production monitoring, backup/restore, support/dispute process, and acceptance tests.

### Later releases
- Vehicle inventory and booking after state/vehicle-specific legal, insurance, and provider gates.
- AskMe after the internal factual catalog, inventory freshness and source attribution are operational.
- Broad curated nearby categories, dynamic routing/travel times, messaging, loyalty/subscriptions, promoted inventory, advanced analytics, international expansion.

### Nearby before AskMe?

Yes. A deterministic database-backed nearby endpoint and map/list UI can ship independently, help users and validate catalog quality, and become AskMe's retrieval layer. AskMe should not be required for location discovery and must not be used to fill missing catalog facts.

## 10. Open business decisions

- Which cities/states receive verified supply first, despite a national-capable data model.
- 8% stay rate and 0% vehicle launch take rate; promotional duration, exceptions, fees, tax presentation, and notice to providers.
- Booking acceptance model, reservation expiry, cancellation windows, refunds, deposits, and guest identity requirements.
- Payment gateway product, payment capture/settlement timing, provider payouts, refunds, chargebacks, and handling gateway fees.
- Minimum host/provider verification, moderation policy, service availability, and dispute response times.
- Curated-data owner, accuracy/update service levels, licensing/attribution, acceptable sources, and how to represent stale facts.
- Map tile vendor/hosting at scale, acceptable spend, Google Maps SDK project setup/budget alerts, and fallback map experience.
- Data retention and deletion periods, support/admin access, and whether any particularly sensitive ID data is needed at all.
- Mobile MVP parity, offline behavior, release/store operations, and push-notification timing.
- Team capacity and launch constraints needed for defensible effort ranges.
