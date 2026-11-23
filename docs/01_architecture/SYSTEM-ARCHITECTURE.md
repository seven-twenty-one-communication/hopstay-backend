# System Architecture Blueprint: Indian Travelgo Platform

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `ARCH-SYS-001`  
**Revision**: `2.4.0`  
**Status**: `APPROVED / PRODUCTION-READY`  
**Author**: Principal Software Architect & Core Platform Team  

---

## 1. Executive Summary & Architectural Tenets

Indian Travelgo is an integrated hospitality and mobility marketplace designed specifically for the Indian travel ecosystem. The platform seamlessly unifies three core verticals:
1. **Curated Indian Accommodations**: Havelis, Houseboats, Heritage Stays, Homestays, Villas, and Farmhouses.
2. **Commercial Two-Wheeler & Four-Wheeler Rentals**: Fully compliant under the Indian Motor Vehicles Act (*Rent a Motorcycle Scheme 1997* and *Rent a Cab Scheme 1989* with yellow-on-black commercial plates; white-plate P2P rentals are strictly prohibited).
3. **AI-Powered Travel Concierge (AskMe)**: A context-aware, hyper-local travel assistant built on Google Gemini 1.5 Flash with zero external map API costs, powered entirely by an internal PostGIS geospatial database.

### 1.1 Architectural Style: Modular Monolith
To maximize engineering velocity, ensure strong transactional consistency across financial domains, and minimize operational complexity for early-to-mid scale traffic, Indian Travelgo is engineered as a **Modular Monolith** using **Java 21 LTS** and **Spring Boot 3.4.x**.

```
+---------------------------------------------------------------------------------------------------+
|                                  NEXT.JS 15 (APP ROUTER) FRONTEND                                 |
|   /(auth)          /(guest)               /(host)             /(provider)            /(admin)     |
+---------------------------------------------------------------------------------------------------+
                                                  | HTTPS / WSS / JSON REST
                                                  v
+---------------------------------------------------------------------------------------------------+
|                                   SPRING CLOUD / BPF GATEWAY                                      |
| Rate Limiting (Token Bucket) | TLS Termination | Session Management | Correlation ID Ingestion    |
+---------------------------------------------------------------------------------------------------+
                                                  |
+---------------------------------------------------------------------------------------------------+
|                       SPRING BOOT 3.4.x MODULAR MONOLITH (JAVA 21 VIRTUAL THREADS)                |
|                                                                                                   |
|  [auth]             [user]          [location]         [property]         [vehicle-inventory]     |
|  [search]           [booking-acc]   [booking-veh]      [handover-insp]    [payment]               |
|  [ledger]           [review]        [notification]     [askme-ai]         [nearby]      [admin]   |
|                                                                                                   |
|         Synchronous: Java Direct Service DI (Interface Boundaries)                                |
|         Asynchronous: Spring ApplicationEventPublisher + @TransactionalEventListener              |
+---------------------------------------------------------------------------------------------------+
       |                              |                             |                     |
       v                              v                             v                     v
+------------------+         +------------------+          +------------------+   +-----------------+
|  PostgreSQL 16   |         |     Redis 7      |          | S3 / MinIO Store |   | External APIs   |
|  - PostGIS 3.4   |         | - Redlock Engine |          | - Presigned URLs |   | - Razorpay      |
|  - pgcrypto      |         | - 24h AI Cache   |          | - Inspection Img |   | - Fast2SMS DLT  |
|  - pg_trgm       |         | - Session Store  |          | - Property Media |   | - Gemini 1.5    |
+------------------+         +------------------+          +------------------+   +-----------------+
```

### 1.2 Core Architectural Principles
* **Domain Driven Design (DDD) Boundaries**: Modules are organized around business capabilities, encapsulating domain models, business logic, repositories, and presentation controllers.
* **Strict Module Encapsulation**: A module must never access the database tables or entity models of another module directly. All cross-module interactions happen via exposed Domain Service Interfaces or Domain Events.
* **Zero External Location API Cost**: Complete independence from expensive third-party location platforms (such as Google Places API). All place discovery, autocomplete, geocoding, and radius searches are served natively out of PostGIS.
* **Indian Financial Compliance**: All monetary fields are stored in `BIGINT` paise (₹1 = 100 paise) to prevent floating-point drift. Double-entry general ledger architecture ensures strict auditability for Indian Goods and Services Tax (GST) Section 9(5) CGST Act and Section 194-O Income Tax TDS withholding.

---

## 2. High-Level System Topology

