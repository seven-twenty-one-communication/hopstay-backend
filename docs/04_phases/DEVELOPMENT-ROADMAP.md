# HopStay — Dependency-Aware Development Roadmap

**Status:** Planning baseline; phase status in older documents is not evidence of implemented functionality.  
**Last reviewed:** 2026-11-23

## Roadmap rules

- Build a working accommodation marketplace MVP first; vehicle rentals and AskMe are later releases. Build common identity/location/payment interfaces with extension points, not speculative integrations.
- Web and React Native clients are in the initial product scope. Deliver user-critical journeys on both; define parity and release gates explicitly.
- Nearby discovery is a location/catalog capability and can launch before AskMe.
- Google Places and unapproved paid substitutes are prohibited. No phase may activate or test live Places APIs.
- Every phase includes API/security/test and acceptance work. Legal, tax, payment, map and data licensing claims require current verification and professional review where applicable.
- Phase size: **S** (bounded), **M** (several interacting modules), **L** (financial, marketplace, mobile or external-system complexity), **XL** (multiple high-risk capabilities). These are relative complexity, not calendar estimates.

## Dependency overview

```mermaid
flowchart TD
  P00["00 Discovery / decisions / design"] --> P01["01 Foundation / CI / environments"]
  P00 --> P02["02 Identity / profiles / RBAC"]
  P01 --> P02
  P00 --> P03["03 Internal catalog / maps groundwork"]
  P01 --> P03
  P02 --> P04["04 Host / property / moderation"]
  P03 --> P04
  P03 --> P05["05 Search / SEO / nearby"]
  P04 --> P05
  P04 --> P06["06 Availability / stay booking"]
  P05 --> P06
  P06 --> P07["07 Payment / ledger / reconciliation"]
  P02 --> P07
  P06 --> P08["08 Guest + host operations / notifications"]
  P07 --> P08
  P08 --> P09["09 Admin / reviews / launch readiness"]
  P07 --> P09
  P09 --> P10["10 Vehicle provider / inventory / compliance gates"]
  P03 --> P10
  P10 --> P11["11 Vehicle booking / handover / disputes"]
  P07 --> P11
  P03 --> P12["12 AskMe grounded assistant"]
  P04 --> P12
  P10 --> P12
  P09 --> P13["13 Scale / production hardening / later enhancements"]
```

Phase 10/11 legal gates may block vehicle release without blocking the stay MVP. Phase 12 is not a substitute for usable internal location and discovery APIs. Public launch is a release gate across the completed MVP phases, not an automatic consequence of finishing phase 13.

## Phase 00 — Product discovery, architecture, and design

**Objective:** Resolve launch policies, document architecture and a tested design system before feature implementation. **Size: M.**

- **Scope:** Personas, user journeys, product requirements, source-of-truth decisions, module/API architecture, database conceptual model, data sourcing, legal/integration review plan, UI design system and clickable flow prototypes.
- **Exclude:** Production integrations, code-generation commitments, application feature development.
- **Dependencies:** None.
- **Frontend/design:** Web + React Native navigation, accessibility, responsive layouts, map interaction, booking and host/provider/admin flows.
- **Backend/data/API:** Module boundaries, entity ownership, API conventions, reservation and financial state models, ER diagram, location provider boundary.
- **Security:** Data classification, threat model, role matrix, consent and retention assumptions, vehicle/legal review gates.
- **Tests/acceptance:** Product walkthroughs for guest booking and host listing; architecture/design review; no unsupported legal/tax assertions.
- **Done when:** Open business decisions are assigned/approved or clearly marked blockers; diagrams and phase-specific acceptance criteria reviewed.

## Phase 01 — Foundation, CI, and environments

**Objective:** Turn the existing Spring scaffold into reproducible, safe development and release foundations. **Size: M.**

- **Scope:** Verify current Java/Spring dependencies, Maven modules, local Postgres/PostGIS/Redis/object storage, environment config, migrations, health/metrics, OpenAPI, CI, secret handling.
- **Exclude:** Domain logic and production scaling architecture without evidence.
- **Dependencies:** Phase 00.
- **Frontend/mobile:** Next.js and React Native workspace/build decisions, API client generation, shared lint/type/test and design tokens.
- **Backend/data/API:** Standard error/correlation conventions, Flyway baseline, health endpoints, local service profile, module-package rules.
- **Security:** Remove default/dev credentials from any deployable profile, secure profile boundaries, CORS and actuator policy, dependency scanning.
- **Tests:** Clean build, migration from empty DB, context tests, container readiness, secret scan, API schema check.
- **Acceptance/done:** A new developer can reproducibly build/run/test web/mobile/backend; CI blocks invalid builds and secrets; production configs fail closed on missing secrets.

