# TravellGo — System Architecture

> **Pattern**: Modular Monolith · **Framework**: Spring Boot 3.4 · **Language**: Java 21 LTS
> **Database**: PostgreSQL 16 · **Cache**: Redis 7 · **Frontend**: Next.js 15

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Module Catalog](#2-module-catalog)
3. [Inter-Module Communication](#3-inter-module-communication)
4. [Module Dependency Rules](#4-module-dependency-rules)
5. [Data Architecture](#5-data-architecture)
6. [Security Architecture](#6-security-architecture)
7. [AI Integration Architecture](#7-ai-integration-architecture)
8. [Docker Compose Local Setup](#8-docker-compose-local-setup)
9. [Deployment Architecture](#9-deployment-architecture)
10. [Future Microservices Extraction Path](#10-future-microservices-extraction-path)
11. [Failure Scenarios & Recovery](#11-failure-scenarios--recovery)

---

## 1. Architecture Overview

TravellGo is built as a **Modular Monolith** — a single Spring Boot 3.4 application composed of **10 internal modules**, each with clearly defined boundaries, deployed as one JAR. This architecture gives us the development simplicity of a monolith with the structural discipline of microservices, making future extraction straightforward when (and only when) the need arises.

### Design Principles

| Principle | Implementation |
|:---|:---|
| **Module Isolation** | Each module lives in its own Java package (`com.travellgo.<module>`) with its own `controller/`, `service/`, `repository/`, `entity/`, `dto/`, and `event/` sub-packages. |
| **Clean Architecture + DDD** | Domain logic sits in the service layer; entities are rich domain objects; DTOs define module boundaries. |
| **Shared Database, Isolated Tables** | A single PostgreSQL 16 database (`travellgo_db`) with table prefixes per module (e.g., `auth_users`, `book_bookings`). |
| **In-Process Method Calls** | Synchronous cross-module calls happen via Spring DI — direct Java method invocation, zero network overhead. |
| **Spring Events for Side Effects** | Asynchronous decoupling via `ApplicationEventPublisher` and `@TransactionalEventListener` for fire-and-forget workflows. |
| **No Distributed Systems Complexity** | No Kafka, no service discovery, no API gateway service, no inter-service HTTP calls. Everything runs in one JVM. |

### High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph CLIENT["Client Layer"]
        BROWSER["Browser"]
    end

    subgraph FRONTEND["Frontend — Next.js 15 (Port 3000)"]
        NEXTJS["App Router · TypeScript · Tailwind · shadcn/ui\nTanStack Query · Zustand · React Hook Form + Zod\nLeaflet.js Maps"]
    end

    subgraph MONOLITH["Spring Boot 3.4 Application (Port 8080)"]
        direction TB
        CONFIG["Shared Config Layer\nSecurity · CORS · Redis · S3 · Swagger · GlobalExceptionHandler"]

        subgraph MODULES["10 Internal Modules"]
            direction LR
            AUTH["auth"]
            USER["user"]
            PROPERTY["property"]
            SEARCH["search"]
            BOOKING["booking"]
            PAYMENT["payment"]
            REVIEW["review"]
            NOTIFICATION["notification"]
            ADMIN["admin"]
            EXPLORE["explore"]
        end

        EVENTS["Spring ApplicationEventPublisher\nIn-Process Async Events"]
    end

    subgraph INFRA["Infrastructure"]
        PG["PostgreSQL 16\n+ PostGIS\ntravellgo_db"]
        REDIS["Redis 7\nOTP · Locks · Cache"]
        S3["AWS S3\nPhotos · KYC Docs"]
    end

    subgraph EXTERNAL["External APIs"]
        RAZORPAY["Razorpay\nPayments"]
        GEMINI["Google Gemini\nAI Features"]
        FAST2SMS["Fast2SMS\nDLT SMS"]
    end

    BROWSER -->|HTTPS| NEXTJS
    NEXTJS -->|REST API / JSON| MONOLITH
    CONFIG --- MODULES
    MODULES --- EVENTS
    MONOLITH --> PG
    MONOLITH --> REDIS
    MONOLITH --> S3
    MONOLITH --> RAZORPAY
    MONOLITH --> GEMINI
    MONOLITH --> FAST2SMS
```

### Project Structure

```
travellgo/
├── docs/                           # Documentation (this file)
├── backend/
│   ├── pom.xml                     # Parent POM (Maven multi-module)
│   ├── common/                     # Shared: DTOs, utils, exceptions, base entities
│   │   └── pom.xml
│   └── app/                        # The monolith application
│       ├── pom.xml
│       └── src/main/java/com/travellgo/
│           ├── TravellgoApplication.java
│           ├── config/             # Security, Redis, S3, CORS, Swagger, GlobalExceptionHandler
│           ├── auth/               # controller/, service/, repository/, entity/, dto/, event/
│           ├── user/               # controller/, service/, repository/, entity/, dto/, event/
│           ├── property/           # controller/, service/, repository/, entity/, dto/, event/
│           ├── search/             # controller/, service/, repository/, entity/, dto/
│           ├── booking/            # controller/, service/, repository/, entity/, dto/, event/
│           ├── payment/            # controller/, service/, repository/, entity/, dto/, event/
│           ├── review/             # controller/, service/, repository/, entity/, dto/, event/
│           ├── notification/       # controller/, service/, repository/, entity/, dto/
│           ├── explore/            # controller/, service/, repository/, entity/, dto/
│           └── admin/              # controller/, service/, repository/, entity/, dto/
├── frontend/                       # Next.js 15 App
│   ├── src/app/
│   │   ├── (guest)/                # Guest routes
│   │   ├── (host)/                 # Host routes
│   │   └── (admin)/                # Admin routes
│   └── ...
├── docker-compose.yml
└── Dockerfile                 # Planned; not present in the current baseline
```

---

## 2. Module Catalog

| # | Module | Package | Responsibility | Dependencies (Other Modules) | Table Prefix |
|:-:|:---|:---|:---|:---|:---|
| 1 | **auth** | `com.travellgo.auth` | User registration, login (email + phone), mobile OTP verification, JWT issuance (access 15min + refresh 7day), Spring Security 6 filter chain | None (foundation module) | `auth_` |
| 2 | **user** | `com.travellgo.user` | Guest/Host profiles, Host KYC (Aadhaar/PAN/GSTIN), bank account & UPI payout info, profile photos | auth | `user_` |
| 3 | **property** | `com.travellgo.property` | Listing CRUD, photo upload to S3, amenities, base pricing, seasonal pricing, house rules, property types (Homestay, Haveli, Houseboat, etc.) | auth, user | `prop_` |
| 4 | **search** | `com.travellgo.search` | PostGIS geo-spatial queries, text search, filter by price/amenities/type, autocomplete suggestions, availability calendar | property, booking | `search_` |
| 5 | **booking** | `com.travellgo.booking` | Reservation lifecycle (state machine), Redis date locks (10-min TTL), check-in/checkout, cancellation policies (Flexible, Moderate, Strict) | auth, property, search | `book_` |
| 6 | **payment** | `com.travellgo.payment` | Razorpay order creation & verification, escrow hold, host payouts (T+1 after checkout), GST invoicing (12%/18%), TDS deduction (1% u/s 194-O), financial ledger | booking, user | `pay_` |
| 7 | **review** | `com.travellgo.review` | Double-blind reviews (both guest and host submit before reveal), 6-category ratings (Cleanliness, Accuracy, Check-in, Communication, Location, Value), aggregate calculation | booking, property | `review_` |
| 8 | **notification** | `com.travellgo.notification` | Email via Spring Mail (SMTP), SMS via Fast2SMS (TRAI DLT compliant), in-app notifications (stored in DB, polled by frontend) | auth, user | `notif_` |
| 9 | **admin** | `com.travellgo.admin` | Host KYC approval/rejection, listing moderation, booking dispute resolution, financial dashboard, platform analytics | user, property, booking, payment | `admin_` |
| 10 | **explore** | `com.travellgo.explore` | Nearby car/scooter rental listings, AI-powered place guide (Gemini), attractions & points of interest, route guidance from property to attractions | property | `explore_` |

### Module Internal Structure (Standard Template)

Each module follows a consistent package structure:

```
com.travellgo.<module>/
├── controller/          # REST endpoints (@RestController)
│   └── <Module>Controller.java
├── service/             # Business logic (@Service)
│   ├── <Module>Service.java          (interface)
│   └── <Module>ServiceImpl.java      (implementation)
├── repository/          # Data access (@Repository, Spring Data JPA)
│   └── <Module>Repository.java
├── entity/              # JPA entities (@Entity)
│   └── <Module>.java
├── dto/                 # Request/Response DTOs
│   ├── <Module>Request.java
│   └── <Module>Response.java
└── event/               # Spring Application Events
    └── <Module>Event.java
```

---

## 3. Inter-Module Communication

TravellGo uses two communication patterns — both entirely **in-process** within a single JVM. There are no HTTP calls between modules, no message brokers, and no network hops.

### 3.1 Synchronous — Direct Method Calls via Spring DI

Modules inject each other's **Service interfaces** using standard Spring `@Autowired` / constructor injection. This is the default for query operations and commands that need an immediate response.

**Rules:**
- Module A **CAN** call Module B's `Service` interface
- Module A **MUST NEVER** access Module B's `Repository` directly
- Module A **MUST NEVER** access Module B's `Entity` classes — use DTOs at module boundaries

**Examples:**

```java
// In BookingServiceImpl — calls PropertyService and UserService directly
@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private final PropertyService propertyService;   // from property module
    private final UserService userService;           // from user module
    private final BookingRepository bookingRepository;

    @Override
    @Transactional
    public BookingResponse createBooking(UUID guestId, CreateBookingRequest request) {
        // Direct method call — in-process, zero latency
        PropertyResponse property = propertyService.getPropertyById(request.getPropertyId());
        UserResponse guest = userService.getUserById(guestId);

        // Validate availability, calculate price, create booking...
        Booking booking = new Booking();
        booking.setPropertyId(property.getId());
        booking.setGuestId(guest.getId());
        booking.setCheckIn(request.getCheckIn());
        booking.setCheckOut(request.getCheckOut());
        booking.setTotalPricePaise(calculateTotalPricePaise(property, request));
        booking.setStatus(BookingStatus.AWAITING_PAYMENT);

        bookingRepository.save(booking);
        return toResponse(booking);
    }
}
```

```java
// In PaymentServiceImpl — calls BookingService directly
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final BookingService bookingService;     // from booking module
    private final UserService userService;           // from user module

    @Override
    @Transactional
    public PaymentOrderResponse createPaymentOrder(UUID bookingId) {
        BookingResponse booking = bookingService.getBookingById(bookingId);
        UserResponse host = userService.getUserById(booking.getHostId());

        // Create Razorpay order, store in pay_payment_orders...
    }
}
```

### 3.2 Asynchronous — Spring Application Events

For **fire-and-forget side effects** that should not block the main transaction (sending notifications, updating search indexes, triggering downstream workflows), modules publish events via `ApplicationEventPublisher`. Listeners use `@TransactionalEventListener` to ensure events fire only after the publishing transaction commits successfully.

**How it works:**

```java
// PUBLISHER — in BookingServiceImpl
@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public BookingResponse createBooking(UUID guestId, CreateBookingRequest request) {
        // ... create and save booking ...

        // Publish event AFTER transaction commits
        eventPublisher.publishEvent(new BookingCreatedEvent(
            booking.getId(),
            booking.getGuestId(),
            booking.getPropertyId(),
            booking.getCheckIn(),
            booking.getCheckOut(),
            booking.getTotalPricePaise()
        ));

        return toResponse(booking);
    }
}
```

```java
// LISTENER — in NotificationService (fires after commit)
@Component
@RequiredArgsConstructor
public class BookingNotificationListener {

    private final NotificationService notificationService;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBookingCreated(BookingCreatedEvent event) {
        notificationService.sendSms(
            event.getGuestPhone(),
            "Your booking #" + event.getBookingId().toString().substring(0, 8)
                + " is confirmed! Check-in: " + event.getCheckIn()
        );
    }
}
```

```java
// LISTENER — in SearchService (update availability index)
@Component
@RequiredArgsConstructor
public class SearchIndexListener {

    private final SearchIndexService searchIndexService;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBookingCreated(BookingCreatedEvent event) {
        searchIndexService.blockDates(
            event.getPropertyId(),
            event.getCheckIn(),
            event.getCheckOut()
        );
    }
}
```

### 3.3 Event Catalog

| Event Class | Published By | Listened By | Purpose |
|:---|:---|:---|:---|
| `UserRegisteredEvent` | auth | user, notification | Auto-create user profile; send welcome SMS/email |
| `HostVerificationApprovedEvent` | user (via admin action) | notification | Notify host that KYC is approved, can start listing |
| `ListingApprovedEvent` | property (via admin action) | search, notification | Add listing to search index; notify host of approval |
| `ListingUpdatedEvent` | property | search | Update listing data in search index / materialized views |
| `BookingCreatedEvent` | booking | notification, search | Send booking confirmation SMS; block dates in availability |
| `BookingCancelledEvent` | booking | payment, notification, search | Trigger refund flow; cancellation SMS; free blocked dates |
| `BookingCompletedEvent` | booking | review, notification | Open 14-day review window; send "How was your stay?" SMS |
| `PaymentConfirmedEvent` | payment | booking, notification | Transition booking to CONFIRMED; send payment receipt SMS |
| `RefundCompletedEvent` | payment | notification | Send refund confirmation SMS with amount |
| `ReviewPublishedEvent` | review | search, notification | Recalculate listing average rating; notify host of new review |

> [!IMPORTANT]
> **Event classes live in the publishing module's `event/` package.** Listener modules import these event classes as compile-time dependencies. This is acceptable in a monolith — in a microservice world, events would be in a shared contract library or use schema registry.

---

## 4. Module Dependency Rules

### Core Rules

1. **No circular dependencies.** If Module A depends on Module B (injects B's service), then Module B **MUST NOT** depend on Module A.
2. **Use Spring Events to break cycles.** If B needs to trigger something in A, B publishes an event and A listens.
3. **Foundation modules (auth, user) are depended upon but depend on nothing** (except auth for user).
4. **notification depends on NO module's service** — it only listens to events. This keeps it fully decoupled.
5. **admin reads from multiple modules** but those modules never depend on admin.

### Dependency Direction Graph

```mermaid
flowchart TD
    AUTH["auth\n(foundation)"]
    USER["user"]
    PROPERTY["property"]
    SEARCH["search"]
    BOOKING["booking"]
    PAYMENT["payment"]
    REVIEW["review"]
    NOTIFICATION["notification"]
    ADMIN["admin"]
    EXPLORE["explore"]

    USER -->|injects| AUTH
    PROPERTY -->|injects| AUTH
    PROPERTY -->|injects| USER
    SEARCH -->|injects| PROPERTY
    SEARCH -->|injects| BOOKING
    BOOKING -->|injects| AUTH
    BOOKING -->|injects| PROPERTY
    BOOKING -->|injects| SEARCH
    PAYMENT -->|injects| BOOKING
    PAYMENT -->|injects| USER
    REVIEW -->|injects| BOOKING
    REVIEW -->|injects| PROPERTY
    EXPLORE -->|injects| PROPERTY
    ADMIN -->|injects| USER
    ADMIN -->|injects| PROPERTY
    ADMIN -->|injects| BOOKING
    ADMIN -->|injects| PAYMENT

    NOTIFICATION -.->|listens to events from| AUTH
    NOTIFICATION -.->|listens to events from| USER
    NOTIFICATION -.->|listens to events from| PROPERTY
    NOTIFICATION -.->|listens to events from| BOOKING
    NOTIFICATION -.->|listens to events from| PAYMENT
    NOTIFICATION -.->|listens to events from| REVIEW

    style AUTH fill:#4CAF50,color:#fff
    style NOTIFICATION fill:#FF9800,color:#fff
    style ADMIN fill:#9C27B0,color:#fff
```

> **Legend:** Solid arrows = synchronous dependency (direct method call). Dashed arrows = asynchronous (event listener only).

### Why No Circular Dependencies?

Consider the booking ↔ payment relationship:

- **booking → payment?** No. Booking does NOT call PaymentService directly.
- **payment → booking?** Yes. PaymentService calls `bookingService.getBookingById()` to fetch booking details when creating a Razorpay order.
- **booking ← payment (event):** When payment is confirmed, `PaymentConfirmedEvent` is published, and a listener in the booking module transitions the booking to `CONFIRMED`.

This pattern — **direct call in one direction, event in the reverse** — is how we break every potential cycle.

---

## 5. Data Architecture

### 5.1 Single Database Strategy

| Aspect | Detail |
|:---|:---|
| **Database** | PostgreSQL 16 |
| **Database Name** | `travellgo_db` |
| **Extensions** | PostGIS (geo-spatial queries), pgcrypto (UUID generation, encryption) |
| **Schema** | `public` (single schema; modules isolated by table prefix) |
| **Primary Keys** | UUID via `gen_random_uuid()` |
| **Money** | `BIGINT` in paise (₹1 = 100 paise). Example: ₹5,500/night = `550000` paise |
| **Timestamps** | `TIMESTAMPTZ` stored in UTC; frontend converts to IST (UTC+5:30) |
| **Phone Numbers** | `VARCHAR(15)` in E.164 format (`+919876543210`) |
| **Enums** | PostgreSQL `CREATE TYPE ... AS ENUM(...)` |

### 5.2 Table Prefix Convention

| Module | Prefix | Key Tables |
|:---|:---|:---|
| auth | `auth_` | `auth_users`, `auth_refresh_tokens`, `auth_otps` |
| user | `user_` | `user_profiles`, `user_kyc_documents`, `user_payout_accounts` |
| property | `prop_` | `prop_properties`, `prop_photos`, `prop_amenities`, `prop_seasonal_pricing`, `prop_house_rules` |
| search | `search_` | Primarily uses materialized views over `prop_` and `book_` tables; `search_autocomplete_cache` |
| booking | `book_` | `book_bookings`, `book_booking_dates`, `book_cancellation_policies` |
| payment | `pay_` | `pay_payment_orders`, `pay_escrow`, `pay_host_payouts`, `pay_gst_invoices`, `pay_ledger` |
| review | `review_` | `review_reviews`, `review_ratings`, `review_aggregates` |
| notification | `notif_` | `notif_notifications`, `notif_sms_logs`, `notif_email_logs` |
| admin | `admin_` | `admin_moderation_logs`, `admin_kyc_reviews` |
| explore | `explore_` | `explore_vehicle_rentals`, `explore_places_of_interest`, `explore_ai_cache` |

### 5.3 Migration Strategy (Flyway)

- **Single migration directory:** `src/main/resources/db/migration/`
- **Naming convention:** `V{version}__{description}.sql`
- Migrations are version-ordered across all modules

```
db/migration/
├── V1__create_auth_tables.sql
├── V2__create_user_tables.sql
├── V3__create_property_tables.sql
├── V4__create_search_views.sql
├── V5__create_booking_tables.sql
├── V6__create_payment_tables.sql
├── V7__create_review_tables.sql
├── V8__create_notification_tables.sql
├── V9__create_admin_tables.sql
├── V10__create_explore_tables.sql
├── V11__add_postgis_extension.sql
├── V12__seed_property_types_enum.sql
└── ...
```

> [!NOTE]
> Even though modules are logically separate, they share one Flyway migration history in the `flyway_schema_history` table. Each migration file is prefixed with the module name in its description for traceability.

### 5.4 Redis Usage

Redis 7 serves as a volatile store for short-lived data. It is **not** the system of record — PostgreSQL is.

| Use Case | Key Pattern | TTL | Module |
|:---|:---|:---|:---|
| OTP Storage | `otp:{phone}` → `{code}` | 5 minutes | auth |
| OTP Rate Limit | `otp_limit:{phone}` → `{count}` | 1 hour (sliding window) | auth |
| Login Rate Limit | `login_limit:{ip}` → `{count}` | 15 minutes | auth |
| Booking Date Lock | `datelock:{propertyId}:{date}` → `{bookingId}` | 10 minutes | booking |
| Search Result Cache | `search:{queryHash}` → `{JSON results}` | 5 minutes | search |
| AI Response Cache | `ai:{hash(question+listingId)}` → `{JSON response}` | 24 hours | explore |
| JWT Blacklist | `jwt_blacklist:{jti}` → `1` | Remaining token lifetime | auth |

### 5.5 AWS S3 Storage

| Bucket | Purpose | Access |
|:---|:---|:---|
| `travellgo-property-photos` | Listing images (up to 20 per listing, max 5MB each, WebP) | Public read (via CloudFront or S3 URL) |
| `travellgo-kyc-documents` | Aadhaar, PAN, GSTIN scans | Private (pre-signed URLs for admin, 15-min expiry) |

**Upload flow:** Frontend → Backend (multipart) → S3 (via AWS SDK) → store S3 key in `prop_photos.s3_key`

---

## 6. Security Architecture

### 6.1 Authentication Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant N as Next.js Frontend
    participant S as Spring Boot Monolith
    participant R as Redis
    participant DB as PostgreSQL

    U->>N: Enter phone +919876543210
    N->>S: POST /api/v1/auth/otp/send
    S->>R: SET otp:+919876543210 "482913" EX 300
    S->>U: SMS via Fast2SMS (DLT compliant)
    U->>N: Enter OTP 482913
    N->>S: POST /api/v1/auth/otp/verify
    S->>R: GET otp:+919876543210
    R-->>S: "482913" (match!)
    S->>R: DEL otp:+919876543210
    S->>DB: Find or create auth_users
    S->>DB: Store hashed refresh token in auth_refresh_tokens
    S-->>N: { accessToken, refreshToken, user }
    N->>N: Store accessToken in memory, refreshToken in httpOnly cookie
```

### 6.2 JWT Strategy

| Token | Lifetime | Algorithm | Storage | Contains |
|:---|:---|:---|:---|:---|
| Access Token | 15 minutes | HS256 | Frontend memory (Zustand) | `sub` (userId), `role` (GUEST/HOST/ADMIN), `jti`, `iat`, `exp` |
| Refresh Token | 7 days | HS256 | httpOnly secure cookie + hashed in DB | `sub` (userId), `jti`, `iat`, `exp` |

**Token refresh flow:** When the access token expires, the frontend sends the refresh token to `POST /api/v1/auth/token/refresh`. The backend validates it against the hashed copy in `auth_refresh_tokens`, issues a new access + refresh pair, and invalidates the old refresh token (rotation).

### 6.3 Authorization

```java
// Spring Security — role-based access on controllers
@RestController
@RequestMapping("/api/v1/properties")
@RequiredArgsConstructor
public class PropertyController {

    @PostMapping
    @PreAuthorize("hasRole('HOST')")
    public ResponseEntity<PropertyResponse> createListing(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreatePropertyRequest request) {
        // Only verified hosts can create listings
    }

    @GetMapping("/{id}")
    public ResponseEntity<PropertyResponse> getProperty(@PathVariable UUID id) {
        // Public — no auth required
    }
}
```

**Roles:** `GUEST` (default), `HOST` (after KYC approval), `ADMIN` (manually assigned).

### 6.4 Security Configuration

| Aspect | Implementation |
|:---|:---|
| **Filter Chain** | Single Spring Security `SecurityFilterChain` bean in the monolith |
| **No API Gateway** | The monolith IS the API server; no separate gateway needed |
| **CORS** | Configured for `http://localhost:3000` (dev) and production frontend domain |
| **CSRF** | Disabled for stateless REST API (JWT-based) |
| **Rate Limiting** | Custom `HandlerInterceptor` backed by Redis sliding window counters |
| **Input Validation** | Jakarta Bean Validation (`@Valid`) + custom validators for Indian formats |
| **SQL Injection** | Spring Data JPA parameterized queries (never raw string concatenation) |
| **XSS** | Response Content-Type `application/json`; frontend sanitizes rendered HTML |

### 6.5 Indian-Specific Validations

```java
// Custom validators for Indian data formats
public class IndianValidators {
    // Phone: +91 followed by 10 digits starting with 6-9
    public static final Pattern PHONE = Pattern.compile("^\\+91[6-9]\\d{9}$");

    // PAN: 5 uppercase letters, 4 digits, 1 uppercase letter (4th char 'P' for individual)
    public static final Pattern PAN = Pattern.compile("^[A-Z]{3}P[A-Z]\\d{4}[A-Z]$");

    // GSTIN: 15-char alphanumeric
    public static final Pattern GSTIN = Pattern.compile("^\\d{2}[A-Z]{5}\\d{4}[A-Z]\\d[Z][A-Z\\d]$");

    // IFSC: 4 letters, 0, 6 alphanumeric
    public static final Pattern IFSC = Pattern.compile("^[A-Z]{4}0[A-Z0-9]{6}$");

    // UPI VPA: username@bankhandle
    public static final Pattern UPI_VPA = Pattern.compile("^[a-zA-Z0-9.\\-_]+@[a-zA-Z]+$");

    // Aadhaar: Store only last 4 digits (UIDAI compliance)
    public static String maskAadhaar(String aadhaar) {
        return "XXXX-XXXX-" + aadhaar.substring(8);
    }
}
```

---

## 7. AI Integration Architecture

TravellGo integrates Google Gemini API directly from the Spring Boot monolith via **Spring WebClient** (reactive, non-blocking HTTP client). No separate Python microservice is needed.

### 7.1 AI Features

| Feature | Input | Gemini Usage | Module |
|:---|:---|:---|:---|
| **Property Q&A Chatbot** | Guest asks "Is there parking?" for a listing | Fetch property data from DB → inject as context → Gemini answers | explore |
| **Nearby Place Guide** | Guest views a property in Jaipur | Fetch `explore_places_of_interest` near property → Gemini enriches with descriptions, tips | explore |
| **Route Guidance** | Guest asks "How to reach Amber Fort from this homestay?" | Property coordinates + destination → Gemini generates directions | explore |
| **Host Description Generator** | Host fills property details form | Property details → Gemini generates compelling listing text | property |

### 7.2 Architecture

```mermaid
flowchart LR
    subgraph MONOLITH["Spring Boot Monolith"]
        CTRL["ExploreController"]
        SVC["ExploreService"]
        AI["GeminiAiClient\n(Spring WebClient)"]
        CACHE["Redis Cache\n24h TTL"]
        DB["PostgreSQL\nprop_properties\nexplore_places_of_interest"]
    end

    GEMINI["Google Gemini API\ngenerativelanguage.googleapis.com"]

    CTRL --> SVC
    SVC -->|1. Fetch property data| DB
    SVC -->|2. Check cache| CACHE
    SVC -->|3. If cache miss| AI
    AI -->|4. POST /v1/models/gemini-pro:generateContent| GEMINI
    GEMINI -->|5. AI response| AI
    AI -->|6. Cache response| CACHE
    SVC -->|7. Return enriched response| CTRL
```

### 7.3 RAG-Lite Pattern (Property Q&A)

```java
@Service
@RequiredArgsConstructor
public class PropertyQnAService {

    private final PropertyService propertyService;
    private final GeminiAiClient geminiClient;
    private final RedisTemplate<String, String> redisTemplate;

    public String answerQuestion(UUID propertyId, String question) {
        // 1. Check cache
        String cacheKey = "ai:" + hash(question + propertyId);
        String cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached != null) return cached;

        // 2. Fetch property context from DB
        PropertyResponse property = propertyService.getPropertyById(propertyId);

        // 3. Build prompt with context (RAG-lite — no vector DB needed)
        String prompt = """
            You are a helpful assistant for TravellGo, an Indian accommodation platform.
            Answer the guest's question based ONLY on the property information below.
            If the answer isn't in the data, say "This information isn't available for this listing."

            Property: %s
            Location: %s, %s
            Type: %s
            Amenities: %s
            House Rules: %s
            Price: ₹%s/night

            Guest Question: %s
            """.formatted(
                property.getTitle(), property.getCity(), property.getState(),
                property.getType(), property.getAmenities(), property.getHouseRules(),
                property.getPricePerNightPaise() / 100, question
            );

        // 4. Call Gemini
        String answer = geminiClient.generate(prompt);

        // 5. Cache for 24 hours
        redisTemplate.opsForValue().set(cacheKey, answer, Duration.ofHours(24));

        return answer;
    }
}
```

### 7.4 Cost & Resilience

| Concern | Strategy |
|:---|:---|
| **Cost Saving** | Cache all AI responses in Redis (key: `ai:{hash}`, TTL: 24 hours). Identical questions for the same listing return cached results. |
| **Rate Limiting** | Limit AI requests per user: 20 questions/hour (tracked in Redis). |
| **Fallback — API Down** | Return cached response if available. Otherwise, return structured property data without AI enhancement (graceful degradation). |
| **Fallback — Slow Response** | WebClient timeout: 10 seconds. If exceeded, return fallback. |
| **Prompt Injection** | Sanitize user input; instruct Gemini to only answer from provided context. |

---

## 8. Docker Compose Local Setup

The local development environment runs via a single `docker-compose.yml`:

```yaml
# docker-compose.yml
version: "3.9"

services:
  # ─── PostgreSQL 16 with PostGIS ───
  postgres:
    image: postgis/postgis:16-3.4
    container_name: travellgo-db
    environment:
      POSTGRES_DB: travellgo_db
      POSTGRES_USER: travellgo
      POSTGRES_PASSWORD: travellgo_dev_2024
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U travellgo -d travellgo_db"]
      interval: 10s
      retries: 5

  # ─── Redis 7 ───
  redis:
    image: redis:7-alpine
    container_name: travellgo-redis
    ports:
      - "6379:6379"
    command: redis-server --maxmemory 128mb --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      retries: 5

  # ─── MinIO (S3-compatible local storage) ───
  minio:
    image: minio/minio:latest
    container_name: travellgo-s3
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin123
    ports:
      - "9000:9000"      # S3 API
      - "9001:9001"      # MinIO Console
    volumes:
      - miniodata:/data
    command: server /data --console-address ":9001"

  # ─── Spring Boot Application ───
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: travellgo-app
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      minio:
        condition: service_started
    environment:
      SPRING_PROFILES_ACTIVE: dev
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/travellgo_db
      SPRING_DATASOURCE_USERNAME: travellgo
      SPRING_DATASOURCE_PASSWORD: travellgo_dev_2024
      SPRING_DATA_REDIS_HOST: redis
      SPRING_DATA_REDIS_PORT: 6379
      AWS_S3_ENDPOINT: http://minio:9000
      AWS_ACCESS_KEY: minioadmin
      AWS_SECRET_KEY: minioadmin123
    ports:
      - "8080:8080"

volumes:
  pgdata:
  miniodata:
```

> [!TIP]
> **Next.js runs separately** — not in Docker Compose. Start it with `cd frontend && npm run dev` on port 3000. This gives you hot reload during development. In production, Next.js is deployed to Vercel independently.

### Local Development Startup

```bash
# 1. Start infrastructure
docker compose up -d postgres redis minio

# 2. Start Spring Boot (from IDE or CLI)
cd backend
./mvnw spring-boot:run -pl app -Dspring-boot.run.profiles=dev

# 3. Start Next.js (separate terminal)
cd frontend
npm install
npm run dev
```

**Access Points:**
| Service | URL |
|:---|:---|
| Spring Boot API | `http://localhost:8080` |
| Swagger UI | `http://localhost:8080/swagger-ui.html` |
| Next.js Frontend | `http://localhost:3000` |
| MinIO Console | `http://localhost:9001` |
| PostgreSQL | `localhost:5432` (user: `travellgo`, db: `travellgo_db`) |
| Redis | `localhost:6379` |

---

## 9. Deployment Architecture

### 9.1 Production Topology

```mermaid
flowchart LR
    subgraph USERS["Users"]
        GUEST["Guests\n(Mobile/Desktop)"]
        HOST["Hosts"]
        ADMN["Admins"]
    end

    subgraph CDN["CDN / Edge"]
        VERCEL["Vercel\nNext.js 15 Frontend\n(ISR + SSR)"]
    end

    subgraph BACKEND["Backend Hosting"]
        RAILWAY["Railway.app / Render.com\nSpring Boot 3.4\nSingle Docker Container"]
    end

    subgraph MANAGED["Managed Services"]
        NEON["Neon.tech / Supabase\nPostgreSQL 16 + PostGIS"]
        UPSTASH["Upstash\nRedis 7"]
        AWSS3["AWS S3\nProperty Photos\nKYC Documents"]
    end

    subgraph EXT["External APIs"]
        RP["Razorpay"]
        GM["Google Gemini"]
        SMS["Fast2SMS"]
    end

    GUEST --> VERCEL
    HOST --> VERCEL
    ADMN --> VERCEL
    VERCEL -->|REST API| RAILWAY
    RAILWAY --> NEON
    RAILWAY --> UPSTASH
    RAILWAY --> AWSS3
    RAILWAY --> RP
    RAILWAY --> GM
    RAILWAY --> SMS
```

### 9.2 Service Selection & Cost

| Component | Service | Tier | Estimated Cost |
|:---|:---|:---|:---|
| **Frontend** | Vercel | Free (Hobby) | ₹0/month |
| **Backend** | Railway.app | Starter ($5/month) | ~₹400/month |
| **PostgreSQL** | Neon.tech | Free (0.5GB) → Pro | ₹0–₹1,500/month |
| **Redis** | Upstash | Free (10K cmds/day) | ₹0/month |
| **Object Storage** | AWS S3 | Free tier (5GB) | ₹0–₹500/month |
| **Domain** | .in domain | — | ~₹600/year |
| **SMS** | Fast2SMS | Pay-per-use | ~₹500/month |
| | | **Total MVP** | **₹1,500–₹5,000/month** |

### 9.3 Environment Configuration

```yaml
# application-prod.yml (environment variables injected at deploy time)
spring:
  datasource:
    url: ${DATABASE_URL}
    username: ${DATABASE_USERNAME}
    password: ${DATABASE_PASSWORD}
  data:
    redis:
      url: ${REDIS_URL}
  flyway:
    enabled: true

app:
  jwt:
    secret: ${JWT_SECRET}
    access-expiry: 15m
    refresh-expiry: 7d
  razorpay:
    key-id: ${RAZORPAY_KEY_ID}
    key-secret: ${RAZORPAY_KEY_SECRET}
  gemini:
    api-key: ${GEMINI_API_KEY}
  fast2sms:
    api-key: ${FAST2SMS_API_KEY}
    sender-id: ${FAST2SMS_SENDER_ID}
  s3:
    bucket-photos: travellgo-property-photos
    bucket-kyc: travellgo-kyc-documents
    region: ap-south-1
```

---

## 10. Future Microservices Extraction Path

The modular monolith is designed for **eventual extraction**. Each module has clean service interfaces, its own table prefix, and event-driven boundaries — making it straightforward to extract into a standalone service when scaling demands it.

### Extraction Priority & Rationale

```mermaid
flowchart LR
    subgraph PHASE1["Phase 1 — High Priority"]
        P1["payment\n(PCI compliance,\nindependent scaling)"]
    end

    subgraph PHASE2["Phase 2 — Medium Priority"]
        P2["search\n(high query load,\nread-heavy)"]
        P3["notification\n(async worker,\nindependent scaling)"]
    end

    subgraph PHASE3["Phase 3 — As Needed"]
        P4["explore\n(AI load growth,\nGPU if needed)"]
        P5["review\n(read-heavy,\nseparate cache)"]
    end

    P1 --> P2
    P2 --> P4
    P1 --> P3
    P3 --> P5
```

### Step-by-Step Extraction Guide

#### Step 1: Extract `payment` Module (First Priority)

**Why first?** PCI-DSS compliance benefits from isolation; payment processing has different scaling needs; financial data benefits from its own database.

| Step | Action |
|:---|:---|
| 1 | Copy `com.travellgo.payment` to a new Spring Boot project `travellgo-payment-service` |
| 2 | Migrate `pay_*` tables to a dedicated PostgreSQL database |
| 3 | Replace `BookingService` direct injection with HTTP/gRPC calls to the monolith |
| 4 | Replace `ApplicationEventPublisher` with RabbitMQ/Kafka for `PaymentConfirmedEvent` and `RefundCompletedEvent` |
| 5 | Add Razorpay webhook endpoint directly to the payment service |
| 6 | Update monolith: replace `PaymentService` injection with an HTTP client wrapper |

#### Step 2: Extract `search` Module

**Why?** Search is read-heavy and benefits from independent scaling (read replicas, Elasticsearch addition).

| Step | Action |
|:---|:---|
| 1 | Copy `com.travellgo.search` to `travellgo-search-service` |
| 2 | Add Elasticsearch alongside PostgreSQL for full-text and geo search |
| 3 | Replace event listeners with message queue consumers for `ListingApprovedEvent`, `ListingUpdatedEvent`, `BookingCreatedEvent` |
| 4 | Expose search API as a standalone REST service |

#### Step 3: Extract `notification` Module

**Why?** Notifications are purely async side effects — a natural fit for a worker service.

| Step | Action |
|:---|:---|
| 1 | Copy `com.travellgo.notification` to `travellgo-notification-worker` |
| 2 | Replace `@TransactionalEventListener` with message queue consumers |
| 3 | Add retry logic and dead-letter queues for failed SMS/email delivery |

#### Step 4: Extract `explore` Module

**Why?** AI workloads may need GPU instances or separate scaling.

| Step | Action |
|:---|:---|
| 1 | Copy `com.travellgo.explore` to `travellgo-explore-service` |
| 2 | Optionally add a Python sidecar for ML models if needed |
| 3 | Replace `PropertyService` injection with HTTP calls |
| 4 | Dedicated Redis instance for AI response caching |

> [!WARNING]
> **Do NOT extract prematurely.** The modular monolith is the right architecture for MVP and early growth (up to ~100K bookings/month). Extract only when you have concrete evidence of a scaling bottleneck, compliance requirement, or team-scaling need.

---

## 11. Failure Scenarios & Recovery

### Failure Matrix

| Component Down | Impact | Blast Radius | Detection | Recovery Strategy |
|:---|:---|:---|:---|:---|
| **PostgreSQL** | Entire application fails — all reads/writes stop | 🔴 Total | Health check endpoint returns 503 | Docker auto-restart policy; managed DB (Neon/Supabase) has automatic failover. Data safe (WAL + replication). |
| **Redis** | OTP verification fails; booking date locks unavailable; search cache misses; AI responses uncached | 🟡 Partial (degraded) | Redis health check in Spring Actuator | Circuit breaker pattern: fall back to DB-based OTP, skip date locks (rely on DB unique constraints), serve uncached results. App stays functional. |
| **AWS S3** | Photo uploads fail; KYC document viewing unavailable | 🟡 Partial | S3 SDK exceptions caught | Retry with exponential backoff (3 attempts, 1s/2s/4s). Existing photos served via CDN cache. Upload queue with retry on recovery. |
| **Google Gemini API** | AI features unavailable: no chatbot, no place guide, no route suggestions | 🟢 Minor | WebClient timeout / HTTP 5xx | Return cached AI response if available (Redis, 24h TTL). Otherwise, return raw structured data from DB without AI enrichment. User still gets useful info. |
| **Razorpay API** | New payments cannot be processed | 🟡 Partial | Razorpay SDK exceptions | Booking stays in `AWAITING_PAYMENT` state. User can retry payment on the booking page. Razorpay webhook will confirm if payment eventually succeeds. No data loss. |
| **Fast2SMS** | SMS notifications not delivered (OTP, booking confirmation) | 🟡 Partial | SMS API error response | Log failed SMS for retry. For OTP: show error asking user to retry in 60 seconds. For non-OTP SMS: queue and retry on cron (every 5 min). |
| **Network / DNS** | External API calls fail | 🟡 Partial | Connection timeout exceptions | All external calls wrapped in try-catch with fallback. Core booking/listing flows work without external APIs. |

### Resilience Patterns Used

```mermaid
flowchart TD
    subgraph PATTERNS["Resilience Patterns in TravellGo"]
        A["Retry with Backoff\n(S3 uploads, SMS delivery)"]
        B["Circuit Breaker\n(Redis fallback to DB)"]
        C["Timeout\n(Gemini API: 10s max)"]
        D["Graceful Degradation\n(AI features → raw data)"]
        E["Idempotency Keys\n(Payment creation, webhooks)"]
        F["Health Checks\n(Spring Actuator /health)"]
    end
```

| Pattern | Where Applied | Implementation |
|:---|:---|:---|
| **Retry with Exponential Backoff** | S3 uploads, SMS delivery | Spring Retry (`@Retryable`, max 3 attempts, backoff 1s → 2s → 4s) |
| **Circuit Breaker** | Redis operations | Resilience4j `@CircuitBreaker` — when Redis fails 5 times in 60s, circuit opens, falls back to DB |
| **Timeout** | Gemini API, Razorpay API | WebClient `.timeout(Duration.ofSeconds(10))` |
| **Graceful Degradation** | AI features | If AI fails, return structured data from PostgreSQL without enrichment |
| **Idempotency** | Payment creation, Razorpay webhooks | Idempotency key stored in `pay_payment_orders.idempotency_key` (UNIQUE constraint) |
| **Health Checks** | All components | Spring Actuator `/actuator/health` with custom health indicators for Redis, S3, DB |
| **Dead Letter Logging** | Failed notifications | Log to `notif_sms_logs` with `status = FAILED` for manual retry or cron-based retry |

### Health Check Endpoint

```json
// GET /actuator/health
{
  "status": "UP",
  "components": {
    "db": { "status": "UP", "details": { "database": "PostgreSQL", "validationQuery": "isValid()" } },
    "redis": { "status": "UP", "details": { "version": "7.2.4" } },
    "s3": { "status": "UP" },
    "diskSpace": { "status": "UP" }
  }
}
```

---

## Appendix: Quick Reference

### API Base URL

```
http://localhost:8080/api/v1/
```

### Key API Endpoints by Module

| Module | Endpoint Pattern | Example |
|:---|:---|:---|
| auth | `/api/v1/auth/**` | `POST /api/v1/auth/otp/send` |
| user | `/api/v1/users/**` | `GET /api/v1/users/me/profile` |
| property | `/api/v1/properties/**` | `POST /api/v1/properties` |
| search | `/api/v1/search/**` | `GET /api/v1/search?city=Jaipur&checkIn=2025-03-15` |
| booking | `/api/v1/bookings/**` | `POST /api/v1/bookings` |
| payment | `/api/v1/payments/**` | `POST /api/v1/payments/orders` |
| review | `/api/v1/reviews/**` | `POST /api/v1/reviews` |
| notification | `/api/v1/notifications/**` | `GET /api/v1/notifications?unread=true` |
| admin | `/api/v1/admin/**` | `GET /api/v1/admin/kyc/pending` |
| explore | `/api/v1/explore/**` | `GET /api/v1/explore/nearby?propertyId={id}` |

### Indian Property Types (Enum)

```
HOMESTAY, HAVELI, HOUSEBOAT, FARMHOUSE, VILLA,
TEA_ESTATE_COTTAGE, TREEHOUSE, APARTMENT, BUNGALOW
```

### GST Rules

| Tariff per Night | GST Rate |
|:---|:---|
| ≤ ₹7,500 (≤ 750000 paise) | 12% |
| > ₹7,500 (> 750000 paise) | 18% |

### TDS on Host Payouts

- **1% TDS** deducted under Section 194-O on e-commerce host payouts
- TDS certificate generated quarterly

---

*Last updated: 2025 · TravellGo Engineering*