```mermaid
flowchart TD
    subgraph Clients["Clients Layer"]
        WebClient["Next.js 15 Web App<br/>(SSR / RSC / Tailwind)"]
        MobileClient["React Native / Flutter<br/>Mobile App"]
    end

    subgraph Edge["Edge & Ingress Layer"]
        Cloudflare["Cloudflare CDN & WAF<br/>DDoS Mitigation / Edge Caching"]
        Gateway["Spring Cloud Gateway / Reverse Proxy<br/>Rate Limiting, JWT Validation, Tracing"]
    end

    subgraph Monolith["Spring Boot 3.4.x Modular Monolith (Java 21)"]
        direction TB
        subgraph CoreIdentity["Identity & Master Data"]
            ModAuth["auth-module"]
            ModUser["user-module"]
            ModLoc["location-module"]
        end
        subgraph Marketplaces["Inventory & Catalogs"]
            ModProp["property-module"]
            ModVehInv["vehicle-inventory-module"]
            ModSearch["search-module"]
            ModNearby["nearby-module"]
        end
        subgraph BookingWorkflow["Transactions & Operations"]
            ModBookAcc["booking-acc-module"]
            ModBookVeh["booking-veh-module"]
            ModHandover["handover-inspection-module"]
        end
        subgraph FinancialCore["Financial & Ledger Engine"]
            ModPay["payment-module"]
            ModLedger["ledger-module"]
        end
        subgraph CrossCutting["Engagement & Intelligence"]
            ModAskMe["askme-ai-module"]
            ModReview["review-module"]
            ModNotif["notification-module"]
            ModAdmin["admin-module"]
        end
    end

    subgraph Storage["Persistence & Caching"]
        Postgres[("PostgreSQL 16 + PostGIS<br/>Single DB, Schema Isolation<br/>pgcrypto & pg_trgm")]
        RedisCache[("Redis 7 Cluster<br/>Distributed Locks (Redlock)<br/>Prompt Caching, Rate Limits")]
        S3Storage[("AWS S3 / MinIO<br/>Encrypted Asset Vault<br/>Presigned URL Uploads")]
    end

    subgraph ThirdParty["External Services"]
        Razorpay["Razorpay Payment Gateway<br/>UPI, NetBanking, Cards, Webhooks"]
        Fast2SMS["Fast2SMS DLT Gateway<br/>Transactional OTPs (Trai Compliant)"]
        GeminiAI["Google Gemini 1.5 Flash API<br/>Context-Aware RAG Concierge"]
    end

    WebClient --> Cloudflare
    MobileClient --> Cloudflare
    Cloudflare --> Gateway
    Gateway --> Monolith

    Monolith --> Postgres
    Monolith --> RedisCache
    Monolith --> S3Storage

    ModPay --> Razorpay
    ModNotif --> Fast2SMS
    ModAskMe --> GeminiAI
```

---

## 3. Catalog of the 16 System Modules

The monolith is partitioned into 16 logically isolated modules. Each module maintains its own package namespace under `com.indiantravelgo.module.<module_name>` and owns a distinct database table prefix.