## Phase 02 — Identity, profiles, and authorization

**Objective:** Provide secure identity and multi-role authorization for guests and marketplace operators. **Size: L.**

- **Scope:** Sign-up/login and chosen recovery method, profiles, role request/assignment, session renewal/revocation, consent and verification-case scaffolding.
- **Exclude:** Unapproved national ID integrations; collection of Aadhaar by default.
- **Dependencies:** Phase 01.
- **Frontend/mobile:** Auth/profile flows, role onboarding, secure session storage and expiry/error handling.
- **Backend/data/API:** Users, role/permission assignments, sessions/tokens, profile, consent and verification state; auth/profile APIs.
- **Security:** Password/OTP controls, rate limits, token rotation, privileged MFA, resource-scoped authorization, PII masking/log policy.
- **Tests:** Unauthorized access, cross-account object access, multiple roles, revoked/expired sessions, OTP abuse, recovery and consent audit.
- **Acceptance/done:** One user can safely hold guest and operator roles; server authorization prevents horizontal/vertical access; all sensitive role and verification changes are logged.

## Phase 03 — Internal location catalog and map groundwork

**Objective:** Establish own location records, geospatial search and provider interfaces without Places calls. **Size: M.**

- **Scope:** Geography taxonomy, destinations, curated POIs, provenance, coordinates, internal search/nearby APIs, web/native display-only map adapters.
- **Exclude:** Google Places, Google geocoding/directions, mass tile prefetch, unlicensed bulk data ingestion.
- **Dependencies:** Phase 01; Phase 00 data/license decisions.
- **Frontend/mobile:** Destination selectors and map components loading only internal markers; attribution, permission and location fallback UI.
- **Backend/data/API:** PostGIS extension/schema/indexes, bounded autocomplete/nearby endpoints, `InternalLocationProvider`, seed/import process with provenance.
- **Security:** Validate coordinate/radius limits; protect private home/pickup coordinates; do not expose precise user location in logs.
- **Tests:** Spatial accuracy and boundaries, index/query plan at representative size, no Places network calls, unknown provider config fails, stale/inactive records filtered.
- **Acceptance/done:** Search and map markers work from own DB; content has source/freshness metadata; selected tile provider terms and cost are approved.

## Phase 04 — Host onboarding, properties, and moderation

**Objective:** Enable verified hosts to create approved, searchable stay inventory. **Size: L.**

- **Scope:** Host onboarding, property wizard, media, amenities/rules, location, price, availability configuration, review and publication states.
- **Exclude:** Rental vehicle listings and promoted monetization.
- **Dependencies:** Phases 01–03.
- **Frontend/mobile:** Host dashboard/property wizard, media upload and preview; admin review queue surface.
- **Backend/data/API:** Host/provider profile where needed, properties, media metadata, amenities, price rules, publication/moderation history.
- **Security:** Private upload authorization, file type/size checks, malware process, approval before public exposure, ownership authorization.
- **Tests:** Draft/resubmit/reject/approve transitions, media abuse, cross-host ownership, inactive/unverified listing exclusion.
- **Acceptance/done:** Host can submit a complete property; admin can approve/reject with reason; unapproved inventory is never public or bookable.

## Phase 05 — Stay discovery, public pages, SEO, and nearby

**Objective:** Let travellers find and evaluate approved stays and curated places. **Size: L.**

- **Scope:** Search, filters/sorting, destination/property pages, list/map views, nearby catalog lookups, SEO and pagination.
- **Exclude:** AI recommendations, external Places search, guaranteed road travel time.
- **Dependencies:** Phases 03–04.
- **Frontend/mobile:** Search filters, map/list, details/gallery, accessible states, destination guides and sharing; web metadata and sitemap.
- **Backend/data/API:** Internal autocomplete, property search/read models, location context, public content caching and listing visibility rules.
- **Security:** Prevent private host/guest data leakage, safe public address precision, cache separation, input/SQL validation.
- **Tests:** Search filter combinations/pagination, inaccessible listing exclusion, SEO/noindex behavior, map markers equal API results, graceful tile/API failure.
- **Acceptance/done:** Guests can discover approved inventory from internal data; no result implies availability until a dated check; public pages are crawlable and private pages are not.

## Phase 06 — Availability and accommodation booking

**Objective:** Make stay reservation correct under concurrency and failures. **Size: XL.**

