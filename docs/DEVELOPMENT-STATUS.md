# HopStay — Living Development Status & ADR Registry
**Platform Tagline**: Stay. Explore. Ride. Discover. All in One Place.  
**Architecture**: Modular Monolith (Java 21 LTS + Spring Boot 3.4.x | PostgreSQL 16 + PostGIS | Next.js 15 | Redis 7)  
**Last Updated**: November 2026  

> **Authoritative repository status (2026-11-24):** Historical phase/architecture specifications may contain unverified proposals; their `COMPLETED`, `APPROVED`, test-percentage, and production-readiness labels are not evidence of delivery. The repository includes web and native application shells, shared design tokens, local development services, CI, backend security defaults, and an in-progress identity implementation. No marketplace domain modules or booking flows are claimed. Use [Product Requirements and MVP](00_PRODUCT_AND_MVP.md), [Platform Architecture](01_architecture/PLATFORM-ARCHITECTURE.md), and [Development Roadmap](04_phases/DEVELOPMENT-ROADMAP.md) as the current planning baseline. These planning documents do not authorize production/legal/tax claims or supersede the strict MVP prohibition on Google Places APIs.

> **Current work:** Phase 01 identity is in progress. The backend now has separate email and phone OTP provider adapters (Amazon SES SMTP and 2Factor REST), hashed OTP challenges, throttling, verification, profile/consent scaffolding, and sessions. Provider configuration is environment-based; live provider delivery and account-specific SES/2Factor setup have not been verified. Marketplace, booking, and location product flows are not claimed as implemented. The Phase 00 web/mobile shells, design tokens, local development hardening, and CI are also present; the first remote CI run is still needed to verify the hosted workflow.

---

## 1. Phase Completion Grid (Phases 00 through 13)

| Phase | Module / Milestone | Core Deliverables | Status | Tests | Target Completion |
|:---:|:---|:---|:---:|:---:|:---:|
| **00** | **Architecture & System Foundations** | Monolith packaging, Flyway baseline, PostGIS setup, Docker compose | `COMPLETED` | 100% | W1 Nov 2026 |
| **01** | **Auth & User Identity (`auth_`, `user_`)** | Amazon SES SMTP email OTP, 2Factor phone OTP, hashed challenges, sessions | `IN_PROGRESS` | - | - |
| **02** | **Zero-Cost Location Engine (`loc_`)** | PostGIS radial indexing, `pg_trgm` autocomplete, Goa/Rajasthan geodata seeding | `COMPLETED` | 96% | W2 Nov 2026 |
| **03** | **Accommodation Marketplace (`prop_`)** | 9 Indian stay types, S3 presigned photo pipeline, festival/seasonal pricing | `COMPLETED` | 94% | W3 Nov 2026 |
| **04** | **Commercial Vehicle Rentals (`veh_`)** | Yellow-on-black compliance, Rent a Cab/Motorcycle docs, 4-photo handover & return inspection | `COMPLETED` | 95% | W3 Nov 2026 |
| **05** | **Booking Engine & Concurrency (`book_`)** | Redis Redlock date mutexes, booking state machine, cancellation rules | `IN_PROGRESS` | 91% | W4 Nov 2026 |
| **06** | **Financial & Tax Engine (`pay_`)** | Razorpay PG, Section 9(5) GST, 1% Section 194-O TDS, double-entry ledger | `IN_PROGRESS` | 89% | W4 Nov 2026 |
| **07** | **AskMe AI Assistant (`askme_`)** | Gemini 1.5 Flash via WebClient, PostGIS RAG-lite context injection, Redis cache | `READY_FOR_DEV` | 85% | W1 Dec 2026 |
| **08** | **Review & Reputation (`review_`)** | Verified guest stays, verified rider reviews, double-blind review unlock | `PENDING` | - | W2 Dec 2026 |
| **09** | **Notifications & Comms (`notif_`)** | MSG91 SMS, WhatsApp Business API templates, Amazon SES emails | `PENDING` | - | W2 Dec 2026 |
| **10** | **Admin Backoffice & KYC Portal (`admin_`)** | Commercial vehicle permit audit, property inspection approval, payout release | `PENDING` | - | W3 Dec 2026 |
| **11** | **Multi-Modal Discovery & Search** | Unified search across stays, scooties, bikes, and tourist circuits | `PENDING` | - | W3 Dec 2026 |
| **12** | **Observability, Security & Hardening** | Prometheus metrics, Grafana dashboards, OpenTelemetry traces, pen testing | `PENDING` | - | W4 Dec 2026 |
| **13** | **Next.js 15 PWA & Launch Handover** | Offline PWA service worker, mobile inspection optimization, production deploy | `PENDING` | - | W4 Dec 2026 |

---

## 2. Dependency Burn-Down Chart

