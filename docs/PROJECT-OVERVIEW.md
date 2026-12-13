# HopStay: Master Architecture & Product Overview
**Platform**: HopStay  
**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document**: Platform Master Specification & Executive Blueprint  
**Path**: `docs/PROJECT-OVERVIEW.md`  
**Status**: APPROVED / PRODUCTION-READY  

> **Status correction:** The status above reflects the original document's assertion, not verified repository or production status. The current repository is a backend foundation with planning documentation; it does not contain the described production-ready marketplace, frontend, mobile applications, or integrations. Current requirements, proposals, risks, and phased scope are documented in [Product Requirements and MVP](00_PRODUCT_AND_MVP.md), [Platform Architecture](01_architecture/PLATFORM-ARCHITECTURE.md), and [Development Roadmap](04_phases/DEVELOPMENT-ROADMAP.md). Legal, tax, vendor-pricing, and performance claims in this legacy overview require validation before use.

---

## 1. Product Vision & Executive Summary

### 1.1 The Market Opportunity
Domestic tourism in India is experiencing exponential growth, driven by rising disposable incomes, enhanced highway connectivity, and a structural shift toward experiential travel. However, the Indian travel tech landscape remains deeply fragmented:
- **Accommodations** are dominated by international aggregators that charge exorbitant host commissions (15%–20%), lack authentic local Indian stay formats (Havelis, Kettuvallam Houseboats, Himalayan Homestays), and fail to natively address Indian house traditions (pure-vegetarian kitchens, family-only policies).
- **Vehicle Rentals** in tourist hotspots (Goa, Himachal, Rajasthan, Kerala, Rishikesh) are operated primarily through unorganized offline cartels, prone to opaque security deposit extortion, bait-and-switch pricing, and illegal private "white-plate" peer-to-peer operations that violate the Motor Vehicles Act 1988.
- **Local Exploration** relies on expensive, generic search tools that push international tourists toward crowded commercial spots rather than curated cultural trails.

### 1.2 The HopStay Solution
**HopStay** bridges this divide as India’s first unified, hyper-localized travel operating system. It brings together:
1. **Curated Indian Heritage & Experiential Stays**: Havelis, Houseboats, Plantation Bungalows, and Farmhouses with culturally authentic filters.
2. **Commercial-Only Two-Wheeler & Car Rentals**: 100% compliant with the Rent a Cab Scheme 1989 and Rent a Motorcycle Scheme 1997, featuring **automated 24-hour security deposit escrow refunds** and mobile digital handover inspections.
3. **Zero-API-Cost Local Exploration**: An in-house geospatial discovery engine indexing Indian beaches, forts, temples, and ghats without paying a single rupee to Google Places API.
4. **Context-Aware AI Travel Concierge (AskMe)**: Powered by Google Gemini 1.5 Flash via reactive Spring WebClient, utilizing RAG-lite over our internal PostGIS catalog with zero hallucination.

```
       ========================================================================
                          INDIAN TRAVELGO ECOSYSTEM
                Stay. Explore. Ride. Discover. All in One Place.
       ========================================================================
             |                           |                           |
     [ ACCOMMODATION ]           [ VEHICLE RENTALS ]          [ DISCOVER & RIDE ]
   9 Authentic Indian Stays    Licensed Commercial Fleets    Zero-Cost Discovery
   8% Sustainable Host Fee     0% Launch Promo Fee          Internal PostGIS RAG
   GST 9(5) Automated Tax      24-hr Deposit Escrow Refund  Gemini 1.5 Flash AI
       ========================================================================
```

---

## 2. Business Model & Platform Economics

```mermaid
flowchart TD
    subgraph RevenueStreams ["Platform Revenue Streams"]
        A[Accommodation Commission: 8% on Gross Room Tariff]
        B[Platform Convenience Fee: ₹99 - ₹199 on Instant Bookings]
        C[Future Vehicle Commission: 5% - 8% Post-Launch]
        D[Featured Partner Promotions & Premium Ad Tiers]
    end

    subgraph CostEfficiency ["Zero-Cost Operating Architecture"]
        E[PostgreSQL + PostGIS Internal Discovery: ₹0 Google Places API]
        F[Cloudflare R2 + Fast2SMS DLT: Near-Zero Cloud Overhead]
        G[Modular Monolith on Single VPS: ₹1,500 - ₹3,500 / month]
    end

    RevenueStreams --> Profit[High Contribution Margin / Sustainable Unit Economics]
    CostEfficiency --> Profit
```

### 2.1 Revenue Stream Matrix

