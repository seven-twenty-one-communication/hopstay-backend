# Indian Travelgo — System Overview

**Document Status:** Architecture & API Handoff Baseline  
**Platform Identity:** Indian Travelgo (`TravelGo`) — *"Stay. Explore. Ride. Discover."*  
**Scope:** End-to-end system topology spanning React Native (TypeScript), Next.js (TypeScript), Java 21 Spring Boot REST APIs, PostgreSQL + PostGIS, Redis, AWS infrastructure, and external integration boundaries.

---

## 1. Executive Topology & Architectural Philosophy

Indian Travelgo is engineered as a **Modular Monolith** backend serving two first-party TypeScript clients (Mobile via React Native/Expo and Web via Next.js App Router) through a single versioned REST API contract (`/api/v1/...`).

Key architectural pillars:
1. **Single Source of Truth in Backend:** Booking state, availability locks, pricing in integer paise (`BIGINT`), payment verification, and curated Indian location data live exclusively in the Java 21 Spring Boot backend and PostgreSQL. Clients never infer booking success or compute authoritative prices.
2. **Zero Paid Google Places Search in MVP:** Destination autocomplete, city/state hierarchies, curated POIs, and nearby attraction discovery run internally on PostgreSQL 16 + PostGIS + `pg_trgm`. Map SDKs are restricted strictly to **tile/vector display** and pin rendering.
3. **India-First Commercial & Legal Guardrails:**
   - **No Traveller KYC Friction:** Ordinary travellers register and book with Email/Phone OTP only — no mandatory Aadhaar, PAN, selfie, or government ID upload.
   - **Separate Partner vs. Local Vendor Onboarding:** Accommodation hosts (`ROLE_HOST`) and local transport/rental vendors (`ROLE_VEHICLE_PROVIDER` — scooters, bikes, cars, local transport) follow separate onboarding flows. Local vendor onboarding and initial listing carry **0% initial commission and free listing** as an initial launch policy (subject to future revision; not a permanent commitment). Accommodation commission is **still to be finalized** (8% previously proposed/open).
   - **Commercial Vehicle Compliance:** Only yellow-on-black commercial plate vehicles under applicable Indian Motor Vehicles Act schemes are eligible for platform listing.
4. **Grounded Ask Me AI:** The AI trip planner calls TravelGo's internal PostGIS & catalog endpoints to ground every accommodation, local vendor, attraction, and price recommendation in live database records.

```mermaid
flowchart LR
    subgraph Clients["First-Party Clients (TypeScript)"]
        MOB["Mobile App\nReact Native 0.88 + Expo 58\n(iOS & Android)"]
        WEB["Web App\nNext.js 16 App Router\n+ Tailwind CSS 4"]
    end

    subgraph Edge["AWS Edge & Delivery (Unconfigured Target)"]
        CF["CloudFront CDN + WAF"]
        ALB["Application Load Balancer (TLS 1.3)"]
    end

    subgraph Core["Backend Modular Monolith (Java 21 LTS + Spring Boot 3.4.x)"]
        API["REST API Gateway Layer (/api/v1)"]
        MODS["Domain Modules:\nauth | location | property | booking\npayment | vendor | askme | notif"]
    end

    subgraph Data["Data & State Stores"]
        PG["PostgreSQL 16 + PostGIS + pg_trgm"]
        RED["Redis 7 (Redlock, OTP Throttle, Cache)"]
        S3["AWS S3 (Listing & Profile Media)"]
    end

    subgraph Integrations["External Integrations (Unconfigured Requirements)"]
        OTP["OTP Providers\nAmazon SES SMTP + 2Factor REST"]
        PUSH["Firebase (FCM Push)"]
        PGW["Payment Gateway\n(Razorpay / UPI / Cards - Unconfigured)"]
        MAPS["Maps Display Only\nMobile: Google Maps SDK\nWeb: Leaflet + OSM Tiles"]
        AI["LLM Provider Adapter\n(Ask Me Grounded Concierge)"]
    end

    MOB --> CF
    WEB --> CF
    CF --> ALB
    ALB --> API
    API --> MODS
    MODS --> PG
    MODS --> RED
    MODS --> S3
    MODS -.-> OTP
    MODS -.-> PUSH
    MODS -.-> PGW
    MODS -.-> AI
    MOB -. "Display-only Tiles" .-> MAPS
    WEB -. "Display-only Tiles" .-> MAPS
```

---

## 2. Technology Stack Matrix

