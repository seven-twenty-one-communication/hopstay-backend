# Phase 13: Production Readiness & Launch Operations

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target:** System Launch, Hardening, Compliance, Observability & SOPs  
> **Applicable Components:** Monolith Backend, Next.js Frontend, Managed PostgreSQL, Redis, Cloudflare, Razorpay Live

---

## 1. Objective

Provide the final operational verification, performance tuning, security hardening, Indian regulatory compliance audit, and launch runbook for the TravellGo **Modular Monolith**. This phase ensures that the single deployable Spring Boot application and Next.js 15 frontend can reliably handle 100+ concurrent active Indian travelers and hosts under peak booking periods, securely process real financial transactions via Razorpay Live with statutory GST and TDS accounting, protect customer PII under Indian digital data regulations, and provide full operational observability before opening public traffic.

---

## 2. Scope

### In-Scope
- **JVM & Monolith Performance Tuning**: Java 21 Virtual Threads (`spring.threads.virtual.enabled=true`), HikariCP connection pool calibration, response gzip compression, and memory constraints.
- **Database & Query Optimization**: PostgreSQL 16 `EXPLAIN ANALYZE` index auditing, PostGIS spatial index checks (`idx_prop_location_gist`), and `VACUUM ANALYZE` execution.
- **Cache Optimization**: Redis 7 cache policies, TTL alignment (property details, search caches), and connection pooling.
- **Security Hardening**: OWASP Top 10 remediation audit, rate limiting with Redis/Bucket4j, CSP headers, strict CORS lockdown, and secrets rotation procedures.
- **Indian Regulatory & Statutory Compliance**:
  - UIDAI compliance: Strict verification that full 12-digit Aadhaar numbers are never stored; only last 4 digits persisted.
  - TRAI DLT compliance: Fast2SMS registered sender IDs and pre-approved SMS templates.
  - Indian GST rules: Automated tiered taxation (12% for room tariffs $\le$ ₹7,500/night, 18% for tariffs > ₹7,500/night).
  - Income Tax Section 194-O: 1% TDS deduction and ledger logging on e-commerce host payouts.
- **Observability & Error Tracking**: Sentry error monitoring integration (backend and frontend), Spring Boot Actuator Prometheus metrics, and 5-minute automated health pings via UptimeRobot.
- **Disaster Recovery & Data Protection**: Automated daily encrypted database backups (`pg_dump`) to AWS S3 Mumbai region with documented restore validation.
- **Launch Go/No-Go Checklist & Rollback Runbook**: Step-by-step production cutover procedures and rollback contingencies.

### Out-of-Scope
- Multi-region distributed active-active database clustering.
- Microservices decoupling (modular monolith boundaries remain intact inside the single JVM).
- Payment gateway integrations outside of Razorpay India.

---

## 3. Prerequisites (Phase Dependencies)

| Phase Dependency | Required Milestone | Reason |
|:---|:---|:---|
| **Phases 0–10 (Backend Monolith)** | All 10 internal modules compiled, tested, and functional | Full backend capabilities must be integrated in the single JAR. |
| **Phase 11 (Frontend)** | Next.js 15 application tested with all route groups | Guest, Host, and Admin portals fully wired to backend APIs. |
| **Phase 12 (Docker & CI/CD)** | Container images tested, CI passing, CD staging verified | Automated deployment pipeline in place. |
| **Razorpay Production Account** | Live API Key ID & Secret, Webhook Secret, Live Bank Payout Account | Transition from Razorpay Test mode to Live money transactions. |
| **Fast2SMS DLT Account** | Enterprise DLT Principal Entity ID, registered Header, approved templates | Real SMS OTP delivery across Indian mobile networks. |

---

## 4. Business Logic & Compliance Rules

### 4.1 Indian Taxation & Financial Compliance Logic
The TravellGo platform operates under statutory mandates established by the Ministry of Finance and Central Board of Direct Taxes (CBDT):

1. **GST Tier Threshold Rule**:
   - For listing base rate $\le$ ₹7,500 per night (750,000 paise): GST is charged at **12%** (6% CGST + 6% SGST, or 12% IGST).
   - For listing base rate > ₹7,500 per night (750,000 paise): GST is charged at **18%** (9% CGST + 9% SGST, or 18% IGST).
   - GST invoices must display the HSN/SAC code `996311` (Room accommodation services).