| Marketplace Vertical | Revenue Mechanism | Take-Rate / Fee | Statutory Withholding & Tax |
| :--- | :--- | :--- | :--- |
| **Accommodations** | Platform Commission | **8.00%** on base tariff | 18% GST on commission + 1% Section 194-O TDS |
| **Accommodations** | GST Remittance (ECO) | Section 9(5) CGST Act | 12% ($\le$ ₹7,500/night) or 18% (> ₹7,500/night) |
| **Vehicle Rentals** | Launch Promo Listing | **0.00%** (Free Launch) | 1% Section 194-O TDS withheld on gross payout |
| **Vehicle Rentals** | Post-Promo Commercial Fee | **5.00% – 8.00%** | 18% GST on commission |
| **Platform Convenience** | Guest Booking Service Fee | **₹99.00 – ₹199.00** | 18% GST included |

### 2.2 Strict Zero-Google-Places-API Architecture
Traditional travel apps spend ₹15,000 to ₹80,000 monthly on Google Places API calls (Text Search, Place Details, Autocomplete, Nearby Search, Photos).

**Travelgo’s Disruptive Approach**:
- **Visual Display Only**: Map tiles and pins are rendered on the frontend using **Leaflet.js** (OpenStreetMap / Carto tiles) on web or Google Maps SDK on mobile **strictly for rendering raster tiles**.
- **100% In-House Geodata**: All autocomplete suggestions, tourist destinations, beaches, forts, activities, and coordinates are queried from internal tables: `loc_states`, `loc_cities`, `loc_destinations`, and `loc_attractions`.
- **Fuzzy Autocomplete**: Powered by PostgreSQL `pg_trgm` GIN indexes (`name gin_trgm_ops`).
- **Proximity Discovery**: Powered by PostGIS spatial indexes (`GIST(coordinates)`).
- **Result**: External API cost for exploration and geocoding = **₹0.00 per month**.

---

## 3. Stakeholder Matrix & Portal Feature Inventory

HopStay serves four core personas across a single Next.js 15 App Router architecture with dedicated Route Groups:

```mermaid
graph LR
    Root["Next.js 15 App Router"]
    Root --> Guest["/(guest) - Renter & Traveler Experience"]
    Root --> Host["/(host) - Homestay & Haveli Partner Hub"]
    Root --> Provider["/(provider) - Fleet & Rental Operator Hub"]
    Root --> Admin["/(admin) - Ops, Finance & Super Admin Control"]
```

### 3.1 Portal 1: Guest Application (`/(guest)`)
- **Dual Marketplace Search**: Toggle seamlessly between Stays and Self-Drive Rides in destination cities (e.g., North Goa, Jaipur, Udaipur, Manali, Rishikesh).
- **Authentic Indian Stay Categories**: Filter by Haveli, Houseboat, Homestay, Heritage Palace, Farmhouse, Plantation Bungalow.
- **Cultural House Rules Filters**: Vegetarian Only (`VEG_ONLY`), No Alcohol Permitted (`NO_ALCOHOL`), Shoes Off at Entrance (`SHOES_OFF`), Married Couples Friendly.
- **Commercial Fleet Booking**: Reserve verified scooters (Activa 6G), cruiser motorcycles (Royal Enfield Classic 350 / Himalayan), or SUVs (Thar 4x4) with transparent security deposits.
- **One-Click UPI & Card Checkout**: Powered by Razorpay Standard Checkout SDK.
- **AskMe AI Travel Assistant**: Conversational itinerary generation and local advice powered by Gemini 1.5 Flash.

### 3.2 Portal 2: Stay Host Management (`/(host)`)
- **Property Listing Wizard**: Multi-step submission covering Indian room formats, amenities, house rules, and S3 presigned photo uploads (minimum 5 photos).
- **Seasonal Festival Pricing Calendar**: Set surge pricing multipliers for Diwali, Holi, New Year, and summer peaks.
- **Calendar & Availability Engine**: Interactive multi-month availability calendar backed by Redis distributed locks.
- **Automated Escrow Tracking**: Real-time visibility into booking earnings, 24-hour post-arrival release timers, and net payouts.
- **Tax & Compliance Dashboard**: Download quarterly Form 16A TDS slips and GST Section 9(5) credit summaries.

### 3.3 Portal 3: Commercial Vehicle Operator Portal (`/(provider)`)
- **Fleet Onboarding**: Register vehicles with mandatory Commercial RTO Registration Numbers and STA Permits under Rent a Cab 1989.
- **Rental Hub Configuration**: Geotag physical pickup/drop hubs with operating hours and contact managers.
- **Digital Handover & Return Protocol**:
  - Upload 4-side inspection photos (Front, Back, Left, Right).
  - Record digital odometer and fuel level gauge %.
  - Trigger single-use Fast2SMS Handover OTP to customer.
