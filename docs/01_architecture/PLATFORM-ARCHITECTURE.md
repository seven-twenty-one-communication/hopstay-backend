# HopStay — Recommended Platform Architecture

**Status:** Planning baseline; not an implementation specification or legal opinion.  
**Last reviewed:** 2026-11-23

## 1. Recommendation

Retain the existing Java 21 / Spring Boot 3.4 modular-monolith direction, PostgreSQL with PostGIS and Flyway, Redis where justified, and S3-compatible private media storage. Build a Next.js web app and a React Native Android/iOS app against versioned REST APIs. Keep accommodation and vehicle booking as separate domain workflows, while sharing identity, payment primitives, accounting, notifications, and location interfaces.

Do not begin with microservices, a second backend language, event broker, search cluster, or always-on geocoding/Places vendor. Add infrastructure only after measured requirements justify its cost. Existing backend classes are foundation/configuration, not implemented product modules; all business boundaries below are recommendations.

## 2. Context and container diagram

```mermaid
flowchart LR
  GuestWeb["Next.js public / guest web"] --> API["Spring Boot modular monolith"]
  HostWeb["Next.js host/provider/admin web"] --> API
  Mobile["React Native Android / iOS"] --> API
  WebMap["Leaflet renderer + approved tile source"] -. "map tiles only" .-> Tiles["OSM-compatible tile service"]
  NativeMap["Native Google Maps SDK"] -. "map display only" .-> GoogleMaps["Google Maps rendering"]
  API --> PG[("PostgreSQL + PostGIS")]
  API --> Redis[("Redis: cache, rate limit, short-lived coordination")]
  API --> Media["Private S3-compatible object storage"]
  API --> Pay["Selected payment gateway"]
  API --> Msg["Approved SMS / email providers"]
  API --> LLM["Replaceable LLM provider (later AskMe release)"]
  API --> InternalLoc["InternalLocationProvider"]
  InternalLoc --> PG
  API -. "MVP prohibition: no requests" .-> NoPlaces["Google Places APIs"]
```

Google Maps SDK/tiles are only a renderer. They do not provide the marketplace's locations, destinations, POIs, prices, inventory, availability, or distances. Neither frontend may directly query a Places endpoint. The MVP backend must not contain a selectable Google Places adapter that can return fabricated success-shaped results; a future adapter requires an explicit separately approved decision and controls.

## 3. Frontend and application boundaries

### Web
- One Next.js App Router application with route groups/layouts for public/guest, host, vehicle provider, and admin.
- Server rendering for public destinations and approved property pages; noindex and strong authorization for dashboards and personal/booking data.
- Client components for interactive calendars, maps, forms, upload progress, and payment UI only.
- Shared accessible design system, localized content, consistent validation, loading/empty/error states.

### Native
- React Native applications for iOS and Android using native Google Maps SDK bindings, with keys restricted by app identity/signing configuration and separate environments.
- Maps consume server-provided coordinates/markers; the SDK is never used for Places, geocoding, directions, or photos.
- Share API schemas and design tokens, not web UI components. Define feature parity and store/release operations explicitly.

### Contract
- OpenAPI is the contract source; generated/validated clients are preferred over duplicated handwritten DTO assumptions.
- Backend authorization and validation remain authoritative. Client-side Zod/form validation improves usability but is not a security boundary.
- Version APIs intentionally; use stable IDs and explicit monetary units (`amountPaise` or a documented decimal currency format).

## 4. Backend module map and dependency rules

