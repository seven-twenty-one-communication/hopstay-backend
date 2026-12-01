# Indian Travelgo (TravelGo) — Non-Functional Requirements (NFRs)

**Document Status:** Approved Engineering & Quality Baseline *(Load/SLO Targets Provisional Pending Launch Benchmarking)*  
**Last Updated:** December 1, 2026  
**Cross-References:** [Functional Requirements](./functional-requirements.md) · [Security & Compliance](../01_architecture/SECURITY-AND-COMPLIANCE.md) · [Platform Architecture](../01_architecture/PLATFORM-ARCHITECTURE.md)

---

## 1. Security & Data Protection

| ID | Requirement | Verification Standard |
|---|---|---|
| **NFR-SEC-01** | All client-server and webhook traffic MUST use **TLS 1.2+** (TLS 1.3 preferred). | Automated infra check & SSL labs audit pre-launch. |
| **NFR-SEC-02** | Authentication uses short-lived JWT access tokens + rotating refresh tokens; OTPs are hashed (never stored plaintext) with per-identifier and per-IP rate limiting. | Integration tests on `auth_` OTP & JWT services. |
| **NFR-SEC-03** | **Strict Least-Privilege RBAC:** Every protected endpoint validates actor identity, role grant, resource ownership (`hostId`, `vendorId`, `guestId`), and state transition server-side. | Negative authorization tests (`403 Forbidden`) for every protected controller. |
| **NFR-SEC-04** | **Traveller KYC Minimization:** Ordinary traveller accounts MUST NOT collect, transmit, or store Aadhaar, PAN, passport scans, or selfies. | Schema & UI form audit. |
| **NFR-SEC-05** | Payment webhooks MUST verify cryptographic HMAC signatures and reject stale/replayed requests. | Unit + integration tests with invalid/duplicate signatures. |
| **NFR-SEC-06** | Media uploads use private, short-lived (e.g., 15-minute) presigned S3/R2 PUT URLs with strict MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size caps. Partner/vendor verification documents are stored in private non-CDN buckets accessed only via time-limited signed admin URLs. | Bucket policy & upload endpoint tests. |
| **NFR-SEC-07** | Zero secrets committed in source code or client bundles (`apps/web`, `apps/mobile`). Native Google Maps SDK keys MUST be restricted by Android package/SHA-1 and iOS bundle ID, with billing quotas and budget alerts enabled. | CI secret scan + cloud console key restriction audit. |

---

## 2. Privacy & Regulatory Compliance (India DPDP & IT Rules)

| ID | Requirement | Notes |
|---|---|---|
| **NFR-PRV-01** | **Purpose Limitation & Consent:** Explicit user consent captured for notifications, marketing, and device GPS permission ("Use current location" is strictly opt-in). | Logged with timestamp and consent version. |
| **NFR-PRV-02** | **PII Redaction in Logs:** Application logs, traces, and error reports MUST redact OTPs, JWTs, phone numbers, email addresses, bank account numbers, and tax IDs. | Log scrubbing filter + automated test check. |
| **NFR-PRV-03** | **Data Access & Deletion:** Users can request profile data export or account deletion/anonymization (retaining only legally mandated financial/tax invoice records per retention policy). | Pending final legal counsel review of retention windows. |
| **NFR-PRV-04** | **No Misleading Legal Claims:** Platform UI and T&Cs MUST NOT claim "escrow protection" unless backed by a legally verified escrow/nodal arrangement. | Copy audit across checkout & host onboarding. |

---

## 3. Correctness, Concurrency & Financial Integrity

| ID | Requirement | Target / Rule |
|---|---|---|
| **NFR-COR-01** | **Zero Double Bookings:** Concurrent booking attempts for overlapping dates on the same stay inventory MUST resolve deterministically inside PostgreSQL transactions/constraints (`SERIALIZABLE` / row locks / exclusion constraints). Redis distributed locks reduce contention only and are NOT the sole correctness boundary. | Concurrency stress test (e.g., 20 parallel requests for 1 unit → exactly 1 succeeds, 19 receive deterministic conflict `409`). |
| **NFR-COR-02** | **Paise Precision:** All monetary amounts (tariffs, fees, GST, commission, refunds, payouts) MUST be computed and stored in **paise (`BIGINT`)** — zero `float` / `double` math. | Static check + DTO/DB schema verification. |
| **NFR-COR-03** | **Webhook Idempotency:** Processing the same payment/refund webhook `N` times MUST yield exactly `1` booking transition and `1` ledger journal entry. | Idempotency replay tests. |
| **NFR-COR-04** | **Balanced Double-Entry Ledger:** Every ledger transaction (`journal_id`) MUST satisfy `SUM(debits) == SUM(credits)` before commit. | DB/application invariant check. |
| **NFR-COR-05** | **Backend-Confirmed Booking Truth:** Frontend MUST NOT display confirmed booking state until backend confirms both payment capture/verification and inventory reservation. | E2E checkout & webhook delay tests. |