2. **Section 194-O TDS Deduction Rule**:
   - As an e-commerce operator, TravellGo deducts **1% TDS** on the gross payout amount due to verified Indian host individuals.
   - TDS entries are credited to `TDS_PAYABLE` account in the double-entry ledger (`pay_ledger_entries`) and remitted monthly under TAN.
3. **UIDAI Aadhaar Data Vault Rule**:
   - Under the Aadhaar Act and UIDAI circulars, private travel portals must **never** store the full 12-digit Aadhaar number.
   - TravellGo stores only the masked last 4 digits (`aadhaar_last_4`) for audit reconciliation.

```mermaid
flowchart TD
    GuestPayment[Guest Pays Total in Paise] --> Escrow[Funds in Escrow Account]
    Escrow --> SplitCalc{Compute Payout Splits}
    
    SplitCalc -->|Tiered GST 12% or 18%| GSTAccount[GST Payable Govt Account]
    SplitCalc -->|Platform Fee 8-12%| PlatformRev[TravellGo Platform Revenue]
    
    SplitCalc --> HostGross[Host Gross Share]
    HostGross -->|1% Deducted u/s 194-O| TDSAccount[TDS Payable Account]
    HostGross -->|99% Net Payout| HostBank[Razorpay Payout to Host Bank / UPI]
```

### 4.2 Traffic Throttling & Rate Limiting Rules
To mitigate brute-force attacks and abuse, rate limiting is enforced via Redis token bucket filters:
- `/api/v1/auth/login`: Maximum 5 attempts per 5 minutes per IP.
- `/api/v1/auth/otp/send`: Maximum 3 OTP requests per 10 minutes per phone number.
- `/api/v1/search/**`: Maximum 120 queries per minute per IP.
- `/api/v1/bookings/create`: Maximum 5 booking attempts per 10 minutes per authenticated user.

---

## 5. Database Changes & Optimization Audit

### 5.1 Verification of Indexes (Pre-Launch Audit)
Ensure that all critical lookup and spatial query indexes are active in PostgreSQL 16:

```sql
-- Production Index Verification & Optimization Audit

-- 1. Spatial Geospatial Search (PostGIS)
CREATE INDEX IF NOT EXISTS idx_prop_location_gist 
ON prop_properties USING GIST (location_coordinates);

-- 2. Property Status & Category Filtering
CREATE INDEX IF NOT EXISTS idx_prop_status_category 
ON prop_properties (status, property_type);

-- 3. Host Listings Lookup
CREATE INDEX IF NOT EXISTS idx_prop_host_id 
ON prop_properties (host_id);

-- 4. Booking Date Range Overlap Index
CREATE INDEX IF NOT EXISTS idx_book_property_dates 
ON book_bookings (property_id, check_in_date, check_out_date) 
WHERE status IN ('CONFIRMED', 'CHECKED_IN');

-- 5. User Phone and Email Lookup
CREATE INDEX IF NOT EXISTS idx_auth_phone 
ON auth_users (phone);

-- 6. Financial Ledger Double-Entry Audit Trail
CREATE INDEX IF NOT EXISTS idx_ledger_booking_created 
ON pay_ledger_entries (booking_id, created_at DESC);

-- Analyze database statistics for query planner optimization
VACUUM ANALYZE;
```

---

## 6. Backend Tasks (Production Optimization Checklist)

- [ ] **JVM & Threading Configuration**:
  - [ ] Enable Project Loom virtual threads in `application-prod.yml`:
    ```yaml
    spring:
      threads:
        virtual:
          enabled: true
    ```
  - [ ] Configure HikariCP connection pool sizing:
    ```yaml
    spring:
      datasource:
        hikari:
          maximum-pool-size: 20
          minimum-idle: 10
          idle-timeout: 300000
          max-lifetime: 1800000
          connection-timeout: 20000
    ```
  - [ ] Configure response compression:
    ```yaml
    server:
      compression:
        enabled: true
        mime-types: text/html,text/xml,text/plain,text/css,application/javascript,application/json
        min-response-size: 1024
    ```