| Module | Owns | Allowed relationship |
|---|---|---|
| Identity/access | Credentials, sessions, role assignments, authentication | Exposes actor/permission interfaces |
| User/profile/verification | Profiles, consents, verification cases and status | Identity association; documents remain private |
| Location/catalog | Countries, states, cities, destinations, curated POIs, provenance | Exposes search/proximity read interfaces |
| Accommodation | Property drafts, approved listings, images/amenities/rules | References location IDs; owns property state |
| Vehicle inventory | Providers, vehicles, hubs, documents, verification and availability | References location IDs; owns vehicle state |
| Search/discovery | Read/query composition and ranking | Calls published listing/location read interfaces; no ownership of listing rules |
| Stay booking | Stay quote, reservation, availability, cancellation | Calls property/availability and payment ports |
| Vehicle booking | Vehicle quote, reservation, pickup/return state | Separate policy and overlap rules |
| Payment | Gateway orders, payment/refund/webhook state | Does not decide listing eligibility |
| Ledger/commission | Versioned fee rules, balanced immutable journals, reconciliation | Receives verified domain/payment events |
| Reviews | Verified target review, moderation and response | Requires eligible completed booking |
| Notifications | Templates, delivery attempts, user preferences | Asynchronous after commit; retries observable |
| AskMe (later) | Session, retrieval, model adapter, policy, usage | Retrieval interfaces only; cannot create bookings or assert unsupported facts |
| Admin/audit | Scoped backoffice commands, audit events, reporting | Calls module command interfaces; no broad table bypass |

Modules own their entities, repositories, migrations, and commands. Cross-module reads use explicit interfaces; committed events use a transactional outbox if reliable delivery is required. Avoid direct cross-module repository access and circular dependencies. Initially, the same database may be used with clear schema/table ownership; do not introduce a broker until an operational need exists.

## 5. Location and maps: zero Places call architecture

### Internal location source

Model country, state/UT, city, destination/locality, attraction, restaurant, activity, and rental pickup location as curated records with stable IDs, category, active/publication status, text, coordinates, image references, provenance/license/attribution, verified/freshness dates, and optional source link. Hotels/properties and vehicles remain marketplace records, not copied POIs.

`LocationProvider` is a backend domain port for internal text lookup, destination detail, nearby curated POIs, and approximate coordinate distance. `InternalLocationProvider` is the only MVP implementation. Provider configuration must default to `internal`, reject unknown values at startup, and cannot activate external network behavior. Search and map markers read internal APIs only.

PostGIS `geography(Point,4326)` is recommended for meter-based radius queries with a GIST index; use `ST_DWithin` for indexed filtering and calculate distance separately. Document `(longitude, latitude)` geometry construction. Use trigram/full-text indexes for typo-tolerant discovery. Add query limits, category filters, active/publication filters, pagination, and freshness/provenance handling. The straight-line coordinate distance must be labelled approximate and is not driving distance or travel time.

Sensitive precise user coordinates should be collected only with permission, minimized, not logged in raw form, and not retained beyond the stated purpose. Destination/property coordinates are platform data subject to listing privacy policy; host addresses may require approximate public display.

### Map rendering and cost boundary

- Web: Leaflet with OSM-compatible tiles chosen/configured behind an adapter. Show required attribution and comply with the selected tile provider's rate, cache, referer/user-agent, and redistribution terms.
- Native: Google Maps SDK as display-only map rendering. Restrict keys by application, signing certificate, environment and enabled services; use quotas/budgets/alerts where offered.
- Maps render only supplied coordinates and markers. Exclude Places Nearby/Text Search/Details/Autocomplete/Photos, geocoding, and any unapproved route API. Inspect dependencies/network traces so hidden SDK calls cannot bypass policy.
- OSM data licensing and OSM Foundation public tile service are distinct: data may be usable under its license, but public tile servers are capacity-limited, best-effort, and not a production SLA. Do not bulk download/prefetch public tiles. Evaluate a suitable tile provider or self-hosting before public launch; no paid option without approval.

### No-Places verification

1. No Places SDK/library or API key is configured in MVP.
2. CI/dependency review and source scan reject Places endpoints/SDK features in shipped client/server code.
3. Integration tests assert marker and POI data are returned by internal APIs; test maps with mocked/controlled tile requests.
4. Release tests inspect device/browser network traffic and provider billing dashboards for zero Places usage.
5. Configuration tests prove only the internal provider starts; errors fail explicitly rather than returning empty/zero/null success values.