- **Deposit Refund Sign-Off**: Instant digital sign-off post-return to trigger automated 24-hour security deposit escrow refund.
- **Earnings & Payout Ledger**: Track gross rentals, 0% launch fee status, and 1% Section 194-O TDS deductions.

### 3.4 Portal 4: Administrative Governance & Finance Control (`/(admin)`)
- **Operations Dashboard (`ROLE_ADMIN_OPS`)**:
  - KYC verification queue: Review PAN, Aadhaar masked checks, and Commercial Fleet Permits.
  - Dispute management: Adjudicate vehicle return damage claims and property amenity mismatches.
- **Finance Dashboard (`ROLE_ADMIN_FINANCE`)**:
  - Immutable Double-Entry Ledger inspection: Real-time balance verification of `RAZORPAY_GATEWAY_CLEARING`, `GUEST_ESCROW_LIABILITY`, and `HOST_PAYABLE`.
  - Section 194-O TDS pool aggregation for Form 26Q government remittance.
  - GST Section 9(5) reconciliation reports for monthly GSTR-3B filings.
- **Super Admin Governance (`ROLE_SUPER_ADMIN`)**:
  - Global and host-specific commission override matrix (`admin_commission_rules`).
  - Full audit logging of all sensitive administrative mutations (`admin_audit_logs`).

---

## 4. Complete Technology Stack Specification

| Component | Technology / Library | Version | Architectural Responsibility |
| :--- | :--- | :--- | :--- |
| **Language & Runtime** | Java OpenJDK (LTS) | **21** | High-throughput, virtual threads (`Project Loom`), pattern matching |
| **Backend Framework** | Spring Boot | **3.4.0** | Core modular monolith container, dependency injection, REST APIs |
| **Data Persistence** | Spring Data JPA / Hibernate | 6.6.x | Relational mapping, optimistic locking, connection pooling (HikariCP) |
| **Database Engine** | PostgreSQL | **16.2** | Primary ACID relational database with ACID double-entry ledger |
| **Spatial Engine** | PostGIS | **3.4** | Geospatial radius searches (`ST_DWithin`, `ST_DistanceSphere`) |
| **Fuzzy Search Engine** | `pg_trgm` | Core Ext | Trigram fuzzy autocomplete indexing (`gin_trgm_ops`) |
| **Distributed Cache & Locks**| Redis | **7.2** | Redlock calendar locks, velocity rate limits, 24-hr AskMe query cache |
| **Distributed Lock Client** | Redisson | 3.38.x | Distributed reentrant locks and calendar concurrency guarantees |
| **Security Framework** | Spring Security 6 | 6.4.x | Stateless dual-token JWT authentication, RBAC, method security |
| **JWT Library** | JJWT (`io.jsonwebtoken`) | **0.12.6** | Access token generation and cryptographic HMAC-SHA512 verification |
| **Frontend Framework** | Next.js (App Router) | **15.0.x** | Server Components (RSC), SSR, Route Groups, Tailwind CSS |
| **Component Library** | Tailwind CSS + Shadcn UI | Latest | Accessible, performant, mobile-first design system |
| **Interactive Map UI** | Leaflet.js / React-Leaflet | 1.9.x | Visual map tile rendering & marker display (**₹0 Places Cost**) |
| **Payment Gateway** | Razorpay Standard SDK | v1.x | Orders API, Webhook capture, UPI QR, NetBanking, Escrow splits |
| **Transactional SMS** | Fast2SMS DLT Gateway | v2 API | Indian DLT-compliant 6-digit OTP delivery |
| **AI Travel Assistant** | Google Gemini 1.5 Flash | REST API | In-process Spring WebClient RAG itinerary generation |
| **Object Storage** | AWS S3 / Cloudflare R2 | S3 API | Presigned photo uploads for stay galleries and vehicle inspections |
| **Database Migrations** | Flyway | 10.x | Version-controlled, idempotent database schema migrations |

---

## 5. Non-Functional Requirements (NFRs) & Architectural Benchmarks

### 5.1 Performance & Latency Targets
- **Internal Search & Autocomplete**: P95 latency $\le$ **40ms** (leveraging PostGIS `GIST` and `pg_trgm` indexes).
- **Listing Details Page (RSC)**: Initial server-side render $\le$ **120ms**.
- **Payment Webhook Processing**: Asynchronous ingestion and ledger posting $\le$ **250ms**.
- **AskMe AI Response Time**: First token stream $\le$ **800ms** (cached queries served in $\le$ **15ms** from Redis).