- **Scope:** Availability, server quotes, temporary holds/expiry, booking state machine, guest manifest, cancellations and booking history.
- **Exclude:** Vehicle booking; payment settlement beyond a test adapter until Phase 07.
- **Dependencies:** Phase 04, Phase 05, Phase 02.
- **Frontend/mobile:** Date/guest selection, price summary, hold expiry and booking state UI.
- **Backend/data/API:** Stay units/inventory granularity, availability blocks, booking/quote snapshots, transition history, cancellation policy version.
- **Security:** Ownership checks, replay protection, bounded reservation endpoints, non-enumerable booking references.
- **Tests:** Two users competing for same unit/date, range overlap edges, timezones, hold expiry/payment race simulation, duplicate create requests, unauthorized access.
- **Acceptance/done:** Database transaction/constraints prevent double booking; expiry recovers inventory; user sees correct pending/confirmed/cancelled state and price snapshot.

## Phase 07 — Gateway payments, refunds, commissions, and ledger

**Objective:** Collect payment and reconcile provider liabilities safely using validated gateway capabilities. **Size: XL.**

- **Scope:** Server-side gateway order, signed webhook, idempotent event handling, payment state, refund workflow, effective-dated commission config, balanced internal ledger, reconciliation.
- **Exclude:** Raw card handling, unverified escrow, automatic marketplace payout assumptions, unapproved tax calculation.
- **Dependencies:** Phases 02 and 06; gateway/legal/accounting review.
- **Frontend/mobile:** Hosted/approved checkout experience, pending/success/failure/retry/refund state.
- **Backend/data/API:** Gateway adapter, orders/payments/webhook inbox/refunds/ledger/payout records and admin-safe reconciliation APIs.
- **Security:** Webhook signature against raw body, secret management/rotation, duplicate-event protection, amount/order validation, least-privileged finance access.
- **Tests:** Duplicate/out-of-order webhook, forged signature, payment captured with lost frontend response, failed/late payment, full/partial refund, balanced ledger and reconciliation variance.
- **Acceptance/done:** Server-side verified event is the only payment confirmation source; exactly one financial effect per event; no booking auto-confirmation on frontend callback.

## Phase 08 — Guest/host booking operations and communications

**Objective:** Complete the operational booking experience across web and mobile. **Size: M/L.**

- **Scope:** Guest and host booking dashboards, notification foundation, support handoff, cancellation/refund visibility, payout reporting derived from ledger.
- **Exclude:** Full chat/messaging and push campaigns unless launch needs are approved.
- **Dependencies:** Phases 02, 04, 06, 07.
- **Frontend/mobile:** Booking lists/details, host calendar/actions, notification preferences and support affordances.
- **Backend/data/API:** Booking query scopes, transactional outbox or reliable post-commit dispatch, delivery attempts and retry state.
- **Security:** Minimize guest data shown to hosts; notification content excludes secrets/payment details; secure deep links.
- **Tests:** Host sees only own bookings, duplicate notification suppression, provider failure/retry, cancellation state consistency.
- **Acceptance/done:** Guest and host can manage the full stay lifecycle; critical messages are observable and failures reach operations.

## Phase 09 — Admin, moderation, reviews, and stay MVP release gates

**Objective:** Operate the stay marketplace with least-privileged backoffice and production checks. **Size: L.**

- **Scope:** Admin user/listing/booking support, scoped review/moderation, configurable settings, audit, launch quality and operations.
- **Exclude:** Unvalidated tax remittance automation, unsupervised fraud adjudication.
- **Dependencies:** Phases 02, 04, 06–08.
- **Frontend/mobile:** Admin dashboard responsive but privileged; review flow after eligible stay completion.
- **Backend/data/API:** Permissioned admin commands, audit log, moderation and verified-review eligibility.
- **Security:** Separate support/operations/finance/super-admin; sensitive action audit, dual approval for material financial actions as policy requires.
- **Tests:** Permission matrix, audit completeness, review eligibility, data export access, backup restore, load/security/accessibility/SEO smoke tests.
- **Acceptance/done:** Defined launch checklist signed by product/engineering/operations/legal; no critical payment, authorization, privacy, or double-booking defects; support/runbooks staffed.

## Phase 10 — Vehicle provider eligibility and inventory

**Objective:** Add commercial rental inventory only after legal and insurance approval for launch jurisdictions. **Size: XL.**