## 6. Data model and ER overview

This is a conceptual model; exact tables, foreign keys, resource granularity, and migrations are decided in the database design phase.

```mermaid
erDiagram
  USER ||--|| PROFILE : has
  USER ||--o{ USER_ROLE : receives
  ROLE ||--o{ USER_ROLE : assigned
  USER ||--o{ VERIFICATION_CASE : submits
  STATE ||--o{ CITY : contains
  CITY ||--o{ DESTINATION : contains
  DESTINATION ||--o{ CURATED_PLACE : includes
  CITY ||--o{ PROPERTY : locates
  USER ||--o{ PROPERTY : hosts
  PROPERTY ||--o{ PROPERTY_MEDIA : displays
  PROPERTY ||--o{ PROPERTY_UNIT : offers
  PROPERTY_UNIT ||--o{ AVAILABILITY_BLOCK : blocks
  USER ||--o{ VEHICLE_PROVIDER : operates
  VEHICLE_PROVIDER ||--o{ VEHICLE : lists
  VEHICLE ||--o{ VEHICLE_BOOKING : reserves
  USER ||--o{ BOOKING : makes
  PROPERTY_UNIT ||--o{ STAY_BOOKING : reserves
  BOOKING ||--o{ PAYMENT_ATTEMPT : paid_by
  PAYMENT_ATTEMPT ||--o{ REFUND : refunds
  PAYMENT_ATTEMPT ||--o{ LEDGER_JOURNAL : posts
  LEDGER_JOURNAL ||--|{ LEDGER_ENTRY : contains
  BOOKING ||--o{ REVIEW : qualifies
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ AUDIT_EVENT : acts
```

### Key entity decisions and safeguards

- **Identity:** users, profiles, roles, permissions, sessions/refresh token hashes, consents, verification cases, document metadata. Store only necessary ID data; no plaintext secrets or documents in public buckets.
- **Locations:** country/state/city/destination/curated-place, category taxonomy, media reference, provenance/license/attribution, coordinates and active/verified timestamps. Enforce unique slugs within appropriate scope.
- **Properties:** host, property, optional independently bookable units, media, amenities, address/privacy fields, rules, price rules, availability blocks, listing moderation history. Clarify whole-property versus room-level inventory before schema finalization.
- **Vehicles:** provider, vehicle, private document objects, pickup hub, verification/expiry records, rate/deposit/conditions, maintenance/availability blocks, inspection evidence. Avoid sensitive registration numbers in public search responses.
- **Bookings:** common booking reference/root may share payment linkage, but stay and rental detail entities and state machines remain distinct. Persist immutable quote snapshots and explicit booking/payment state history.
- **Availability:** database-enforced overlap prevention at the true inventory unit; define check-in/out timezone and interval semantics. A Redis hold is temporary coordination only.
- **Payments/accounting:** gateway order/payment/webhook/refund/payout state, idempotency keys, versioned commission policy, journal and balanced entries, reconciliation batches. Append-only ledger; corrections are compensating entries.
- **Engagement/operations:** verified booking review, moderation/response, conversations/messages if approved, notification/outbox/delivery, AskMe sessions/messages/source snapshots with retention limits, disputes, audit logs.

Use UUIDs for public domain IDs, foreign keys and restrictive delete rules for financial/history records, explicit unique/check constraints, indexes based on measured query patterns, and Flyway migrations only. Use database constraints/locking for booking correctness. No claim that an ER diagram alone establishes tax or accounting compliance.

## 7. Booking, payment, and ledger architecture

### Independent state machines

