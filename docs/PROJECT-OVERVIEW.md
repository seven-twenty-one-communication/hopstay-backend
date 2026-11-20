# TravellGo — Project Overview

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Architecture:** Modular Monolith (Single Spring Boot Application)

---

## 1. Project Vision & Mission

### Vision
To become **India's premier accommodation and travel experience marketplace**, empowering domestic travelers and inbound international tourists to discover, book, and experience India's diverse stays — from Kerala houseboats to Rajasthani havelis, Himalayan treehouses to Tamil Nadu tea estate cottages.

### Mission
Build a production-grade platform that:
- **Ships fast** with a Modular Monolith — one deployable JAR, one database, zero distributed-systems overhead
- **Scales later** with clean module boundaries designed for future microservice extraction
- **Celebrates India** with vernacular property types, UPI-first payments, regional language support, and UIDAI/PAN-compliant host verification
- **Innovates** with AI-powered place guides, nearby vehicle rentals, and intelligent property description generation

### Target Audience

| Segment | Description |
|:---|:---|
| **Domestic Travelers** | Indian families, solo travelers, couples seeking unique stays across India |
| **Inbound International Tourists** | Foreign visitors looking for authentic Indian accommodation experiences |
| **Property Hosts** | Homeowners, boutique hotel operators, and experience providers across India |

### Key Differentiators

| Differentiator | Description |
|:---|:---|
| **Mobile-First UPI Payments** | Razorpay-powered UPI, cards, net banking — optimized for India's digital payment ecosystem |
| **Vernacular Property Types** | Havelis, Houseboats, Farmhouses, Tea Estate Cottages, Treehouses — not just "apartments" |
| **AI-Powered Explore** | Google Gemini-driven place guide, nearby attractions, and conversational concierge |
| **Nearby Vehicle Rentals** | Car and scooter rental aggregation at the destination — complete the travel loop |
| **Compliant Host KYC** | UIDAI (Aadhaar), PAN, GSTIN verification with Indian regulatory compliance |
| **Geo-Spatial Search** | PostGIS-powered map search with real-time availability overlay |

---

## 2. Stakeholder Matrix

| Stakeholder | Role | Primary Needs | Key Journeys |
|:---|:---|:---|:---|
| **Guest** | Traveler searching and booking stays | Discover unique properties, book securely, pay via UPI, explore destination, rent vehicles | Search → Filter → View → Book → Pay → Stay → Review → Explore |
| **Host** | Property owner listing accommodations | List property easily, manage calendar, receive timely payouts, generate compelling descriptions | Register → KYC → List Property → Set Pricing → Accept Bookings → Receive Payouts |
| **Admin** | Platform operator managing quality and compliance | Verify hosts, approve listings, resolve disputes, monitor revenue, ensure regulatory compliance | Review KYC → Approve Listings → Handle Disputes → Audit Finances → Manage Users |

### Stakeholder Interaction Map

```mermaid
flowchart LR
    Guest["🧳 Guest"]
    Host["🏠 Host"]
    Admin["🔧 Admin"]
    Platform["TravellGo Platform"]

    Guest -->|"Search, Book, Pay, Review"| Platform
    Host -->|"List, Manage, Earn"| Platform
    Admin -->|"Verify, Moderate, Audit"| Platform
    Platform -->|"Stays, Experiences"| Guest
    Platform -->|"Bookings, Payouts"| Host
    Platform -->|"Dashboards, Reports"| Admin
```

---

## 3. Feature Matrix

> Single Next.js 15 application with role-based routing via route groups and middleware.

| Feature Area | Guest Features | Host Features | Admin Features |
|:---|:---|:---|:---|
| **Authentication** | Register (email/phone), OTP login, social login | Register (email/phone), OTP login | Admin-only login portal |
| **Profile** | View/edit profile, trip history, saved properties | View/edit profile, host bio, response rate | User management, role assignment |
| **Property Discovery** | Map-based search, filters (price, type, amenities, dates), autocomplete, availability calendar | — | — |
| **Listings** | View property details, photo gallery, reviews, house rules | Listing wizard (multi-step), photo upload to S3, amenities, house rules, seasonal pricing, AI description generator | Listing approval queue, content moderation |
| **Booking** | Book property, date selection, guest count, special requests, booking management | View reservations, accept/decline, calendar management | Dispute resolution, booking override |
| **Payments** | Pay via UPI/cards/net banking (Razorpay), view invoices with GST | Earnings dashboard, payout config (bank/UPI), payout history, GST invoices | Financial audit dashboard, TDS reports, payout monitoring |
| **Reviews** | Write review (after checkout), read reviews, 6-category ratings | Respond to reviews (after guest review window) | Review moderation |
| **Notifications** | Email, SMS, in-app notifications for booking updates | Email, SMS, in-app for new bookings, payouts | System-wide notification management |
| **Explore** | Nearby attractions, AI place guide, route guidance, car/scooter rental search | — | — |
| **KYC** | — | Submit Aadhaar (last 4 digits), PAN, GSTIN (optional), bank/UPI details | KYC verification queue, approve/reject with remarks |
| **Analytics** | — | Booking stats, revenue trends, occupancy rates | Platform-wide revenue, user growth, booking volume |