| # | Module Name | Package Namespace | DB Prefix | Core Domain Responsibilities |
|---|---|---|---|---|
| **1** | `auth` | `com.indiantravelgo.module.auth` | `auth_` | Multi-role identity authentication, JWT generation/revocation, Refresh Tokens, Fast2SMS DLT OTP validation, Password hashing via Argon2id. |
| **2** | `user` | `com.indiantravelgo.module.user` | `user_` | User profiles, Role assignments (`GUEST`, `HOST`, `PROVIDER`, `ADMIN`), KYC documents (Aadhaar verification with UIDAI mask `XXXXXXXX1234`), DL storage. |
| **3** | `location` | `com.indiantravelgo.module.location` | `loc_` | Native Indian geospatial database. Countries, states, cities, destinations, beaches, heritage spots, PostGIS spatial indices, zero-cost search API. |
| **4** | `property` | `com.indiantravelgo.module.property` | `prop_` | Accommodation inventory: 9 Indian stay types (Haveli, Houseboat, Homestay, etc.), seasonal pricing rules, Indian house rules, room types, S3 media management. |
| **5** | `vehicle-inventory` | `com.indiantravelgo.module.vehicle` | `veh_` | Commercial fleet management (Scooties, Bikes, Self-Drive Cars), registration verification (yellow-on-black commercial check), rate cards, maintenance blocks. |
| **6** | `search` | `com.indiantravelgo.module.search` | *(views)* | Composite multi-criteria search engine querying accommodations and vehicles by destination, PostGIS bounding box, date availability, and category filters. |
| **7** | `booking-acc` | `com.indiantravelgo.module.booking.accommodation` | `book_acc_` | Accommodation lifecycle: date locking via Redis Redlock, reservation hold state machine, guest manifest, cancellation policies, check-in validation. |
| **8** | `booking-veh` | `com.indiantravelgo.module.booking.vehicle` | `book_veh_` | Vehicle booking lifecycle: duration calculations, license verification state, commercial vehicle assignment, security deposit authorization linkage. |
| **9** | `handover-inspection`| `com.indiantravelgo.module.handover` | `veh_insp_`| Digital vehicle handover/return protocol: 4-angle visual inspection (front, back, left, right), odometer, fuel %, customer OTP signing, damage triage. |
| **10**| `payment` | `com.indiantravelgo.module.payment` | `pay_` | Razorpay checkout integration, UPI intent, payment capture, webhook idempotency, security deposit escrow holds, and automated refunds. |
| **11**| `ledger` | `com.indiantravelgo.module.ledger` | `pay_ledger_`| Immutable double-entry bookkeeping ledger, commission distribution (8% stays, 0% launch vehicles), GST 9(5) liability, Section 194-O TDS withholding. |
| **12**| `review` | `com.indiantravelgo.module.review` | `review_` | Verified-stay/rental reviews, 5-star attribute ratings (cleanliness, host, vehicle condition), host/provider rebuttals, abuse flagging. |
| **13**| `notification` | `com.indiantravelgo.module.notification` | `notif_` | Multi-channel dispatch: Fast2SMS DLT transactional SMS, WhatsApp Business API notifications, transactional emails (AWS SES), in-app notifications. |
| **14**| `askme-ai` | `com.indiantravelgo.module.askme` | `askme_` | Gemini 1.5 Flash travel assistant, local PostGIS RAG context injection, anti-hallucination validation, multi-modal route cost engine, 24h Redis caching. |
| **15**| `nearby` | `com.indiantravelgo.module.nearby` | *(loc_)* | Spatial proximity engine querying attractions, beaches, emergency clinics, and vehicle pick-up points within 5km/10km/25km radii using PostGIS `ST_DWithin`. |
| **16**| `admin` | `com.indiantravelgo.module.admin` | `admin_` | Platform governance: Host/Provider onboarding verification, commercial plate checks, dispute arbitration, payout clearance, commission rate configs. |

---

## 4. In-Process Communication vs. Asynchronous Events

Within our Modular Monolith, modules are physically compiled together but logically decoupled. We enforce strict communication rules to prevent spaghetti dependencies.

```
                    SYNCHRONOUS COMMUNICATION (In-Process)
[Booking Module] ---------------------------------------------> [Vehicle Module]
   Calls Public Interface: VehicleAvailabilityService.isAvailable(id, dates)
   Returns: Immediate boolean response in same virtual thread
   Rule: Read-only queries or validations within the same local transaction.

                    ASYNCHRONOUS COMMUNICATION (Event-Driven)
[Payment Module] --(Fires: PaymentCapturedEvent)
        |
        v
[Spring ApplicationEventPublisher]
        |
        +-----> [Booking Module]        (@TransactionalEventListener: CONFIRM RESERVATION)
        +-----> [Ledger Module]         (@TransactionalEventListener: WRITE DOUBLE ENTRY)
        +-----> [Notification Module]   (@TransactionalEventListener: DISPATCH SMS & WHATSAPP)
```

### 4.1 Synchronous Communication: Domain Service Interfaces
Synchronous communication is allowed **only** for read queries and immediate business constraint assertions.
* Module A injects Module B's exposed public interface (e.g., `VehicleQueryService`, `LocationQueryService`).
* Module A never imports Module B's internal repository, entity class, or implementation details.
* Execution occurs synchronously within the caller's Java Virtual Thread.

```java
package com.indiantravelgo.module.booking.accommodation.service;

import com.indiantravelgo.module.property.api.PropertyQueryService;
import com.indiantravelgo.module.property.api.dto.PropertyPricingView;
import org.springframework.stereotype.Service;

@Service
public class AccommodationBookingCoordinator {
    private final PropertyQueryService propertyQueryService;

    public AccommodationBookingCoordinator(PropertyQueryService propertyQueryService) {
        this.propertyQueryService = propertyQueryService;
    }

    public void validateBookingPrerequisites(Long propertyId) {
        PropertyPricingView pricing = propertyQueryService.getActivePricing(propertyId);
        if (!pricing.isInstantBookingAllowed()) {
            // Run pre-approval checks
        }
    }
}
```