- Stay reservation: `DRAFT/QUOTED -> HELD -> PAYMENT_PENDING -> CONFIRMED -> COMPLETED`, with defined expiry, cancellation, rejection, and refund transitions.
- Vehicle rental (later): separate `REQUESTED/ACCEPTED -> PAYMENT_PENDING -> CONFIRMED -> HANDOVER -> ACTIVE -> RETURNED/COMPLETED`, plus cancellation/dispute transitions.
- Payment: `CREATED -> AUTHORIZED/CAPTURED/FAILED/EXPIRED -> PARTIALLY_REFUNDED/REFUNDED` as supported by gateway semantics. Keep provider payment state mapping explicit.

### Correctness controls

- Recompute quote and eligibility on the server; persist itemized total in minor currency units, currency, policy version, and expiry.
- Reserve inventory atomically in PostgreSQL. For date-based bookable units, consider an exclusion constraint on a range keyed by unit/resource; if product policy requires confirmed inventory only, use a hold table/state and transactionally acquire it. Handle release/expiry and payment races.
- Create each gateway order server-side with amount/currency from the stored quote. Use hosted/standard checkout so card data does not traverse Travelgo systems.
- Verify webhook signatures against the exact raw payload, validate expected amount/order/account/event, deduplicate provider event IDs, and commit payment+ledger+booking effects atomically or via an outbox/idempotent workflow.
- Client callback is only a UX signal. Reconcile eventual gateway status if webhook is delayed or lost; expose pending state without false confirmation.
- Refund and payout transitions are explicit, idempotent, auditable and reconcilable. Do not call the gateway or its settlement process “escrow” unless its product terms and legal treatment have been verified.

### Commission and financial rules

Store effective-dated platform policy by vertical, partner/contract where needed, currency, and booking time. Default proposal: 8% stays and 0% vehicle launch rate; both configurable. Record snapshots so future admin changes do not mutate a past booking. Taxes, marketplace withholding, fee pass-through, invoice roles, and payout deductions require a qualified Indian tax/accounting review before calculation rules are approved.

## 8. API architecture

REST/JSON under `/api/v1`, documented with OpenAPI. Standardize correlation IDs, pagination, validation errors, idempotency, date/time semantics (ISO-8601 with explicit timezone), paise/currency, authorization scopes, and API error shape. Use public cache headers only for safe approved content. Never cache personalized or sensitive API responses in shared CDN caches.

| Surface | Example operations (illustrative) |
|---|---|
| Identity/profile | `POST /auth/...`, `GET/PATCH /me`, role request/activation, verification status |
| Location | `GET /locations/search`, `/locations/destinations/{slug}`, `/locations/nearby` |
| Stays | `GET /properties`, `/properties/{slug}`, host draft/submit, availability/quote |
| Stay booking | `POST /stay-bookings/holds`, confirm payment, list/view/cancel own booking |
| Payments | create order for owned hold, gateway webhook, refund request/status, reconciliation admin |
| Vehicles (later) | provider inventory, approved vehicle search, quote/request, handover/return evidence |
| AskMe (later) | conversation turn with destination/context consent and grounded source references |
| Reviews/admin | eligible review submission, moderation queue, scoped audited admin commands |

Object access is always checked against the authenticated user and target record. A UUID or opaque booking reference is not authorization.

### Core contract examples

- `GET /api/v1/locations/search?q=...&limit=...` returns internal, active location records with entity type, stable ID, display label, coordinates, and provenance where applicable; it never proxies an autocomplete vendor.
- `GET /api/v1/locations/nearby?lat=...&lng=...&radiusMeters=...&category=...` validates coordinate/radius limits and returns approximate straight-line distance plus source record IDs.
- `GET /api/v1/properties/{slug}` returns only approved public fields. `POST /api/v1/stay-quotes` accepts property/unit, dates, guests and currency; the response includes itemized price, policy version, and expiry.
- `POST /api/v1/stay-bookings/holds` consumes a quote/availability check idempotently and returns a pending hold, not a confirmed booking. A server-side payment order is created for that hold; confirmation is asynchronous from verified gateway status.
- `POST /api/v1/payments/webhooks/{provider}` accepts the provider's raw signed payload; it has no browser session dependency. Duplicate delivery returns an accepted/idempotently processed result without duplicate ledger entries.
- `GET /api/v1/me/bookings` returns only the caller's bookings. Provider/host booking queries are scoped to owned inventory and reveal only fields needed to perform the reservation.