---

## 4. Technology Stack

| Layer | Technology | Version | Purpose |
|:---|:---|:---|:---|
| **Language** | Java | 21 LTS | Backend application logic with modern language features (virtual threads, records, pattern matching) |
| **Framework** | Spring Boot | 3.4.x | Application framework — DI, security, data, web, events |
| **Database** | PostgreSQL | 16 | Primary data store with PostGIS extension for geo-spatial queries |
| **Cache** | Redis | 7 | Session store, booking date locks, search result caching, rate limiting |
| **Object Storage** | AWS S3 | — | Property photos, KYC documents, invoice PDFs |
| **Payment Gateway** | Razorpay | — | UPI, cards, net banking, automatic payouts, refunds |
| **AI / LLM** | Google Gemini API | — | Place guide, property description generation, conversational concierge (via Spring WebClient) |
| **Frontend** | Next.js | 15 | App Router, React Server Components, TypeScript, role-based routing |
| **UI Components** | shadcn/ui + Tailwind CSS | — | Accessible, customizable component library with utility-first CSS |
| **Maps** | Leaflet.js | — | Interactive maps for property search, nearby attractions, route guidance |
| **State (Server)** | TanStack Query | v5 | Server state management, caching, optimistic updates |
| **State (Client)** | Zustand | — | Lightweight client-side state (UI state, filters, modals) |
| **Forms** | React Hook Form + Zod | — | Performant form handling with schema-based validation |
| **Build** | Maven | 3.9+ | Multi-module Java build (parent POM + common + app) |
| **Containers** | Docker + Docker Compose | — | Local development environment, production deployment |
| **API Docs** | SpringDoc OpenAPI | 3.x | Auto-generated Swagger UI at `/swagger-ui.html` |

---

## 5. Architecture Overview

### Architectural Pattern: Modular Monolith

TravellGo is built as a **Modular Monolith** — a single Spring Boot application containing **10 internal modules**, each with clean boundaries and its own package namespace. This provides:

- **Simplicity**: One deployable JAR, one database, one CI/CD pipeline
- **Performance**: In-process method calls (nanoseconds) instead of network calls (milliseconds)
- **Consistency**: Shared transactions across modules when needed
- **Extractability**: Each module has a well-defined service interface for future microservice extraction

### Module Inventory

| # | Module | Package | Table Prefix | Responsibility |
|:--|:---|:---|:---|:---|
| 1 | **Auth** | `com.travellgo.auth` | `auth_` | Registration, login, mobile OTP, JWT (access 15min + refresh 7day), Spring Security 6 |
| 2 | **User** | `com.travellgo.user` | `user_` | Profiles, host KYC (Aadhaar/PAN/GSTIN), bank/UPI payout accounts |
| 3 | **Property** | `com.travellgo.property` | `prop_` | Listings CRUD, photos (S3), amenities, pricing, house rules, seasonal pricing |
| 4 | **Search** | `com.travellgo.search` | `search_` | PostGIS geo-spatial search, filters, autocomplete, availability calendar |
| 5 | **Booking** | `com.travellgo.booking` | `book_` | Reservations, state machine, Redis date locks, cancellation policies |
| 6 | **Payment** | `com.travellgo.payment` | `pay_` | Razorpay integration, escrow, host payouts, GST invoicing, TDS, ledger |
| 7 | **Review** | `com.travellgo.review` | `review_` | Double-blind reviews, 6-category ratings, aggregate scores |
| 8 | **Notification** | `com.travellgo.notification` | `notif_` | Email (Spring Mail), SMS (Fast2SMS / DLT), in-app notifications |
| 9 | **Admin** | `com.travellgo.admin` | `admin_` | KYC approvals, listing moderation, financial dashboard |
| 10 | **Explore** | `com.travellgo.explore` | `explore_` | Nearby car/scooter rentals, AI place guide, attractions, route guidance |