- **Scope:** Provider onboarding, document/private media workflow, vehicle/hub catalog, status/availability/rate rules, admin verification.
- **Exclude:** Open private peer-to-peer listings or blanket national eligibility without review.
- **Dependencies:** Phases 01–03, 07/09 reusable controls, jurisdiction-specific legal gate.
- **Frontend/mobile:** Provider fleet management; guest vehicle discovery surfaces behind release flag.
- **Backend/data/API:** Separate vehicle/provider schemas and state machine; document expiry and verification status; internal location marker/search.
- **Security:** Restrict registration/license/document data, access audit and expiry handling; no sensitive data in search response.
- **Tests:** Invalid/expired/unreviewed document blocks publication; provider ownership isolation; category-specific approvals and inactive vehicle exclusion.
- **Acceptance/done:** Written counsel/insurer/operations acceptance for target state/category; only approved providers and vehicles appear; all unverified legal assumptions flagged.

## Phase 11 — Vehicle booking, handover, return, and disputes

**Objective:** Deliver vehicle lifecycle using separate booking, evidence, and settlement rules. **Size: XL.**

- **Scope:** Vehicle quote/booking/overlap control, renter checks approved by policy, pickup/return inspection, deposits/refunds per gateway, disputes.
- **Exclude:** Automatic damage adjudication or claim of guaranteed deposit return unless actual gateway and policy support it.
- **Dependencies:** Phase 10, Phase 07 payment foundation, Phase 02 identity.
- **Frontend/mobile:** Vehicle booking, provider handover/return capture, evidence and dispute state.
- **Backend/data/API:** Vehicle time-window booking, inspections, OTP/evidence status, refund/dispute state transitions.
- **Security:** Protect documents, images, OTP lifecycle, location and customer license information; access restricted by booking roles.
- **Tests:** Concurrent vehicle reservation, invalid renter eligibility, duplicate handover/return events, missing photos, disputed return, delayed/failed refund.
- **Acceptance/done:** Vehicle cannot be handed over before required checks; evidence is immutable/audited; deposit and refund status reflects gateway truth.

## Phase 12 — Nearby discovery and AskMe

**Objective:** Add rich internal-data discovery and a safe conversational layer. **Size: L/XL.**

- **Scope:** Nearby attractions/restaurants/activities/rentals, source references, context-aware AskMe, usage limits and provider adapter.
- **Exclude:** Google Places, ungrounded route estimates, AI booking or refund execution.
- **Dependencies:** Phase 03 curated catalog; Phase 05 listing search; Phase 10 if rental recommendations included.
- **Frontend/mobile:** Nearby map/list cards, AskMe context and source links, uncertainty/failure states.
- **Backend/data/API:** Internal retrieval filters; conversation/source snapshots and retention; LLM port; quota/cost telemetry.
- **Security:** Prompt injection/data exfiltration protections, no cross-user memory leakage, location consent and retention, vendor processing review.
- **Tests:** Unavailable-listing hallucination, stale rates/availability, spoofed destination, external provider timeout, cache isolation, zero Places requests.
- **Acceptance/done:** Every factual recommendation maps to permitted internal evidence; missing data is disclosed; all costs and usage controls have alerts and limits.

## Phase 13 — Production hardening, scale, and expansion

**Objective:** Improve measured bottlenecks and prepare controlled expansion. **Size: M to XL based on scale evidence.**

- **Scope:** Load/chaos tests, query tuning, security assessment, incident drills, disaster recovery, cost review, accessibility/localization, expansion.
- **Exclude:** Premature microservice split or paid service adoption without approval and measurable case.
- **Dependencies:** Launch-critical phases and operational metrics.
- **Frontend/mobile:** App-store release/update process, crash reporting/privacy settings, accessibility and performance verification.
- **Backend/data/API:** Capacity plans, connection pools, measured indexes/cache, retention cleanup, migration/rollback strategy.
- **Security:** Independent assessment, vulnerability remediation, key rotation, restore/access tests, incident and breach simulation.
- **Tests:** Load/concurrency, failover/restore, external API outage, mobile network retry, payment reconciliation drill.
- **Acceptance/done:** SLOs, error budgets, recovery objectives, cost budgets and alerts approved; all critical runbooks exercised; scale decisions evidence-based.

## Complexity and effort-estimation method

No team composition, staffing capacity, scope cutline, or release constraints have been provided, so calendar duration and person-week ranges would be invented. The phase sizes above are relative. After team/ownership and MVP feature decisions are approved, estimate with:

1. Work breakdown by client/backend/data/QA/security/design/operations; include discovery and review.
2. Historical throughput or a short implementation spike for unknowns (mobile release, gateway marketplace settlement, provider legal workflows).
3. Separate estimate ranges for build, integration approvals, data/content operations, and launch readiness.
4. Explicit confidence, dependencies, and contingency for third-party review; update estimates after each vertical slice.