All responses use one documented envelope/error convention (or explicitly documented streaming/webhook exception), correlation ID, bounded page size, validation constraints, and no secret-bearing rejected values. `Idempotency-Key` is required on retryable create/refund commands. Exact schemas and status codes are finalized from OpenAPI contracts before client development.

## 9. AskMe architecture (later release)

`AskMeService` orchestrates: intent/location resolution through internal interfaces, structured retrieval with authorization/publication/date/availability filters, evidence/source snapshot, a replaceable `LanguageModelProvider`, output checks, and cost/rate controls. Keep the LLM out of booking/payment state transitions.

- Use retrieval to decide whether facts are available before generation; do not rely on prompt instructions alone.
- Return structured source IDs, listing links, freshness, approximate distance, and whether each claim is internal curated content or live marketplace data.
- Never infer availability from cached general content; use a date-specific backend availability result.
- Exclude precise location unless user consents and it is needed; support conversation deletion/retention policy.
- Cache only safe general answers or cache keys scoped by all relevant destination/date/inventory/permission inputs and freshness; never reuse personalized data across users.
- Apply quotas, per-user/IP abuse limits, token/time caps, provider timeout/circuit breaking, redacted logs, and cost alerting. If provider/data unavailable, return an explicit service/data limitation.

## 10. Vehicle marketplace and legal gates

Vehicle rental is a separate inventory and booking module, not an attribute of accommodation booking. Model provider, vehicle, pickup location, availability/time intervals, booking terms, deposit, renter eligibility, document verification status/expiry, pickup/return inspection, photos, disputes, and refunds.

Before any state launches, obtain qualified Indian transport/insurance counsel review of operator/vehicle category, permits, registration, insurance use, safety/fitness, driver license/ID handling, deposits, handover evidence, state variation, and provider contract/consumer disclosures. The existing docs assert blanket legal conclusions about plate colors and peer-to-peer rentals; do not carry those forward as settled law without authoritative, current, category- and state-specific verification. Distinguish self-drive from chauffeur-driven service. Begin with vetted business operators only if the legal/operations policy is approved.

## 11. Security, privacy, and compliance architecture

- Authentication: proven Spring Security patterns, secure password hashing if passwords are used, OTP/session rotation/revocation, abuse controls, MFA for privileged admins, and secure mobile token storage.
- Authorization: server-side RBAC plus resource/tenant ownership checks; administrative permissions separated across operations, support, finance, and super-admin; high-risk actions audited and potentially dual-controlled.
- API/web: request validation, output encoding, restrictive CORS, CSRF based on cookie/token deployment, rate limiting, secure headers, dependency/image scanning, and threat modeling.
- Webhooks/payments: signature and idempotency validation, secret rotation, raw payload protection, reconciliation and alerting.
- Uploads: private buckets by default, short-lived scoped upload/download URLs, MIME/content/size checks, malware scanning where feasible, metadata stripping, and retention/deletion lifecycle.
- Data: classify PII, minimize collection, encrypt transport/storage and selected fields, separate keys, never log secrets/OTP/raw IDs/payment credentials, and use masked views.
- Privacy/legal: qualified counsel confirms currently applicable DPDP framework/rules, consumer/e-commerce duties, GST/invoicing, payment/RBI requirements, and retention. Provide notices, consent records, user rights workflows, incident/breach response, and vendor processing agreements as required.
- Operations: secret manager, least-privilege infrastructure, backups with restore tests, audit logging, monitoring, vulnerability response, incident runbooks and environment separation.