### High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Clients"]
        Browser["Next.js 15 Frontend\n(Port 3000)"]
        Mobile["Mobile Browser / PWA"]
    end

    subgraph SpringBoot["TravellGo Spring Boot Application (Port 8080)"]
        direction TB
        subgraph Modules["10 Internal Modules"]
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
        end

        EventBus["Spring ApplicationEventPublisher"]
        Security["Spring Security 6 + JWT"]
    end

    subgraph Infrastructure["Infrastructure"]
        PostgreSQL["PostgreSQL 16\n(+ PostGIS)"]
        Redis["Redis 7"]
        S3["AWS S3"]
    end

    subgraph External["External Services"]
        Razorpay["Razorpay\n(Payments)"]
        Gemini["Google Gemini\n(AI)"]
        Fast2SMS["Fast2SMS\n(SMS / DLT)"]
        SMTP["SMTP\n(Email)"]
    end

    Browser -->|"REST API /api/v1/*"| Security
    Mobile -->|"REST API /api/v1/*"| Security
    Security --> Modules

    Auth -.->|"Spring Events"| EventBus
    Booking -.->|"Spring Events"| EventBus
    Payment -.->|"Spring Events"| EventBus
    EventBus -.->|"@EventListener"| Notification
    EventBus -.->|"@EventListener"| Search

    Modules --> PostgreSQL
    Modules --> Redis
    Property --> S3
    Payment --> Razorpay
    Explore --> Gemini
    Notification --> Fast2SMS
    Notification --> SMTP