- [ ] **Redis Cache Fine-Tuning**:
  - [ ] Set default cache TTL to 30 minutes.
  - [ ] Set property detail cache TTL to 1 hour with explicit invalidation on updates.
  - [ ] Set location autocomplete cache TTL to 24 hours.
- [ ] **Error Monitoring & Sentry Integration**:
  - [ ] Add `sentry-spring-boot-starter-jakarta` dependency.
  - [ ] Configure Sentry DSN and environment tag (`production`).
  - [ ] Filter out 401 and 404 client errors from error reporting.
- [ ] **Data Seeding**:
  - [ ] Execute production seed script for 50 popular Indian destinations (Jaipur, Udaipur, Goa, Munnar, Manali, Shimla, Rishikesh, Varanasi, etc.).
  - [ ] Seed default platform notification templates (DLT-approved OTP and confirmation SMS).
  - [ ] Seed bootstrap superadmin user credentials using a 32-character random cryptographic password.

---

## 7. Frontend Tasks (Production Optimization & Compliance Pages)

- [ ] **Asset & Bundle Optimization**:
  - [ ] Configure Next.js Image Optimization (`next/image`) for AWS S3 bucket domains.
  - [ ] Validate WebP and AVIF modern format conversions.
  - [ ] Ensure dynamic import (`next/dynamic`) for Leaflet map components to keep initial bundle size < 120KB.
- [ ] **Sentry Error Tracking**:
  - [ ] Initialize `@sentry/nextjs` with production DSN and performance sample rate (`tracesSampleRate: 0.1`).
- [ ] **Mandatory Indian Legal & Compliance Pages**:
  - [ ] `/terms`: Terms of Service covering guest obligations, host responsibilities, and dispute resolution in Indian jurisdiction.
  - [ ] `/privacy`: Privacy Policy detailing data collection, UIDAI non-retention, and grievance officer contact details.
  - [ ] `/refund-policy`: Standardized cancellation and refund policies conforming to consumer protection guidelines.

---

## 8. API Contracts (Production Monitoring & Health Probes)