Never treat a regex, Aadhaar checksum, upload, plate color, or unverified provider assertion as a legal KYC result. Collect sensitive IDs only when a reviewed legal/business purpose requires them and the verification mechanism is authorized.

### Indian legal and regulatory review matrix

This identifies regimes that may apply; it does not determine applicability, tax treatment, licensing, or compliance. Counsel and qualified tax/payment professionals must review current consolidated law, amendments, commencement/transition dates, state rules, platform role, contracts, and the actual gateway model before launch.

| Area to assess | Sources/regimes to review | Product/architecture implications for counsel |
|---|---|---|
| Personal data and location | Digital Personal Data Protection Act, 2023 and rules/notifications in force at launch; related IT/security requirements as applicable | Define data-fiduciary/processor roles, purpose/notice/consent, user rights, security safeguards, breach process, children's data handling if relevant, vendor processing, cross-border transfers, retention/deletion, and precise geolocation controls. Do not collect Aadhaar by default. |
| Marketplace and consumer protection | Consumer Protection Act, 2019; Consumer Protection (E-Commerce) Rules, 2020, amendments and applicable marketplace obligations | Verify seller/host disclosures, total-price and cancellation/refund transparency, grievance officer/process, complaint handling, ranking/advertising disclosure, unfair practice and platform records requirements. |
| Accommodation taxation and invoicing | CGST/IGST statutes, current notifications/rules and state-specific GST advice; income-tax provisions that may apply to marketplace facilitation | Determine whether and when the operator is liable to collect/remit tax, registration/invoice obligations, rate/base/place-of-supply rules, host registration conditions, withholding/reporting responsibilities, and treatment of platform fees/refunds. Do not encode the legacy documents' fixed 9(5), 194-O or rate assumptions until signed off. |
| Payments and settlement | Payment and Settlement Systems Act, 2007; RBI's current Payment Aggregator/Payment Gateway directions, amendments and applicable gateway/acquirer terms | Determine whether Travelgo's exact funds flow makes it a merchant, marketplace, agent, or payment intermediary; confirm gateway authorization, settlement accounts, escrow/split/hold/refund features, KYC, reconciliation, grievance and data/security obligations. Do not hold pooled customer funds or market an escrow product based only on an internal ledger. |
| Vehicle supply and safety | Motor Vehicles Act, 1988; applicable central schemes/rules (including Rent a Cab Scheme, 1989 and Rent a Motorcycle Scheme, 1997 where applicable), state transport/permit/registration/insurance rules and policy wording | Determine category-by-category eligibility for self-drive versus chauffeur-driven services, ownership/operator/permit/registration/insurance conditions, driver licensing, fitness/safety, deposit/liability, handover/return evidence, accident and claims process, geographic restrictions, and platform duties. No universal plate-color or peer-to-peer legality conclusion is made here. |
| Identity documents and verification | Applicable UIDAI/Aadhaar regulations and authorized verification pathways, PAN/DL rules, contractual KYC obligations | Determine whether each document is necessary, whether the proposed verification vendor/method is authorized, permissible storage/access/masking, retention and deletion; never infer legal identity verification from format/checksum validation. |
| Communications and content | Applicable telecom commercial communications/DLT requirements, intermediary/platform/content rules if applicable, IP/copyright/data licenses | Verify sender/entity/template registration for transactional SMS, consent/opt-out where required, grievance/moderation duties, and the rights/attribution for photos, maps, POI text and imported datasets. |

Research status at this planning pass is deliberately bounded: the official RBI PA/PG 2020 guidelines page was reviewed, including its distinction between payment aggregators that handle and transfer funds and gateways that route processing without handling funds. Its current amendments and applicability to Travelgo's precise flow still require review. The MoRTH source retrieval and official India Code/MeitY pages were not fully accessible in this pass; therefore no specific current vehicle, privacy-rule, tax, or effective-date conclusion is asserted.

