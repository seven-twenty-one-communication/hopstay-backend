# TravellGo — Development Status

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status Legend:** ☐ Not Started · 🔄 In Progress · ✅ Complete · ⏸️ Blocked
> **Current Baseline:** Backend Phase 0 scaffold is implemented but infrastructure verification is pending; frontend and deployment containers are not yet present.

---

## Phase Completion Tracker

### Phase 0: Project Setup & Infrastructure

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| Maven multi-module setup (parent + common + app) | ✅ | — | — | — | — | ✅ Complete |
| Spring Boot 3.4.x application bootstrap | ✅ | — | — | — | — | ✅ Complete |
| PostgreSQL 16 + PostGIS Docker setup | — | 🔄 | — | — | — | 🔄 Docker registry verification pending |
| Redis 7 Docker setup | 🔄 | — | — | — | — | 🔄 Docker registry verification pending |
| Flyway migration configuration | — | ✅ | — | — | — | ✅ Complete |
| Global config (CORS, Security, S3, Redis, Swagger) | ✅ | — | — | — | — | ✅ Complete |
| Docker Compose (PostgreSQL + Redis + MinIO) | 🔄 | 🔄 | — | — | — | ⏸️ Blocked by MinIO image registry access |
| Common module (BaseAuditEntity, ApiResponse, exceptions) | ✅ | — | — | — | ✅ | 🔄 In Progress |
| Next.js 15 project init (App Router, Tailwind, shadcn/ui) | — | — | — | ☐ | — | ☐ Deferred to Phase 11 |
| Environment configuration (.env files) | ✅ | — | — | ☐ | — | 🔄 In Progress |

---

### Phase 1: Auth Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `auth_users` table + Flyway migration | — | ☐ | — | — | — | ☐ Not Started |
| `auth_refresh_tokens` table | — | ☐ | — | — | — | ☐ Not Started |
| User entity + repository | ☐ | — | — | — | — | ☐ Not Started |
| Registration (email + phone) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Mobile OTP send (Fast2SMS / DLT) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Mobile OTP verify | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| JWT generation (access 15min + refresh 7day) | ☐ | — | — | — | ☐ | ☐ Not Started |
| Token refresh endpoint | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Spring Security 6 filter chain | ☐ | — | — | — | ☐ | ☐ Not Started |
| Role-based authorization (GUEST, HOST, ADMIN) | ☐ | — | — | — | ☐ | ☐ Not Started |
| Logout (invalidate refresh token) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 2: User Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `user_profiles` table | — | ☐ | — | — | — | ☐ Not Started |
| `user_kyc_documents` table | — | ☐ | — | — | — | ☐ Not Started |
| `user_payout_accounts` table | — | ☐ | — | — | — | ☐ Not Started |
| Guest profile CRUD | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Host profile + bio | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| KYC submission (Aadhaar last 4 + PAN + GSTIN) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| KYC document upload to S3 | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Bank account setup (IFSC validation) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| UPI VPA setup | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Profile photo upload | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 3: Property Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `prop_properties` table (with PostGIS `GEOMETRY` column) | — | ☐ | — | — | — | ☐ Not Started |
| `prop_photos` table | — | ☐ | — | — | — | ☐ Not Started |
| `prop_amenities` table | — | ☐ | — | — | — | ☐ Not Started |
| `prop_house_rules` table | — | ☐ | — | — | — | ☐ Not Started |
| `prop_seasonal_prices` table | — | ☐ | — | — | — | ☐ Not Started |
| Property types enum (HOMESTAY, HAVELI, HOUSEBOAT, etc.) | — | ☐ | — | — | — | ☐ Not Started |
| Listing CRUD | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Multi-step listing wizard (frontend) | — | — | — | ☐ | — | ☐ Not Started |
| Photo upload to S3 (max 20 photos) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Amenities management | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| House rules management | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Base pricing + seasonal pricing | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| AI description generator (Gemini API) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 4: Search Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| PostGIS spatial index on properties | — | ☐ | — | — | — | ☐ Not Started |
| `search_locations` reference table | — | ☐ | — | — | — | ☐ Not Started |
| Geo-spatial search (bounding box + radius) | ☐ | — | ☐ | — | ☐ | ☐ Not Started |
| Filter by price, type, amenities, guests, dates | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Autocomplete (city, area, landmark) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Availability calendar check | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Leaflet.js map integration | — | — | — | ☐ | — | ☐ Not Started |
| Redis caching for search results | ☐ | — | — | — | ☐ | ☐ Not Started |
| Sort by price, rating, distance | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 5: Booking Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `book_bookings` table | — | ☐ | — | — | — | ☐ Not Started |
| `book_cancellation_policies` table | — | ☐ | — | — | — | ☐ Not Started |
| Booking state machine (PENDING → CONFIRMED → CHECKED_IN → CHECKED_OUT) | ☐ | — | — | — | ☐ | ☐ Not Started |
| Create booking | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Redis date locks (prevent double booking) | ☐ | — | — | — | ☐ | ☐ Not Started |
| Guest booking management (list, view, cancel) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Host reservation management (accept/decline) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Cancellation workflow (FLEXIBLE, MODERATE, STRICT) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Booking events (Spring ApplicationEventPublisher) | ☐ | — | — | — | ☐ | ☐ Not Started |