### 4.2 Asynchronous Communication: Spring ApplicationEventPublisher
State transitions, side effects, ledger writes, and third-party integrations **must** use asynchronous domain events managed via Spring's `ApplicationEventPublisher`.

* **Transaction Phase Binding**: Listeners use `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` to ensure side effects (like sending an SMS or posting ledger journals) only occur if the primary database transaction successfully commits.
* **Resilience**: Asynchronous event handlers are annotated with `@Async` to run on a dedicated Virtual Thread executor, isolating failure domains.

```java
package com.indiantravelgo.module.payment.event;

import java.time.Instant;

public record PaymentCapturedEvent(
    String paymentId,
    String bookingReference,
    String bookingType, // "ACCOMMODATION" or "VEHICLE"
    Long userId,
    Long amountInPaise,
    Long securityDepositInPaise,
    Instant timestamp
) {}
```

```java
package com.indiantravelgo.module.ledger.listener;

import com.indiantravelgo.module.payment.event.PaymentCapturedEvent;
import com.indiantravelgo.module.ledger.service.GeneralLedgerService;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PaymentLedgerEventListener {

    private final GeneralLedgerService ledgerService;

    public PaymentLedgerEventListener(GeneralLedgerService ledgerService) {
        this.ledgerService = ledgerService;
    }

    @Async("virtualThreadTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPaymentCaptured(PaymentCapturedEvent event) {
        ledgerService.recordPaymentSuccess(
            event.paymentId(),
            event.bookingReference(),
            event.amountInPaise(),
            event.securityDepositInPaise()
        );
    }
}
```

---

## 5. Clean Architecture & DDD Module Internal Structure

Every module adheres strictly to Clean Architecture / Hexagonal layers:

```
com.indiantravelgo.module.<module_name>/
├── api/                        # Public interfaces & DTOs for other modules
│   ├── dto/
│   └── <ModuleName>QueryService.java
├── domain/                     # Pure domain logic (No Spring dependencies)
│   ├── model/                  # Domain entities, Value Objects, Enums
│   ├── repository/             # Domain Repository Interfaces (Ports)
│   ├── service/                # Domain Services (Business invariants)
│   └── exception/              # Domain-specific exceptions
├── application/                # Application Use Cases & Orchestration
│   ├── command/                # Command Handlers (CQRS write side)
│   ├── query/                  # Query Handlers (CQRS read side)
│   └── event/                  # Domain Events published by this module
├── infrastructure/             # Driven Adapters (Technical implementations)
│   ├── persistence/            # Spring Data JPA / jOOQ Repositories, SQL entities
│   ├── client/                 # External HTTP clients (WebClient)
│   └── messaging/              # Message publishers / adapters
└── web/                        # Driving Adapters (HTTP REST controllers)
    ├── request/                # Inbound JSON DTOs with Jakarta validation
    ├── response/               # Outbound JSON DTOs
    └── <ModuleName>Controller.java
```

---

## 6. Frontend Route Group Architecture (Next.js 15)

The frontend is a single, unified Next.js 15 App Router application structured cleanly with Route Groups to isolate authentication contexts, layouts, and role guards:

```
src/app/
├── (auth)/                     # Unauthenticated Flows
│   ├── login/page.tsx          # Phone OTP / Password login
│   ├── register/page.tsx       # User / Partner registration
│   ├── verify-otp/page.tsx     # Fast2SMS OTP verification
│   └── layout.tsx              # Minimal branded layout
│
├── (guest)/                    # Traveler Facing Portal (B2C)
│   ├── stays/                  # Property search, filter, details
│   ├── vehicles/               # Scooty & Car rental discovery
│   ├── askme/                  # AI Travel Concierge interactive chat
│   ├── bookings/               # Active & historical itineraries
│   ├── checkout/               # Razorpay order processing
│   └── layout.tsx              # Guest navigation, search bar, footer
│
├── (host)/                     # Accommodation Host Portal (B2B)
│   ├── properties/             # Property listing management
│   ├── calendar/               # Seasonal pricing & blackout dates
│   ├── reservations/           # Guest arrival manifests
│   ├── earnings/               # Payout reports, GST & TDS statements
│   └── layout.tsx              # Host sidebar layout & stats
│
├── (provider)/                 # Commercial Vehicle Operator Portal (B2B)
│   ├── fleet/                  # Scooter & Car inventory, DL logs
│   ├── handover/               # Inspection checklist & OTP trigger
│   ├── returns/                # Damage verification & deposit release
│   ├── settlements/            # 0% commission earnings breakdown
│   └── layout.tsx              # Fleet operator dashboard layout
│
└── (admin)/                    # Internal Governance Backoffice
    ├── verifications/          # Commercial RC plate & Aadhaar KYC checks
    ├── disputes/               # Handover damage deposit arbitration
    ├── ledger/                 # Double-entry balance reconciliation
    ├── platform-config/        # Commission toggles, banner alerts
    └── layout.tsx              # High-security RBAC admin shell
```