## 12. SEO and design system

SEO applies to public destinations, editorial guides, and approved properties only. Use server-rendered stable canonical routes, unique metadata/Open Graph, robots/sitemap controls, structured data only for facts actually displayed, internal links, responsive optimized images, and accessible pages. Private/account/checkout/admin content must not be indexed or leak through metadata, error pages, or shared caches.

Create tokens for color/type/spacing/elevation, component states, accessible form patterns, image treatment, map/list interactions, and web/native adaptation before broad screen implementation. Use original HopStay identity; do not copy reference travel sites. Test screen reader, keyboard, touch targets, responsive layouts, and loading/empty/failure states.

## 13. Infrastructure and deployment architecture

```mermaid
flowchart TB
  Dev["GitHub Actions: checks, scans, build, signed image"] --> Registry["Container registry"]
  Registry --> Deploy["Staged deployment / approval / rollback"]
  User["Web + React Native clients"] --> Edge["TLS, CDN/WAF, web hosting"]
  Edge --> App["Containerized Spring Boot API + background worker"]
  App --> DB[("Managed PostgreSQL/PostGIS<br/>private network + backups")]
  App --> Cache[("Redis, private network<br/>optional, non-authoritative")]
  App --> Object["Private object storage + CDN for approved public media"]
  App --> Vendor["Payment / messaging / LLM adapters"]
  App --> Telemetry["Central logs, metrics, traces, error monitoring"]
  Secrets["Managed secrets / key service"] --> App
```

- **Local development:** keep Docker Compose for Postgres/PostGIS, Redis and S3-compatible local storage; use synthetic/test credentials and non-production data.
- **Production proposal:** deploy containers in an AWS region selected for Indian user latency and approved data-processing needs; use managed PostgreSQL with PostGIS support, private networking, automated backups/PITR, private S3 buckets, managed secrets/keys, and centralized monitoring. Run the monolith as a container with a small separately scheduled worker only when background delivery requires it. Do not start with Kubernetes.
- **Web delivery:** host the Next.js application and public image CDN behind TLS/CDN/WAF; choose static/SSR hosting based on Next.js needs and cost. Keep authenticated dashboard responses private and uncacheable at shared edges.
- **CI/CD:** GitHub Actions performs formatting/lint/type/build/unit/integration/contract/security checks, migration validation and image build; deployment is staged with explicit approval, health/smoke checks and rollback. Never expose production secrets to untrusted pull requests.
- **Resilience:** define database recovery point/time objectives, backups and restore drills; rate-limit public APIs; use timeouts and circuit breakers for vendors; store notification/webhook work durably where loss would harm booking or finance operations.
- **Cost decision:** compare managed AWS services with a simpler VM/container deployment against actual traffic, support burden, security and recovery requirements. Avoid quoting the existing docs' monthly budget as verified. Enable spend budgets/alerts and require approval for any paid service.

## 14. Integration and cost decision register

Prices and terms change; verify against current vendor documents and the actual account/contract before approval. A free allowance is not a guarantee of zero cost or a service-level commitment.