## Cross-phase acceptance checklist

- [ ] User stories, role permissions, API contract and state transitions approved.
- [ ] Data classification, retention and threat model considered; logs contain no secrets or unnecessary PII.
- [ ] Migration tested from empty DB and current supported version; rollback/recovery path documented.
- [ ] Unit, integration, API, authorization, contract, accessibility and relevant concurrency tests pass.
- [ ] External integrations mocked in ordinary tests and tested safely in sandbox; no Places APIs or hidden location search calls.
- [ ] Loading, empty, retry, timeout, validation and partial-failure UX exists on web and mobile.
- [ ] Metrics, alerts, support ownership, feature flags, deployment/rollback and runbook are ready.
- [ ] Acceptance evidence and unresolved risks are recorded; no item is marked complete solely because its design document says so.

## Risk register

| ID | Risk | Probability / impact | Mitigation / owner gate |
|---|---|---|---|
| R1 | Old docs overstate implemented capabilities or claim phases complete | High / High | This roadmap is canonical planning status; reconcile status after code inventory; engineering owner signs off. |
| R2 | State-specific vehicle model or insurance is not legally eligible | Medium / Critical | Do not launch vehicles until qualified legal/insurance review by state and category; operations records evidence. |
| R3 | Incorrect GST/TDS/commission/payout design creates liability | Medium / Critical | CA and counsel validate taxability, withholding, invoice roles and contracts before collection/payout. |
| R4 | Gateway does not support assumed marketplace settlement/hold/refund mechanics | Medium / High | Validate product/account capabilities and terms; internal ledger is not escrow; design manual/supported fallback. |
| R5 | Public OSM tile servers block or cannot support production traffic | High / Medium | Attribution and policy compliance; evaluate tiles provider/self-hosting, budget and fallback before launch. |
| R6 | Google Maps SDK or API configuration causes unexpected bill or Places call | Low/Medium / High | Separate restricted keys/projects, disable Places services, quotas/alerts, release network audit and billing verification. |
| R7 | Internal POI catalog is sparse, inaccurate, stale, or unlicensed | High / High | Assign content ownership, provenance, moderation/update cadence and licensed sourcing; AskMe refuses unsupported facts. |
| R8 | Double-booking or payment race creates financial/customer harm | Medium / Critical | DB-level availability invariant, idempotent state machines, late-webhook reconciliation, concurrency tests and incident runbook. |
| R9 | Sensitive identity/document data exposure | Medium / Critical | Minimize collection, private buckets, scoped access, encryption/key controls, retention and audit review. |
| R10 | AI reveals stale/personal data or invents current facts | Medium / High | Retrieval-first grounded response, freshness/source metadata, cache isolation, no booking authority, red-team and regression tests. |
| R11 | National scope before supply/support maturity weakens experience | High / High | National-capable schema, phased catalog/supply activation by product readiness; geography release decision remains open. |
| R12 | Mobile, web and backend contracts drift | Medium / High | OpenAPI contract, generated clients, compatibility tests and shared release governance. |
| R13 | Unapproved vendor costs grow with usage | Medium / High | Per-vendor budget/quota alerts, cost owner, usage telemetry, approval gate, graceful disable/fallback. |
| R14 | Estimates are unreliable without team and launch assumptions | High / Medium | Use relative sizing now; produce range-based capacity estimate after owners and scope are known. |

## Open decisions and approval owners

| Decision | Recommended default | Approval needed from |
|---|---|---|
| Initial cities/states and staged availability | National-capable model; launch supply only where operations/content are ready | Product and operations |
| Location data sourcing | Curate/verify internally; external data only with rights/provenance | Product/content and legal |
| Stay commission | 8% proposed, configurable and disclosed; not final until approved | Business/finance |
| Vehicle commission/listing | 0% launch proposal; no listing charge; later changes contractually governed | Business/finance |
| Booking, cancellation, guest fees and refund rules | No assumptions; approve separate stay/vehicle policies | Product/finance/legal |
| Map tiles at scale | Web Leaflet with tile adapter; compare lawful provider/self-host options | Product/engineering/finance |
| Payment gateway and provider settlement | Select after capability, contract, fees and legal review; no escrow claim | Finance/legal/engineering |
| Sensitive ID/KYC collection | Collect minimum required for a documented purpose | Legal/privacy/operations |
| Mobile parity and releases | React Native client in initial scope; specify feature-by-feature parity | Product/mobile lead |
| Data retention, AskMe history, support SLA | Define per-data class and operational capacity before launch | Privacy/legal/operations |