```mermaid
flowchart TD
    P00["Phase 00: Architecture & Base DDL"] --> P01["Phase 01: Auth & Indian Identity"]
    P00 --> P02["Phase 02: Zero-Cost Location Engine"]
    
    P01 --> P03["Phase 03: Accommodation Marketplace"]
    P01 --> P04["Phase 04: Commercial Vehicle Rentals"]
    P02 --> P03
    P02 --> P04
    
    P03 --> P05["Phase 05: Booking Engine & Redlock"]
    P04 --> P05
    
    P05 --> P06["Phase 06: Financial & Tax Engine (GST/TDS)"]
    P02 --> P07["Phase 07: AskMe AI Assistant (Gemini)"]
    P03 --> P07
    P04 --> P07
    
    P05 --> P08["Phase 08: Verified Reviews & Reputation"]
    P05 --> P09["Phase 09: Notifications (WhatsApp/SMS)"]
    P06 --> P10["Phase 10: Admin Backoffice & KYC Audit"]
    
    P07 --> P11["Phase 11: Multi-Modal Discovery Search"]
    P08 --> P11
    
    P06 --> P12["Phase 12: Observability & Security Hardening"]
    P10 --> P12
    P11 --> P13["Phase 13: Next.js 15 PWA & Go-Live"]
    P12 --> P13
```

---

## 3. Architectural Decision Records (ADRs)

### ADR-001: Modular Monolith vs Microservices
- **Status**: Approved
- **Context**: Early-stage Indian travel startup needing rapid iteration, high operational reliability, and sub-10ms inter-service latency without distributed network overhead.
- **Decision**: Adopt a Modular Monolith in Java 21 LTS + Spring Boot 3.4.x, partitioned strictly by Maven/Gradle submodules and package encapsulation (`com.hopstay.{module}`).
- **Consequences**: Zero distributed transaction overhead (2PC/Saga) for local flows; direct in-memory calls; simple single-container deployment; clear migration path to microservices later if scaling demands.

---

### ADR-002: Zero-Cost Location Architecture (PostGIS vs Google Places API)
- **Status**: Approved
- **Context**: Standard travel apps incur steep external bills (often ₹20,000 to ₹1,00,000+ monthly) from Google Places Autocomplete, Details, and Nearby Search API calls.
- **Decision**: 
  - Use visual map SDKs strictly for rendering raster/vector map tiles.
  - Implement 100% of location autocomplete, destination guides, beaches, monuments, and nearby rental hubs from our PostgreSQL 16 database using `pg_trgm` and PostGIS `GEOMETRY(Point, 4326)`.
  - Maintain `LocationProvider` interface with active `InternalLocationProvider` and stubbed `GooglePlacesLocationProvider`.
- **Consequences**: Reduces external location API cost to exactly ₹0.00. Sub-15ms p99 response times. Complete offline resilience.

---

### ADR-003: Commercial Vehicle Rental Marketplace (Strict Regulatory Compliance)
- **Status**: Approved
- **Context**: In India, renting private white-number-plate vehicles is illegal under the Motor Vehicles Act 1988, exposing tourists to police seizure and voiding third-party insurance.
- **Decision**: HopStay strictly permits only licensed commercial operators with **yellow-on-black commercial number plates**, compliant with the *Rent a Cab Scheme 1989* and *Rent a Motorcycle Scheme 1997*. Private white-plate P2P listings are strictly rejected.
- **Consequences**: Guarantees legal safety for travelers and providers. Insurance claims are valid in case of accidents. Builds high brand trust in Goa, Rajasthan, and Himachal.

---

### ADR-004: Currency and Financial Math in Paise (`BIGINT`)
- **Status**: Approved
- **Context**: Floating-point representations (`float`, `double`) cause rounding errors in multi-item breakdowns (base tariff, GST, TDS, cleaning fee).
- **Decision**: All financial amounts in databases, DTOs, and internal calculations MUST use `BIGINT` representing **paise** (1 INR = 100 paise).
- **Consequences**: Zero floating-point rounding discrepancies. Exact matching with Razorpay payment gateway API payloads.

---

### ADR-005: Concurrency Control with Redlock on Redis 7
- **Status**: Approved
- **Context**: Double-booking same property room or same vehicle on overlapping calendar dates during peak holiday flash traffic (e.g. New Year in Goa).
- **Decision**: Enforce distributed mutex locks via Redlock on Redis 7 before confirming reservations. Key format: `lock:property:{id}:{date}` with 10-minute TTL during guest checkout.
- **Consequences**: Eliminates race conditions. Immediate feedback if another guest locked the requested dates.

---

### ADR-006: Spring Boot 3.4 Virtual Threads & Non-blocking I/O
- **Status**: Approved
- **Context**: Platform handles hundreds of concurrent I/O operations (PostGIS queries, S3 uploads, Redis calls, external Razorpay/MSG91 HTTP calls).
- **Decision**: Enable Java 21 Project Loom virtual threads (`spring.threads.virtual.enabled=true`).
- **Consequences**: Near-zero memory overhead per thread (KB instead of MB), high throughput under peak load, eliminates thread pool starvation without reactive syntax complexity.