| Integration | MVP role | Cost/limit/security notes | Recommendation and alternative |
|---|---|---|---|
| Google Maps Platform | Native map display only; no Places APIs | Google India pricing page fetched 2026-11-23 lists Maps SDK India as “Unlimited” in its map-load table; this is not a promise that every related SKU, service, account term, or future price is free. Restrict mobile keys; verify contract, attribution, enabled APIs and billing monitoring. | Accept only native display SDK under the explicit Places ban. Alternative native OSM renderer can be evaluated if approved. |
| OSM-compatible tiles | Web map base layer | OSM data and OSM Foundation tile servers differ. The public tile service is best-effort/no SLA; requires attribution, valid identification/referer and caching; bulk prefetch is prohibited. | Use configurable tile adapter; choose provider or self-host only after traffic, licensing, ops and cost review. Do not assume public tiles for high-volume production. |
| Google Places / Geocoding / Directions | None | Explicitly excluded from MVP; no credentials, client libraries, or hidden calls. | Future only through separate product/security/cost approval; not part of MVP provider selection. |
| Razorpay or alternative gateway | Server-side orders, checkout, signed webhooks; candidate, not final commitment | Official Standard Checkout docs specify creating an order server-side and passing its order ID; payment/order states differ. Fees, account eligibility, refunds, marketplace settlements/splits and any escrow-like facility must be confirmed in a commercial/account review. Never trust frontend callback alone. | Compare gateway capabilities, MDR/fees, settlement model, refund support, webhook SLA/retries and marketplace product terms. |
| Email/SMS/OTP | Booking and identity notifications | SMS in India requires provider onboarding/template/route checks; pricing, delivery and DLT requirements vary. SMS is paid per usage; do not hardcode a vendor or assume delivery. | Start with email and in-app where feasible; select an SMS provider only after pricing and regulatory workflow review. |
| LLM | AskMe post-MVP | Input/output token or request pricing, quotas, retention, data location, safety and model availability vary. Existing Gemini 1.5 references are not a validated current provider decision. | `LanguageModelProvider` abstraction; compare current providers and test grounded answer quality/cost before selection. |
| Object storage/CDN | Property and verification media | Storage, operations, egress, regional availability, encryption, retention and signed URL terms differ across AWS S3, Cloudflare R2 and alternatives. Sensitive KYC media must be private. | Keep an S3-compatible interface; choose with volume, residency, access control, lifecycle and restore/cost model. |
| PostgreSQL/PostGIS/Redis | Core data, geospatial queries, cache/rate limits | Software cost is not zero infrastructure/backup/operations cost. Managed versus self-hosted pricing, extensions, connection limits and recovery need comparison. | PostgreSQL remains source of truth; Redis is optional/replaceable and never sole booking correctness control. |

**Sources checked 2026-11-23:** [Google Maps Platform India pricing](https://developers.google.com/maps/billing-and-pricing/pricing-india); [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/); [Razorpay Standard Checkout integration steps](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/); [RBI Guidelines on Regulation of Payment Aggregators and Payment Gateways](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11822&Mode=0) (issued 2020, page states updated 2020). Pricing is indicative of the source as fetched on that date, not a quotation or approval. Legal source retrieval/current amendments were not fully verified, as detailed in the legal review matrix.

## 15. Architecture decisions proposed for approval

| ID | Proposal | Rationale / caveat |
|---|---|---|
| ADR-01 | Modular monolith; Java 21/Spring Boot and current Maven modules | Fits current repository and avoids distributed transactions/operations early. Verify current Spring support/security lifecycle before production. |
| ADR-02 | Separate Next.js web and React Native clients, one API | Web SEO and native requirements differ; share contracts/domain behavior rather than a single UI runtime. |
| ADR-03 | Internal-only `LocationProvider` for MVP | Enforces cost boundary and own-data requirement. No runnable Google Places adapter. |
| ADR-04 | Leaflet + approved OSM-compatible web tiles; native Google Maps SDK display-only | Respects user selection while requiring explicit tile licensing/cost review. |
| ADR-05 | PostgreSQL/PostGIS is availability and proximity source of truth | Spatial indexing and transactional booking controls in one database. |
| ADR-06 | Stay and vehicle booking states are independent; payment is its own state | Prevents false coupling and supports different cancellation/handover rules. |
| ADR-07 | No escrow promises; use validated gateway settlement and internal ledger | Gateway/provider capability and legal treatment are unverified. |
| ADR-08 | 8% stay and 0% launch vehicle rates are configurable proposals | Business owner approval, effective dating, and contracts required. |
| ADR-09 | Nearby deterministic discovery precedes AskMe | Provides useful feature and validates internal data; AI cannot replace missing facts. |