---

## 7. Future Microservice Extraction Strategy

While a modular monolith provides maximum speed and simplicity today, Indian Travelgo is engineered so that high-load or operationally distinct modules can be cleanly extracted into standalone microservices when transaction volume dictates:

```mermaid
flowchart LR
    subgraph MonolithCore["Modular Monolith (Phase 1)"]
        ModA["Auth & User"]
        ModB["Property & Vehicle"]
        ModC["Booking & Payment"]
        ModD["AskMe AI & Spatial"]
    end

    subgraph ExtractedServices["Extracted Microservices (Phase 2 Scale)"]
        SvcAskMe["AskMe AI Microservice<br/>(High CPU / Token Stream)"]
        SvcSearch["Search & Proximity Service<br/>(Read-Heavy PostGIS / Elastic)"]
        SvcPayment["Financial & Settlement Engine<br/>(PCI-DSS / RBI Audit Silo)"]
    end

    ModD -.-> SvcAskMe
    ModD -.-> SvcSearch
    ModC -.-> SvcPayment
```

### Extraction Readiness Checklist (Built-in from Day 1):
1. **Zero Cross-Schema Foreign Keys**: Foreign keys never cross module boundaries. Cross-module references are stored as raw scalar IDs (`Long property_id`, `Long user_id`).
2. **No Shared In-Memory State**: All transient state resides in Redis; no JVM static shared caches.
3. **No Database Joins Across Modules**: Repositories query only their designated tables. Aggregation is performed at the application service level.
4. **Contract-Driven DTOs**: Internal APIs use POJO records that match standard JSON DTO schemas, enabling trivial migration to gRPC or REST over HTTP/2.
5. **PostGIS Boundary Isolation**: Proximity queries are completely contained within the `location` and `nearby` modules.

---

## 8. Architectural Decision Records (ADRs)

### ADR-001: Selection of Spring Boot 3.4 Modular Monolith over Microservices
* **Status**: Accepted
* **Context**: Indian Travelgo is launching across high-velocity tourist hubs (Goa, Jaipur, Udaipur, Kerala, Manali). Microservices would introduce network serialization latency, distributed transaction overhead (Saga complexity for booking+payment), and high multi-cluster cloud bills.
* **Decision**: Adopt Spring Boot 3.4.x with Java 21 LTS Virtual Threads in a single deployable artifact, organized strictly into 16 DDD modules.
* **Consequences**: Fast local development, sub-millisecond in-process calls between modules, single database ACID transactions where necessary, and zero distributed tracing tax.

### ADR-002: Zero Third-Party Map/Location API Calls
* **Status**: Accepted
* **Context**: Google Places API costs $17-$32 per 1,000 queries. At 50,000 monthly active users searching stays, beaches, and rental pickup points, API bills would reach ₹45,000 - ₹80,000/month, eroding margins.
* **Decision**: Store all Indian destinations, attractions, beaches, and coordinates locally in PostgreSQL 16 with PostGIS. Visual map tiles are rendered on client devices via Leaflet.js (web) and native Google Maps SDK (mobile) using our own PostGIS coordinates. Zero Places API calls.
* **Consequences**: Location query marginal cost = ₹0. Requires initial seeding and editorial maintenance of location hierarchies.

### ADR-003: Commercial Plates Only for Vehicle Rentals
* **Status**: Accepted
* **Context**: Operating peer-to-peer (P2P) rentals of private white-plate vehicles violates the Motor Vehicles Act 1988, exposing the platform, host, and customer to vehicle impoundment and lack of insurance coverage.
* **Decision**: Allow only licensed commercial fleet operators holding valid permits under the *Rent a Motorcycle Scheme 1997* or *Rent a Cab Scheme 1989* with yellow-on-black commercial plates. Require mandatory DL upload and 4-angle digital handover inspection.
* **Consequences**: Eliminates legal liability, guarantees valid commercial passenger insurance, builds consumer trust.

---

*End of Architecture Blueprint — Approved for Implementation.*