---

### Phase 6: Payment Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `pay_payment_orders` table | — | ☐ | — | — | — | ☐ Not Started |
| `pay_payouts` table | — | ☐ | — | — | — | ☐ Not Started |
| `pay_ledger_entries` table | — | ☐ | — | — | — | ☐ Not Started |
| `pay_invoices` table | — | ☐ | — | — | — | ☐ Not Started |
| Razorpay order creation | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Razorpay payment verification (webhook) | ☐ | — | ☐ | — | ☐ | ☐ Not Started |
| Escrow hold logic | ☐ | — | — | — | ☐ | ☐ Not Started |
| Host payout (bank/UPI) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| GST calculation (12% ≤ ₹7,500/night, 18% > ₹7,500/night) | ☐ | — | — | — | ☐ | ☐ Not Started |
| TDS deduction (1% u/s 194-O) | ☐ | — | — | — | ☐ | ☐ Not Started |
| GST invoice generation | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Refund processing | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Ledger entries (double-entry bookkeeping) | ☐ | — | — | — | ☐ | ☐ Not Started |

---

### Phase 7: Review Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `review_reviews` table | — | ☐ | — | — | — | ☐ Not Started |
| `review_rating_aggregates` table | — | ☐ | — | — | — | ☐ Not Started |
| Double-blind review system | ☐ | — | — | — | ☐ | ☐ Not Started |
| 6-category ratings (cleanliness, accuracy, check-in, communication, location, value) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Submit guest review | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Submit host response | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Rating aggregation (auto-update property averages) | ☐ | — | — | — | ☐ | ☐ Not Started |
| Review listing for property | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 8: Notification Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `notif_notifications` table | — | ☐ | — | — | — | ☐ Not Started |
| `notif_sms_logs` table | — | ☐ | — | — | — | ☐ Not Started |
| `notif_email_logs` table | — | ☐ | — | — | — | ☐ Not Started |
| Email notifications (Spring Mail) | ☐ | — | — | — | ☐ | ☐ Not Started |
| SMS notifications (Fast2SMS / DLT compliant) | ☐ | — | — | — | ☐ | ☐ Not Started |
| In-app notifications | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Event listeners (booking, payment, review events) | ☐ | — | — | — | ☐ | ☐ Not Started |
| DLT template registration (TRAI compliance) | ☐ | — | — | — | — | ☐ Not Started |
| Notification preferences | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 9: Explore Module (Vehicle Rentals + AI Guide)

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `explore_attractions` table | — | ☐ | — | — | — | ☐ Not Started |
| `explore_vehicle_rentals` table | — | ☐ | — | — | — | ☐ Not Started |
| `explore_ai_queries` table | — | ☐ | — | — | — | ☐ Not Started |
| Nearby attractions listing (PostGIS) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Car rental search | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Scooter rental search | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| AI place guide (Google Gemini API) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Route guidance | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Leaflet.js attraction map | — | — | — | ☐ | — | ☐ Not Started |

---

### Phase 10: Admin Module

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `admin_moderation_logs` table | — | ☐ | — | — | — | ☐ Not Started |
| `admin_audit_trails` table | — | ☐ | — | — | — | ☐ Not Started |
| Host KYC approval queue | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Listing moderation (approve/reject) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Dispute resolution dashboard | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Financial audit dashboard | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| User management (view, suspend, activate) | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |
| Revenue reports + analytics | ☐ | — | ☐ | ☐ | ☐ | ☐ Not Started |

---

### Phase 11: Frontend (Next.js 15)

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| Project setup (App Router, Tailwind, shadcn/ui) | — | — | — | ☐ | — | ☐ Not Started |
| Auth pages (login, register, OTP) | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: Home / Search page with map | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: Property detail page | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: Booking flow + payment | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: My bookings / trip management | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: Explore nearby (attractions + rentals) | — | — | — | ☐ | ☐ | ☐ Not Started |
| Guest: Reviews | — | — | — | ☐ | ☐ | ☐ Not Started |
| Host: Dashboard | — | — | — | ☐ | ☐ | ☐ Not Started |
| Host: Listing wizard (multi-step) | — | — | — | ☐ | ☐ | ☐ Not Started |
| Host: Reservations management | — | — | — | ☐ | ☐ | ☐ Not Started |
| Host: Earnings + payouts | — | — | — | ☐ | ☐ | ☐ Not Started |
| Admin: Dashboard | — | — | — | ☐ | ☐ | ☐ Not Started |
| Admin: KYC approvals | — | — | — | ☐ | ☐ | ☐ Not Started |
| Admin: Listing moderation | — | — | — | ☐ | ☐ | ☐ Not Started |
| Admin: Financial reports | — | — | — | ☐ | ☐ | ☐ Not Started |
| Responsive design (mobile-first) | — | — | — | ☐ | — | ☐ Not Started |
| API client + JWT interceptor | — | — | — | ☐ | ☐ | ☐ Not Started |
| Zustand stores (auth, search, UI) | — | — | — | ☐ | ☐ | ☐ Not Started |
| TanStack Query hooks | — | — | — | ☐ | ☐ | ☐ Not Started |