### 8.1 Health Endpoint (`GET /actuator/health`)
**Response `200 OK`**:
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "PostgreSQL",
        "validationQuery": "isValid()"
      }
    },
    "redis": {
      "status": "UP",
      "details": {
        "version": "7.2.4"
      }
    },
    "diskSpace": {
      "status": "UP",
      "details": {
        "total": 104857600000,
        "free": 64857600000,
        "threshold": 10485760
      }
    }
  }
}
```

### 8.2 Prometheus Metrics Endpoint (`GET /actuator/prometheus`)
Exposes JVM memory usage, HTTP request latencies, and HikariCP active connections for scraping.

---

## 9. Validation & Regulatory Rules

| Constraint Area | Regulatory / Technical Rule | Validation Standard | Failure Action |
|:---|:---|:---|:---|
| **Aadhaar Protection** | UIDAI Aadhaar Act | Must NEVER store 12 digits. Only 4 digits allowed. | Reject request; flag security alert. |
| **Host PAN** | Indian Income Tax Dept | Regex: `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` | KYC form validation error. |
| **Bank IFSC** | RBI Standard | Regex: `^[A-Z]{4}0[A-Z0-9]{6}$` | Payout setup validation error. |
| **Phone Number** | TRAI E.164 | Regex: `^\+91[6-9]\d{9}$` | Authentication rejection. |
| **GST Calculation** | Ministry of Finance | 12% for tariff $\le$ ₹7,500/night; 18% for tariff > ₹7,500/night | Reject incorrect booking calculation. |
| **TDS Withholding** | Section 194-O Income Tax | 1% deducted on host payout gross amount | Automatic ledger correction. |

---

## 10. Security Hardening & OWASP Checklist

- [x] **SQL Injection**: 100% parameter binding through Spring Data JPA and Hibernate criteria queries. Zero raw string concatenation in native queries.
- [x] **Cross-Site Scripting (XSS)**: React 19 automatic JSX escaping plus strict Content Security Policy headers configured in Cloudflare and Next.js.
- [x] **Cross-Site Request Forgery (CSRF)**: Stateless JWT architecture for APIs; HttpOnly SameSite=Strict cookies used for refresh tokens.
- [x] **Sensitive Data Exposure**: All external traffic routed via HTTPS (TLS 1.3). Database passwords, JWT secret, and API keys supplied strictly via environment variables.
- [x] **Rate Limiting**: Enforced on all authentication, OTP, and checkout endpoints via Redis.
- [x] **Broken Object Level Authorization (BOLA)**: Every booking, listing edit, and profile mutation checks authenticated user ID against entity ownership.

---

## 11. Testing Strategy (Load & Chaos Testing)

### 11.1 Load & Concurrency Testing (k6)
Simulate peak booking traffic to verify system stability under realistic Indian marketplace load:

- **Scenario**: 100 concurrent virtual users for 10 minutes continuously executing:
  - 60% Search and browse listings (spatial search around Jaipur, Goa, Udaipur).
  - 25% View listing detail and check date availability.
  - 10% Create booking and initiate payment order.
  - 5% Host dashboard and reservation updates.
- **Pass Thresholds**:
  - Average HTTP response time: $< 250\text{ ms}$.
  - 95th percentile response time ($p95$): $< 600\text{ ms}$.
  - Error rate (HTTP 5xx): $< 0.1\%$.
  - Zero date double-booking conflicts (verified via Redis distributed locks).

### 11.2 Disaster Recovery Backup Test
- Execute automated PostgreSQL backup:
  ```bash
  pg_dump -h localhost -U travellgo_user -d travellgo_db -Fc | aws s3 cp - s3://travellgo-backups-mumbai/db-backup-$(date +%Y%m%d%H%M).dump
  ```
- Restore test: Spin up an isolated PostgreSQL 16 container, restore the dump file using `pg_restore`, and execute data integrity verification queries. Target Recovery Time Objective (RTO): $< 30\text{ minutes}$. Target Recovery Point Objective (RPO): $< 24\text{ hours}$.

---

## 12. Launch Go/No-Go Checklist

| Category | Verification Item | Status | Sign-Off |
|:---|:---|:---:|:---:|
| **Infrastructure** | Domain DNS configured on Cloudflare with SSL/TLS Full (Strict) | [ ] | DevOps Lead |
| **Database** | PostgreSQL 16 Flyway migrations `V1`–`V12` verified; `VACUUM ANALYZE` executed | [ ] | DBA / Backend Lead |
| **Redis** | Redis 7 cache running with persistence and connection pooling verified | [ ] | Backend Lead |
| **Payments** | Razorpay Live mode activated; Live Webhook secret configured and verified | [ ] | Finance / Product Lead |
| **SMS Gateway** | Fast2SMS DLT registration approved; OTP sender ID verified | [ ] | Operations Lead |
| **Object Storage** | AWS S3 Mumbai bucket created; IAM least-privilege credentials verified | [ ] | Security Lead |
| **Compliance** | Terms of Service, Privacy Policy, and UIDAI compliance verified | [ ] | Legal Counsel |
| **Monitoring** | Sentry active; UptimeRobot 5-minute health probe active with SMS/Email alerts | [ ] | DevOps Lead |
| **Performance** | k6 load test passed 100 concurrent users with 0 double-booking anomalies | [ ] | QA Lead |

---

## 13. Completion Checklist & Rollback Runbook

### Rollback Runbook (Contingency Procedure)
If a critical failure occurs during launch (e.g., payment failure rate > 5%, database deadlock under traffic):
1. **Freeze Traffic**: Enable Cloudflare Under Attack mode or point traffic to a maintenance page (`/maintenance.html`).
2. **Revert Deployment**: Redeploy previous stable Docker image tag using `.github/workflows/deploy.yml`.
3. **Database Reversion**: If schema migrations caused corruption, restore latest pre-launch backup from `s3://travellgo-backups-mumbai/` using `pg_restore`.
4. **Notify Stakeholders**: Dispatch status update to operations and host partners.

### Phase 13 Sign-Off Tasks:
- [ ] Complete k6 load testing with results documented.
- [ ] Verify production database backup and restore drill.
- [ ] Confirm Razorpay Live test transaction of ₹10.00 successful and refunded.
- [ ] Confirm Fast2SMS live OTP delivery to Indian Airtel/Jio numbers.
- [ ] Review all 13 phases across TravellGo documentation and declare **Production Ready**.