---

## 4. Performance & Scalability (Provisional Targets)

*(Baseline targets below are provisional and will be calibrated against load-test benchmarks prior to public launch.)*

| Metric | Target | Scope / Conditions |
|---|---|---|
| **Location Autocomplete API (`pg_trgm`)** | `p95 < 100 ms` | Internal DB query, excluding client network RTT. |
| **Stay Search & Listing Detail API** | `p95 < 500 ms` | At agreed Stage A launch concurrency; excludes third-party map tiles. |
| **Web Core Web Vitals (Explore & PDP)** | `LCP < 2.5 s`, `CLS < 0.1`, `INP < 200 ms` | 4G Indian mobile network throttling profile. |
| **Mobile Screen Transitions & Skeletons** | `60 fps` smooth scroll; immediate skeleton placeholders within `< 100 ms` | Mid-tier Android devices (e.g., 4 GB RAM). |
| **Ask Me AI Response (Stage B)** | `p95 < 3.5 s` (uncached), `< 300 ms` (cached) | Includes internal PostGIS retrieval + LLM adapter; streams or shows progressive loading state. |

---

## 5. Availability, Resilience & Graceful Degradation

| ID | Requirement | Strategy |
|---|---|---|
| **NFR-AVL-01** | **Graceful Vendor Degradation:** If map tiles, LLM provider (Ask Me), or an SMS/Email OTP fallback degrades, core stay browsing and existing trip retrieval MUST remain operational; Ask Me falls back to deterministic curated search suggestions. | Circuit breakers, timeouts, and adapter fallback tests. |
| **NFR-AVL-02** | **Database Backups & Recovery:** Automated daily PostgreSQL + PostGIS backups with tested point-in-time restore drill documented in runbooks before production launch. | Scheduled restore verification (`RPO <= 24h`, target `RTO <= 2h` provisional). |
| **NFR-AVL-03** | **Zero-Cost Location Resilience:** Because location search runs on TravelGo's internal PostGIS DB rather than Google Places, external Places outages or billing limits have zero impact on discovery availability. | Verified by absence of Places SDK/HTTP dependencies. |

---

## 6. Accessibility, Localization & SEO

| Area | Requirement |
|---|---|
| **Accessibility (A11y)** | Target **WCAG 2.2 Level AA** on Web and accessible native labels/roles on React Native. Contrast ratios using `#172B3A` on `#FFFFFF` / `#F7F4EF` exceed 10:1; interactive `#F36B45` buttons must pair with high-contrast text (`#172B3A` or `#FFFFFF` verified ≥ 4.5:1 for large/bold CTAs or darkened hover/text pairing where needed). Full keyboard navigation, visible focus rings, screen-reader labels, and `prefers-reduced-motion` support. |
| **Indian Formatting** | Currency formatted via Indian numbering system (`₹12,500`, `₹1,25,000`), IST (`Asia/Kolkata`) display clarity for check-in/out times, `+91` phone formatting. |
| **SEO (Web)** | Public destination pages (`/destinations/{slug}`) and approved public stay pages (`/stays/{slug}`) render SSR/ISR semantic HTML, canonical URLs, OpenGraph tags, XML sitemap, and `LodgingBusiness` JSON-LD where valid. Auth, Checkout, Trips, Host, Vendor, and Admin routes carry `noindex, nofollow`. |

---

## 7. Observability & Maintainability

- **Structured JSON Logging** with `correlationId`, `userId` (masked/internal UUID), `bookingId`, and `latencyMs`.
- **Health & Readiness Endpoints** (`/actuator/health/liveness`, `/actuator/health/readiness`) checking PostgreSQL, PostGIS, and Redis.
- **Database Schema Discipline:** All schema changes versioned strictly via Flyway migrations; zero `hibernate.ddl-auto=update` in staging/production.
- **External Provider Isolation:** OTP (`OtpSender`), Maps (`FreeMapAdapter`), Location (`LocationProvider`), Payments, and Ask Me LLM sit behind explicit interfaces/adapters for portability and vendor swap safety.