### 5.2 Concurrency & Calendar Collision Prevention
- **Strict Anti-Double-Booking**: Guaranteed via Redis Redlock on property calendar dates:
  $$\text{Lock Key: } `lock:property:{propertyId}:{yyyy-MM-dd}`$$
  Locks are acquired with a 10-second wait time and a 10-minute lease duration before confirming payment.
- **Vehicle Fleet Unit Reservation**: Atomically decrements available hub inventory within an isolated serializable transaction.

### 5.3 High Availability & Resilience
- **Database Connection Pool**: HikariCP configured with 30 connections, maximum lifetime 30 minutes, connection timeout 5 seconds.
- **Circuit Breakers**: Resilience4j wrapping external calls (Fast2SMS, Razorpay, Gemini API) to prevent cascade thread exhaustion.
- **Graceful Degradation**: If Gemini API experiences latency, AskMe falls back to static rule-based destination guides stored in `loc_attractions`.

---

## 6. Monthly Operating Budget & Cost Analysis (India Focus)

HopStay is engineered for extreme capital efficiency, enabling production operation during launch at **under ₹5,000 per month**:

| Service / Infrastructure Component | Provider / Tier | Monthly Cost (INR) | Operational Rationale |
| :--- | :--- | :--- | :--- |
| **Compute & App Server** | Hetzner Cloud / AWS Lightsail (4 vCPU, 8GB RAM) | **₹1,600.00** | Runs Java 21 Modular Monolith + Next.js SSR container |
| **Managed Relational Database** | Managed PostgreSQL 16 (PostGIS + 20GB SSD) | **₹1,200.00** | Production PostgreSQL with automated daily snapshots |
| **In-Memory Cache & Lock Store**| Redis 7 (Self-hosted Docker / Managed) | **₹400.00** | Distributed Redlock, OTP velocity, and query cache |
| **Object Storage (Photos & Docs)**| Cloudflare R2 (10GB + Free Egress) | **₹150.00** | Listing cover photos, inspection photos; zero egress fees |
| **Transactional Indian SMS** | Fast2SMS DLT Gateway (~2,000 OTPs/month @ ₹0.20) | **₹400.00** | TRAI-compliant mobile OTP verification |
| **AI LLM API (AskMe Concierge)** | Google Gemini 1.5 Flash (Free Tier + PayG) | **₹300.00** | RAG-lite queries with aggressive 24-hr Redis caching |
| **Map Tiles & Geocoding** | Leaflet.js + OSM / Carto Tiles | **₹0.00** | Free visual tiles; all geodata queried internally |
| **Google Places API** | **ELIMINATED** | **₹0.00** | **Saved ₹25,000 – ₹50,000 / month** |
| **Payment Gateway Integration** | Razorpay Standard Plan | **₹0.00 Base** | 2% MDR standard transactional deduction |
| **Total Estimated Monthly Opex**| | **~₹4,050.00 / month** | Highly profitable at even modest booking volumes |

---

## 7. Domain Glossary & Terminology

- **Paise**: The smallest monetary unit in India (1 INR = 100 Paise). Stored as `BIGINT` across all database and application models to guarantee decimal precision.
- **Section 194-O**: Section of the Indian Income Tax Act 1961 mandating a 1% TDS deduction on gross payments facilitated by e-commerce operators to domestic sellers/hosts.
- **Section 9(5) CGST Act**: Provision holding e-commerce operators liable to collect and pay GST on accommodation services supplied through their digital platform by unregistered hosts.
- **Haveli**: A traditional Indian mansion or townhouse, typically featuring intricate stone carvings, central open courtyards (*aangans*), and frescoed walls (prominent in Rajasthan and Gujarat).
- **Kettuvallam**: A traditional Kerala houseboat constructed from wooden planks tied together with coir ropes, historically used to transport rice and now converted into luxury backwater stays.
- **DLT (Distributed Ledger Technology)**: The mandatory blockchain-based system implemented by TRAI where Indian business entities, SMS sender IDs (Headers), and message templates must be registered to send commercial SMS.
- **Redlock**: Distributed lock algorithm implemented on Redis to guarantee mutually exclusive access to property calendar dates and vehicle fleet units across concurrent user requests.
- **Rent a Cab Scheme 1989**: Indian statutory regulation governing commercial self-drive car rental operators, mandating yellow-on-black commercial number plates and state transport permits.
- **Double-Entry Ledger**: Accounting practice where every transaction has equal and opposite debit and credit entries, ensuring the fundamental accounting equation ($\text{Assets} = \text{Liabilities} + \text{Equity}$) always balances.