---

### Phase 12: Docker, CI/CD, Deployment

| Task | Backend | Database | API | Frontend | Tests | Status |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| Multi-stage Dockerfile (backend) | ☐ | — | — | — | — | ☐ Not Started |
| Dockerfile (frontend) | — | — | — | ☐ | — | ☐ Not Started |
| Docker Compose (full stack) | ☐ | ☐ | — | ☐ | — | ☐ Not Started |
| GitHub Actions CI pipeline | ☐ | — | — | ☐ | ☐ | ☐ Not Started |
| Environment-specific configs (dev, staging, prod) | ☐ | — | — | ☐ | — | ☐ Not Started |
| Health checks + readiness probes | ☐ | — | ☐ | — | — | ☐ Not Started |
| Database backup automation | — | ☐ | — | — | — | ☐ Not Started |
| Production deployment guide | — | — | — | — | — | ☐ Not Started |

---

## Module Dependency Chart

```mermaid
flowchart TD
    Auth["🔐 Auth"]
    User["👤 User"]
    Property["🏠 Property"]
    Search["🔍 Search"]
    Booking["📅 Booking"]
    Payment["💳 Payment"]
    Review["⭐ Review"]
    Notification["📧 Notification"]
    Admin["🔧 Admin"]
    Explore["🗺️ Explore"]

    User -->|"depends on"| Auth
    Property -->|"depends on"| Auth
    Property -->|"depends on"| User
    Search -->|"depends on"| Property
    Booking -->|"depends on"| Property
    Booking -->|"depends on"| Auth
    Payment -->|"depends on"| Booking
    Payment -->|"depends on"| User
    Review -->|"depends on"| Booking
    Review -->|"depends on"| Auth
    Explore -->|"depends on"| Property
    Explore -->|"depends on"| Auth
    Admin -->|"depends on"| User
    Admin -->|"depends on"| Property
    Admin -->|"depends on"| Payment

    Booking -.->|"event"| Notification
    Payment -.->|"event"| Notification
    Review -.->|"event"| Notification
    Auth -.->|"event"| Notification
    Property -.->|"event"| Search
```

**Legend:**
- **Solid arrows** (`→`): Synchronous dependency — direct `@Service` injection (Java method call)
- **Dashed arrows** (`⇢`): Asynchronous dependency — Spring `ApplicationEventPublisher` + `@TransactionalEventListener`

---

## Build Order (Recommended Implementation Sequence)

```mermaid
flowchart LR
    P0["Phase 0\nSetup"] --> P1["Phase 1\nAuth"]
    P1 --> P2["Phase 2\nUser"]
    P2 --> P3["Phase 3\nProperty"]
    P3 --> P4["Phase 4\nSearch"]
    P3 --> P5["Phase 5\nBooking"]
    P5 --> P6["Phase 6\nPayment"]
    P5 --> P7["Phase 7\nReview"]
    P1 --> P8["Phase 8\nNotification"]
    P3 --> P9["Phase 9\nExplore"]
    P6 --> P10["Phase 10\nAdmin"]
    P4 --> P11["Phase 11\nFrontend"]
    P10 --> P12["Phase 12\nDeployment"]
```

---

## Unresolved Decisions

> None — all architectural and technology decisions have been finalized.

| # | Decision | Resolution | Date |
|:--|:---|:---|:---|
| 1 | Architecture pattern | Modular Monolith with Clean Architecture + DDD | 2026-11-20 |
| 2 | Database strategy | Single PostgreSQL 16 with table prefixes per module | 2026-11-20 |
| 3 | Inter-module communication | Direct method calls + Spring ApplicationEventPublisher | 2026-11-20 |
| 4 | Payment gateway | Razorpay (supports UPI, cards, net banking, payouts) | 2026-11-20 |
| 5 | AI provider | Google Gemini API via Spring WebClient | 2026-11-20 |
| 6 | SMS provider | Fast2SMS with DLT compliance | 2026-11-20 |
| 7 | Frontend framework | Next.js 15 (App Router) + shadcn/ui + Tailwind | 2026-11-20 |
| 8 | Map library | Leaflet.js (open-source, no API key required) | 2026-11-20 |
| 9 | Currency storage | BIGINT in paise (₹1 = 100 paise) | 2026-11-20 |
| 10 | Phone number format | E.164 (`+91XXXXXXXXXX`) | 2026-11-20 |

---

## Change Log

| Date | Author | Changes |
|:---|:---|:---|
| 2026-11-20 | TravellGo Team | Initial creation — all 13 phases defined, all tasks set to "Not Started" |
| 2026-11-20 | GitHub Copilot | Reconciled Phase 0 status, added PostGIS Testcontainers coverage, and deferred frontend/deployment Dockerfiles to later phases |

---

> [!NOTE]
> This document is the single source of truth for development progress. Update task statuses as work progresses. Each phase should be marked complete only when **all tasks** within it (Backend, Database, API, Frontend, Tests) are done.