```

### Inter-Module Communication

| Type | Mechanism | Use Case Example |
|:---|:---|:---|
| **Synchronous** | Direct `@Service` injection (Java method call) | Booking module calls Property service to verify availability |
| **Asynchronous** | `ApplicationEventPublisher` + `@TransactionalEventListener` | Payment confirmed → Event → Notification module sends SMS/email |

> [!IMPORTANT]
> **No HTTP calls between modules.** All 10 modules run in a single JVM. Inter-module communication is either a direct Java method call or a Spring Application Event. This is a core architectural constraint of the Modular Monolith pattern.

---

## 6. Non-Functional Requirements

| Requirement | Target | Notes |
|:---|:---|:---|
| **API Response Time (Read)** | p95 < 300ms | Property details, search results, booking status |
| **API Response Time (Write)** | p95 < 1s | Create booking, submit review, upload photo |
| **Search Latency** | < 200ms | PostGIS geo-spatial queries with Redis caching |
| **Payment Processing** | < 5s end-to-end | Razorpay order creation → payment capture → webhook confirmation |
| **Availability** | 99.9% uptime | ~8.7 hours downtime/year |
| **Concurrent Users (MVP)** | 1,000 | Single instance, connection pooling (HikariCP) |
| **Concurrent Users (Growth)** | 10,000 | Horizontal scaling with load balancer |
| **Data Residency** | All data in India | AWS `ap-south-1` (Mumbai) or Indian-hosted alternatives |
| **Database Backup** | Daily automated | pg_dump + S3 upload, 30-day retention |
| **Photo Upload** | Max 10 MB per image | Client-side compression + S3 multipart upload |
| **JWT Token Expiry** | Access: 15 min, Refresh: 7 days | Sliding window refresh |
| **Rate Limiting** | 100 req/min per user, 20 req/min for auth endpoints | Redis-backed sliding window |
| **Security** | OWASP Top 10 compliance | Input validation, SQL injection prevention, XSS protection, CSRF tokens |
| **Logging** | Structured JSON (SLF4J + Logback) | Correlation IDs via MDC for request tracing |
| **Monitoring** | Spring Actuator + Prometheus metrics | Health checks, JVM metrics, custom business metrics |

---

## 7. Cost Analysis

### Tier 1: Ultra Budget (MVP / Solo Developer)

> **Target:** ₹1,500 — ₹2,500/month

| Component | Service | Cost |
|:---|:---|:---|
| **Application Hosting** | Railway.app / Render.com (512MB–1GB RAM) | ₹400 – ₹800/month |
| **PostgreSQL** | Neon.tech (free tier, 0.5 GB storage) | ₹0 |
| **Redis** | Upstash (free tier, 10K commands/day) | ₹0 |
| **Object Storage** | AWS S3 (free tier, 5 GB) | ₹0 |
| **AI (Gemini)** | Google Gemini API (free tier, 60 RPM) | ₹0 |
| **SMS** | Fast2SMS (prepaid credits, ~₹0.20/SMS) | ₹200 – ₹500/month |
| **Email** | Gmail SMTP (free, 500/day) or Resend free tier | ₹0 |
| **Domain + SSL** | Namecheap / Cloudflare (free SSL) | ₹100 – ₹200/month |
| **Razorpay** | 2% per transaction (no monthly fee) | Variable |
| **Total** | | **₹700 – ₹1,500/month + transaction fees** |

### Tier 2: Growth (Small Team / Production)

> **Target:** ₹5,000 — ₹8,000/month

| Component | Service | Cost |
|:---|:---|:---|
| **Application Hosting** | AWS EC2 `t3.medium` / DigitalOcean 4GB Droplet | ₹2,000 – ₹3,000/month |
| **PostgreSQL** | AWS RDS `db.t3.micro` / DigitalOcean Managed DB | ₹1,500 – ₹2,500/month |
| **Redis** | AWS ElastiCache `cache.t3.micro` / Upstash Pro | ₹500 – ₹1,000/month |
| **Object Storage** | AWS S3 (50 GB) | ₹100 – ₹200/month |
| **AI (Gemini)** | Google Gemini API (pay-as-you-go) | ₹200 – ₹500/month |
| **SMS** | Fast2SMS (bulk credits) | ₹500 – ₹1,000/month |
| **Email** | AWS SES / Resend Pro | ₹100 – ₹300/month |
| **Domain + SSL** | Cloudflare Pro | ₹200/month |
| **Monitoring** | Grafana Cloud (free tier) | ₹0 |
| **Razorpay** | 2% per transaction | Variable |
| **Total** | | **₹5,100 – ₹8,700/month + transaction fees** |

> [!TIP]
> The Modular Monolith architecture significantly reduces infrastructure costs compared to microservices. No service mesh, no API gateway, no container orchestration — just one JAR and one database.

---

## 8. Glossary of Domain Terms

| Term | Definition |
|:---|:---|
| **Listing** | A property published on TravellGo by a host, including photos, amenities, pricing, and house rules |
| **Booking** | A confirmed reservation made by a guest for specific dates at a listing |
| **Reservation** | Synonymous with booking; represents the guest's hold on dates at a property |
| **Escrow** | Payment held by TravellGo between guest payment and host payout, released after successful stay |
| **Payout** | Transfer of funds from TravellGo's escrow to the host's bank account or UPI after guest checkout |
| **KYC** | Know Your Customer — identity verification process for hosts (Aadhaar, PAN, optionally GSTIN) |
| **GST** | Goods and Services Tax — ≤₹7,500/night → 12%, >₹7,500/night → 18% (applied on accommodation) |
| **TDS** | Tax Deducted at Source — 1% u/s 194-O deducted on e-commerce host payouts |
| **DLT** | Distributed Ledger Technology — TRAI-mandated registration for bulk SMS senders in India (sender ID + template ID) |
| **UIDAI** | Unique Identification Authority of India — issuer of Aadhaar numbers; only last 4 digits stored for compliance |
| **PAN** | Permanent Account Number — 10-character tax ID (`^[A-Z]{5}[0-9]{4}[A-Z]{1}$`, 4th char `P` for individuals) |
| **GSTIN** | GST Identification Number — 15-digit tax registration number (optional for individual hosts) |
| **IFSC** | Indian Financial System Code — 11-character bank branch identifier (`^[A-Z]{4}0[A-Z0-9]{6}$`) |
| **VPA** | Virtual Payment Address — UPI ID in format `username@bankhandle` (e.g., `rahul@okaxis`) |
| **UPI** | Unified Payments Interface — real-time inter-bank payment system by NPCI |
| **JWT** | JSON Web Token — stateless authentication token (access token: 15min, refresh token: 7 days) |
| **BFF** | Backend for Frontend — pattern where the backend API is tailored for specific frontend needs (Next.js in this case) |
| **RAG** | Retrieval-Augmented Generation — AI pattern combining document retrieval with LLM generation (used in Explore module's place guide) |
| **PostGIS** | PostgreSQL extension for geographic objects — powers geo-spatial search, distance calculations, bounding-box queries |
| **Paise** | Smallest unit of Indian Rupee (₹1 = 100 paise); all monetary values stored as BIGINT in paise |
| **E.164** | International phone number format — Indian numbers: `+91XXXXXXXXXX` (e.g., `+919876543210`) |
| **Haveli** | Traditional ornate Indian mansion/townhouse, common in Rajasthan and Gujarat |
| **Houseboat** | Floating accommodation, iconic in Kerala backwaters and Dal Lake, Srinagar |
| **Farmhouse** | Rural property with agricultural surroundings, popular for weekend getaways |
| **Tea Estate Cottage** | Cottage accommodation within tea plantations, common in Darjeeling, Munnar, and Ooty |

---

> [!NOTE]
> This document serves as the single source of truth for TravellGo's project scope, architecture, and technology decisions. All module-specific documentation references this overview for context.