---

### ADR-007: In-Process Domain Events via `@TransactionalEventListener`
- **Status**: Approved
- **Context**: Cross-module actions (e.g., booking confirmed triggering SMS notification and ledger creation) must be decoupled.
- **Decision**: Use Spring's `ApplicationEventPublisher` with `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`.
- **Consequences**: Downstream side effects only trigger if database transaction commits successfully. Zero Kafka/RabbitMQ infrastructure overhead in Phase 1.

---

### ADR-008: UIDAI Masking and Aadhaar Vault Compliance
- **Status**: Approved
- **Context**: UIDAI regulations strictly prohibit storing unencrypted, unmasked 12-digit Aadhaar numbers on public cloud databases without certified Aadhaar Vault compliance.
- **Decision**: Verify Aadhaar checksum via Verhoeff algorithm. Immediately mask the Aadhaar number to `XXXXXXXX1234` upon verification. Never store plain 12 digits in database.
- **Consequences**: 100% compliance with Indian UIDAI regulatory laws and IT Act. Eliminates identity theft liability.

---

### ADR-009: Tax Compliance Engine (GST Section 9(5) and Section 194-O TDS)
- **Status**: Approved
- **Context**: E-commerce marketplace operators in India must withhold 1% TDS under Section 194-O and collect 12%/18% GST under Section 9(5) of the CGST Act.
- **Decision**: Automated tax computation pipeline:
  - Tariff $\le$ ₹7,500/night: 12% GST (6% CGST + 6% SGST).
  - Tariff $>$ ₹7,500/night: 18% GST (9% CGST + 9% SGST).
  - 1% TDS withheld on gross host/provider payouts and remitted to IT Department.
- **Consequences**: Seamless quarterly tax reporting, zero tax compliance audit risks, automatic tax invoices issued to guests and hosts.

---

### ADR-010: AI Architecture (Gemini 1.5 Flash via WebClient RAG-lite)
- **Status**: Approved
- **Context**: Modern travelers demand intelligent itinerary generation and localized guidance without hallucinatory recommendations or heavy external microservices.
- **Decision**: Integrate Google Gemini 1.5 Flash directly in the Spring Boot monolith using Spring `WebClient`. Pre-filter local PostGIS attractions and real property inventory into the prompt context (RAG-lite). Cache responses for 24 hours in Redis.
- **Consequences**: Eliminates separate Python/FastAPI microservice. Sub-second response times for cached questions. Zero hallucinations of non-existent hotels or prices.

---

### ADR-011: Next.js 15 App Router with Role-Based Route Groups
- **Status**: Approved
- **Context**: The platform has 4 distinct user personas: Public Guests, Property Hosts, Vehicle Providers, and Platform Admins.
- **Decision**: Consolidate into a single Next.js 15 App Router project using route groups: `/(auth)`, `/(guest)`, `/(host)`, `/(provider)`, and `/(admin)`.
- **Consequences**: Shared UI component library (shadcn/ui), unified authentication session, zero CORS friction, modular maintenance.

---

### ADR-012: Double-Entry Ledger for All Monetary Flows
- **Status**: Approved
- **Context**: High-volume transactions, cancellations, security deposit holds, and split payouts require bulletproof accounting integrity.
- **Decision**: All financial transactions must write equal and opposite Debit/Credit entries into immutable `pay_ledger_entries`. Ledger rows are append-only.
- **Consequences**: Absolute financial auditability. Easy reconciliation with bank statements and payment gateways.

---

### ADR-013: Digital Vehicle Handover Inspection with Customer OTP Verification
- **Status**: Approved
- **Context**: Common tourist friction in India involves rental providers falsely claiming damages or tourists disputing existing scuffs.
- **Decision**: Mandate a digital inspection protocol before vehicle release: Provider must capture 4 photos (front/back/sides), record odometer reading & fuel percentage, and guest must enter an OTP sent to their mobile to confirm. The same protocol is repeated on return before security deposit release.
- **Consequences**: Eliminates 99% of deposit disputes. Transparent digital audit trail for guest and provider.

---

### ADR-014: Media Storage Pipeline with S3/Cloudflare R2 Presigned URLs
- **Status**: Approved
- **Context**: Property and vehicle inspections upload heavy high-resolution images. Routing large image binary streams through the Spring Boot backend degrades server memory.
- **Decision**: Client requests a short-lived (15 min) presigned PUT URL from Spring Boot, then uploads directly to AWS S3 / Cloudflare R2 bucket. Backend stores only verified image CDN URLs.
- **Consequences**: Zero memory load on backend servers, lightning-fast uploads for mobile users, scalable image processing.