| Layer | Selected Technology | Repo Evidence / Current State | Notes |
|---|---|---|---|
| **Mobile App** | React Native `0.88.1`, Expo `~58.0.26`, React `19.3.0`, TypeScript `~6.0.3` | Shell present in `apps/mobile/` | 5-tab navigation: Explore, Ask Me, Wishlist, Trips, Profile |
| **Web App** | Next.js `16.4.6` (App Router), React `19.3.0`, Tailwind CSS `4.3.3`, TypeScript `^5` | Shell present in `apps/web/` | SSR/ISR for SEO destination/property pages + CSR for booking/checkout |
| **Design Tokens** | `@travellgo/design-tokens` | Present in `packages/design-tokens/` | Currently uses legacy hex values (`#BC654A`, `#19382F`); **must align** to approved TravelGo palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) |
| **Backend Runtime** | Java 21 LTS (Virtual Threads), Spring Boot 3.4.x, Maven | Present in `backend/app/` | Modular package structure (`com.travellgo.*`) |
| **Primary Database** | PostgreSQL 16 + PostGIS + `pg_trgm` + Flyway | Migrations `V1`–`V3` implemented | Identity & Location tables active; marketplace tables proposed |
| **Cache & Locks** | Redis 7 | Configured in `RedisConfig.java` / `docker-compose.yml` | Distributed Redlock for checkout inventory holds, rate limiting, Ask Me response cache |
| **Object Storage** | AWS S3 (Presigned URLs) | `S3ClientConfig.java` scaffolded | **Live AWS bucket/IAM credentials unconfigured** |

---

## 3. Infrastructure & External Integrations Status

> **Critical Implementation Boundary:** All external third-party credentials and production cloud environments listed below are **Unconfigured Requirements** unless explicitly noted as local-dev scaffolded. Frontend and backend teams must develop against mocked/stubbed adapters in local and staging environments until credentials are provisioned.

| Component | Purpose | Configuration Status | Strict Rules & Constraints |
|---|---|---|---|
| **AWS Compute & Network** (ECS/EKS, RDS PostgreSQL, ElastiCache Redis, ALB, CloudFront, Route 53) | Production hosting (`ap-south-1` Mumbai recommended for Indian latency & data residency) | **Unconfigured Requirement** (Local `docker-compose.yml` only) | Enforce TLS 1.3 at ALB, private subnets for RDS & Redis, KMS encryption at rest |
| **AWS S3** | Property photos, destination hero media, partner/vendor verification assets, user avatars | **Unconfigured Requirement** (`S3ClientConfig.java` present; no prod bucket/CDN) | Presigned `PUT` URLs for direct client upload; CloudFront signed/public read distribution |
| **OTP Delivery (Email & SMS)** | Passwordless traveller & partner authentication | **Unconfigured Requirement** (Adapters `SesSmtpEmailOtpSender` & `TwoFactorPhoneOtpSender` coded; live keys & DLT templates unverified) | Indian DLT registration required before live SMS OTP dispatch; never log plaintext OTPs |
| **Firebase (FCM / APNs Bridge)** | Booking status updates, check-in reminders, Ask Me async notifications | **Unconfigured Requirement** | Device token registration endpoint proposed; push is non-authoritative (always sync state from backend) |
| **Payment Gateway** | UPI Intent/Collect, Cards, NetBanking, Wallets, Refunds, Partner Payouts | **Unconfigured Requirement** (Razorpay/Cashfree adapter boundary defined, zero live keys) | Paise-only (`BIGINT`) payloads; webhook HMAC verification mandatory; never confirm booking from client callback |
| **Google Maps SDK (Mobile) & Leaflet (Web)** | Visual map rendering, property pin clusters, destination viewport | **Unconfigured Requirement** (Mobile SDK keys & Web tile provider license pending) | **Display-only.** Zero Google Places Search, Autocomplete, Geocoding, or Directions API calls in MVP |
| **AI Provider (Ask Me)** | Natural language parsing, grounded itinerary synthesis, clarifying follow-ups | **Unconfigured Requirement** (`askme` adapter planned; no live API key) | Must execute behind backend `AskMeProvider` interface; strict grounding against TravelGo DB |

---

## 4. Visual Identity & UX Direction Summary

- **Approved TravelGo Colour Palette:**
  - Primary Orange: `#F36B45` (primary CTAs, active tabs, price/highlight accents)
  - Deep Navy: `#172B3A` (primary typography, headers, trust badges, footer)
  - Warm Cream: `#F7F4EF` (page background canvas, warm hospitality surfaces)
  - Soft Grey: `#E5E9E8` (dividers, borders, subtle input fills, skeleton base)
  - White: `#FFFFFF` (cards, modals, bottom sheets, search pill)
- **UX Direction:** Combines **Airbnb-grade marketplace usability** (clear search pill, horizontal category chips, map/list toggle, rich property gallery, transparent price breakdown, wishlist, and trips) with **Scapia-inspired mobile polish** (crisp typographic hierarchy, generous breathing room, tactile micro-interactions, and shimmer skeletons). This is strictly a visual/UX reference — **never** include credit cards, reward coins, or financial lending products.

---

## 5. Cross-References

- [Frontend Architecture](frontend-architecture.md)
- [Mobile Architecture](mobile-architecture.md)
- [Web Architecture](web-architecture.md)
- [Backend Handoff & State Ownership](backend-handoff.md)
- [Proposed API Contracts (All 18 Domains)](api-contracts.md)
- [Data Model Overview](data-model-overview.md)
- [Integration Requirements](integration-requirements.md)
- [Security and Privacy](security-and-privacy.md)
- Existing Repository Baseline: [Platform Architecture](../01_architecture/PLATFORM-ARCHITECTURE.md) | [Product & MVP](../00_PRODUCT_AND_MVP.md)
