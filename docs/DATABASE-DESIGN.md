# TravellGo — Database Design

> Single PostgreSQL 16 database powering a 10-module Modular Monolith for the Indian accommodation and travel marketplace.

---

## Table of Contents

1. [Database Architecture Overview](#1-database-architecture-overview)
2. [Data Type Conventions](#2-data-type-conventions)
3. [Auth Module Tables (`auth_`)](#3-auth-module-tables-auth_)
4. [User Module Tables (`user_`)](#4-user-module-tables-user_)
5. [Property Module Tables (`prop_`)](#5-property-module-tables-prop_)
6. [Search Module Tables (`search_`)](#6-search-module-tables-search_)
7. [Booking Module Tables (`book_`)](#7-booking-module-tables-book_)
8. [Payment Module Tables (`pay_`)](#8-payment-module-tables-pay_)
9. [Review Module Tables (`review_`)](#9-review-module-tables-review_)
10. [Notification Module Tables (`notif_`)](#10-notification-module-tables-notif_)
11. [Explore Module Tables (`explore_`)](#11-explore-module-tables-explore_)
12. [Admin Module Tables (`admin_`)](#12-admin-module-tables-admin_)
13. [Flyway Migration Strategy](#13-flyway-migration-strategy)
14. [Cross-Module FK Relationship Map](#14-cross-module-fk-relationship-map)

---

## 1. Database Architecture Overview

TravellGo runs on a **single PostgreSQL 16 database** named `travellgo_db`. Every module's tables live side-by-side in the `public` schema, distinguished by a module-specific table-name prefix. This is a deliberate architectural choice — the shared database gives us **real ACID transactions across modules**, **referential integrity via foreign keys**, and **zero data-sync lag**, which are impossible in a distributed microservice setup.

### Key Design Decisions

| Decision | Choice | Rationale |
|:---|:---|:---|
| Database count | **1** (`travellgo_db`) | Monolith — single deployable, single DB |
| Schema | `public` | Simplicity; prefixes provide logical separation |
| Table naming | `<module>_<entity>` | `auth_users`, `prop_properties`, `book_bookings` |
| Enum naming | `<module>_<enum_name>` | `auth_user_role`, `prop_property_type` |
| Cross-module FKs | ✅ Allowed | Advantage of monolith — enforced referential integrity |
| Migrations | Flyway, single `db/migration/` dir | One linear version history |
| Extensions | PostGIS, pgcrypto, pg_trgm | Geo search, encryption, fuzzy text matching |

### Required Extensions

```sql
-- Geo-spatial search (property & explore location queries)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Encryption helper (AES-256-GCM for sensitive fields like bank account numbers)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigram-based fuzzy text matching (location autocomplete)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### Module Prefix Map

| Module | Table Prefix | Example Tables |
|:---|:---|:---|
| Auth | `auth_` | `auth_users`, `auth_refresh_tokens`, `auth_otp_verifications` |
| User | `user_` | `user_profiles`, `user_host_verifications`, `user_payout_accounts` |
| Property | `prop_` | `prop_properties`, `prop_pricing`, `prop_amenities`, `prop_media` |
| Search | `search_` | `search_availability_calendar`, `search_location_autocomplete` |
| Booking | `book_` | `book_bookings`, `book_status_history` |
| Payment | `pay_` | `pay_payment_orders`, `pay_escrow_holds`, `pay_host_payouts` |
| Review | `review_` | `review_reviews`, `review_category_ratings`, `review_windows` |
| Notification | `notif_` | `notif_templates`, `notif_logs`, `notif_user_preferences` |
| Explore | `explore_` | `explore_rental_providers`, `explore_places_of_interest` |
| Admin | `admin_` | `admin_audit_logs` |

### Entity-Relationship Diagram (Cross-Module)

```mermaid
erDiagram
    auth_users {
        UUID id PK
        VARCHAR phone_number UK
        VARCHAR email UK
        auth_user_role role
    }

    user_profiles {
        UUID user_id PK "FK → auth_users"
        VARCHAR full_name
        VARCHAR city
        VARCHAR state
    }

    user_host_verifications {
        UUID id PK
        UUID user_id "FK → auth_users"
        user_verification_status verification_status
    }

    user_payout_accounts {
        UUID id PK
        UUID user_id "FK → auth_users"
        user_account_type account_type
    }

    prop_properties {
        UUID id PK
        UUID host_user_id "FK → auth_users"
        prop_property_type property_type
        prop_listing_status status
        GEOMETRY location
    }

    prop_pricing {
        UUID id PK
        UUID property_id "FK → prop_properties"
        BIGINT base_price_paise
    }

    search_availability_calendar {
        UUID id PK
        UUID property_id "FK → prop_properties"
        DATE calendar_date
        BOOLEAN is_available
    }

    book_bookings {
        UUID id PK
        VARCHAR booking_code UK
        UUID property_id "FK → prop_properties"
        UUID guest_user_id "FK → auth_users"
        UUID host_user_id "FK → auth_users"
        book_booking_status status
        BIGINT total_amount_paise
    }

    pay_payment_orders {
        UUID id PK
        UUID booking_id "FK → book_bookings"
        VARCHAR razorpay_order_id
        pay_payment_status status
    }

    pay_host_payouts {
        UUID id PK
        UUID host_user_id "FK → auth_users"
        UUID booking_id "FK → book_bookings"
        UUID payout_account_id "FK → user_payout_accounts"
        pay_payout_status status
    }

    review_reviews {
        UUID id PK
        UUID booking_id "FK → book_bookings"
        UUID property_id "FK → prop_properties"
        UUID reviewer_user_id "FK → auth_users"
        INT overall_rating
    }

    review_property_aggregates {
        UUID property_id PK "FK → prop_properties"
        DECIMAL average_overall
        INT total_reviews
    }

    notif_logs {
        UUID id PK
        UUID user_id "FK → auth_users"
        notif_status status
    }

    explore_rental_providers {
        UUID id PK
        explore_vehicle_type vehicle_type
        GEOMETRY location
    }

    admin_audit_logs {
        UUID id PK
        UUID admin_user_id "FK → auth_users"
        VARCHAR action
    }

    auth_users ||--o| user_profiles : "has profile"
    auth_users ||--o| user_host_verifications : "KYC"
    auth_users ||--o{ user_payout_accounts : "payout accounts"
    auth_users ||--o{ prop_properties : "hosts"
    auth_users ||--o{ book_bookings : "books as guest"
    auth_users ||--o{ notif_logs : "receives"
    auth_users ||--o{ admin_audit_logs : "performs"

    prop_properties ||--|| prop_pricing : "pricing"
    prop_properties ||--o{ search_availability_calendar : "calendar"
    prop_properties ||--o{ book_bookings : "reservations"
    prop_properties ||--o{ review_reviews : "reviews"
    prop_properties ||--|| review_property_aggregates : "rating aggregate"

    book_bookings ||--o{ pay_payment_orders : "payments"
    book_bookings ||--o| pay_host_payouts : "host payout"
    book_bookings ||--o{ review_reviews : "reviews"

    pay_host_payouts }o--|| user_payout_accounts : "paid to"
```

---

## 2. Data Type Conventions

Every column in TravellGo follows strict type conventions to ensure consistency across all 10 modules.

| Concept | PostgreSQL Type | Java Type | Convention / Notes |
|:---|:---|:---|:---|
| Primary Key | `UUID` | `java.util.UUID` | `DEFAULT gen_random_uuid()` — no sequential IDs |
| Money | `BIGINT` | `Long` | **Paise** (₹1 = 100 paise). ₹4,500/night = `450000` |
| Timestamp | `TIMESTAMPTZ` | `java.time.Instant` | Always UTC. Display converts to IST (`Asia/Kolkata`) |
| Date (no time) | `DATE` | `java.time.LocalDate` | Check-in/check-out, calendar dates |
| Time (no date) | `TIME` | `java.time.LocalTime` | Check-in/check-out times (`14:00`, `11:00`) |
| Phone | `VARCHAR(15)` | `String` | E.164: `+919876543210`. Regex: `^\+91[6-9]\d{9}$` |
| Email | `VARCHAR(255)` | `String` | Always stored lowercase. Validated on write |
| Enum | `CREATE TYPE ... AS ENUM` | Java `enum` | Named `<module>_<enum_name>`. Example: `auth_user_role` |
| Geo-spatial | `GEOMETRY(Point, 4326)` | `org.locationtech.jts.geom.Point` | PostGIS WGS84. Indexed with GiST |
| Latitude | `DECIMAL(9,6)` | `BigDecimal` | Redundant copy of geometry for simple reads |
| Longitude | `DECIMAL(9,6)` | `BigDecimal` | Same as above |
| Encrypted | `VARCHAR(500)` | `String` | AES-256-GCM via application-level encryption (pgcrypto helper) |
| JSON / Flexible | `JSONB` | `Map<String, Object>` or `String` | Gateway responses, audit old/new values |
| Boolean | `BOOLEAN` | `boolean` | `DEFAULT false` unless semantically true |
| Short Code | `VARCHAR(12)` | `String` | Booking codes: `TG-XXXXXXXX` |
| Pincode | `VARCHAR(6)` | `String` | Indian PIN: 6 digits |
| PAN | `VARCHAR(10)` | `String` | `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` |
| GSTIN | `VARCHAR(15)` | `String` | Optional for individual hosts |
| IFSC | `VARCHAR(11)` | `String` | `^[A-Z]{4}0[A-Z0-9]{6}$` |
| UPI VPA | `VARCHAR(100)` | `String` | `username@bankhandle` |
| Serial | `SERIAL` / `INT GENERATED` | `Integer` | Only for non-domain tables (autocomplete, ordering) |

### Money Display Convention

```
Database (paise)    →    Display (INR)
─────────────────────────────────────
450000              →    ₹4,500.00
75001               →    ₹750.01
10000000            →    ₹1,00,000.00  (Indian numbering)
```

> [!IMPORTANT]
> **All monetary values are stored as `BIGINT` in paise.** Never use `DECIMAL` or `FLOAT` for money. The application layer converts to display format with Indian comma grouping (`₹1,25,000`).

### Timestamp Convention

```
Database (UTC)                    →    Display (IST)
──────────────────────────────────────────────────────
2025-01-15T08:30:00Z              →    15 Jan 2025, 2:00 PM IST
2025-03-22T18:45:00Z              →    23 Mar 2025, 12:15 AM IST
```

### Base Entity (Java)

All entities extend a common `BaseEntity` for audit columns:

```java
@MappedSuperclass
public abstract class BaseEntity {

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
```

---

## 3. Auth Module Tables (`auth_`)

The auth module handles registration, login, JWT lifecycle, and OTP verification.

### Enums

```sql
CREATE TYPE auth_user_role AS ENUM ('GUEST', 'HOST', 'ADMIN');
```

### Table: `auth_users`

The central identity table. Every user in the system has exactly one row here.

```sql
CREATE TABLE auth_users (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number    VARCHAR(15)     UNIQUE NOT NULL,
    email           VARCHAR(255)    UNIQUE,
    password_hash   VARCHAR(255),
    role            auth_user_role  NOT NULL DEFAULT 'GUEST',
    is_verified     BOOLEAN         NOT NULL DEFAULT false,
    is_active       BOOLEAN         NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Indian phone number validation
    CONSTRAINT chk_auth_users_phone
        CHECK (phone_number ~ '^\+91[6-9]\d{9}$'),

    -- Email must be lowercase
    CONSTRAINT chk_auth_users_email_lower
        CHECK (email = LOWER(email))
);

COMMENT ON TABLE auth_users IS 'Central identity table — one row per registered user';
COMMENT ON COLUMN auth_users.phone_number IS 'E.164 format: +919876543210';
COMMENT ON COLUMN auth_users.password_hash IS 'BCrypt hash. NULL for OTP-only users';
COMMENT ON COLUMN auth_users.is_verified IS 'Phone verified via OTP';
```

### Table: `auth_refresh_tokens`

Stores hashed refresh tokens for JWT rotation. Each device gets its own token.

```sql
CREATE TABLE auth_refresh_tokens (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID            NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255)    NOT NULL,
    device_info     VARCHAR(255),
    expires_at      TIMESTAMPTZ     NOT NULL,
    is_revoked      BOOLEAN         NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_refresh_tokens_expiry
        CHECK (expires_at > created_at)
);

COMMENT ON TABLE auth_refresh_tokens IS 'Hashed refresh tokens — one per device session';
COMMENT ON COLUMN auth_refresh_tokens.token_hash IS 'SHA-256 hash of the actual token';
COMMENT ON COLUMN auth_refresh_tokens.device_info IS 'User-Agent or device identifier';
```

### Table: `auth_otp_verifications`

Rate-limited OTP verification tracking.

```sql
CREATE TABLE auth_otp_verifications (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number    VARCHAR(15)     NOT NULL,
    otp_hash        VARCHAR(255)    NOT NULL,
    expires_at      TIMESTAMPTZ     NOT NULL,
    is_used         BOOLEAN         NOT NULL DEFAULT false,
    attempt_count   INT             NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_otp_phone
        CHECK (phone_number ~ '^\+91[6-9]\d{9}$'),

    CONSTRAINT chk_auth_otp_max_attempts
        CHECK (attempt_count <= 5)
);

COMMENT ON TABLE auth_otp_verifications IS 'OTP records with brute-force protection (max 5 attempts)';
COMMENT ON COLUMN auth_otp_verifications.otp_hash IS 'SHA-256 hash of the 6-digit OTP';
```

### Auth Module Indexes

```sql
-- Primary lookup: find user by phone (login flow)
CREATE INDEX idx_auth_users_phone ON auth_users (phone_number);

-- Email lookup (alternative login)
CREATE INDEX idx_auth_users_email ON auth_users (email) WHERE email IS NOT NULL;

-- Active sessions for a user
CREATE INDEX idx_auth_refresh_tokens_user_active
    ON auth_refresh_tokens (user_id)
    WHERE is_revoked = false;

-- Token lookup during refresh
CREATE INDEX idx_auth_refresh_tokens_hash
    ON auth_refresh_tokens (token_hash)
    WHERE is_revoked = false;

-- Cleanup expired tokens (scheduled job)
CREATE INDEX idx_auth_refresh_tokens_expires
    ON auth_refresh_tokens (expires_at)
    WHERE is_revoked = false;

-- OTP lookup by phone (most recent first)
CREATE INDEX idx_auth_otp_phone_created
    ON auth_otp_verifications (phone_number, created_at DESC);

-- Cleanup expired OTPs
CREATE INDEX idx_auth_otp_expires
    ON auth_otp_verifications (expires_at)
    WHERE is_used = false;
```

---

## 4. User Module Tables (`user_`)

The user module manages profiles, host KYC verification (Aadhaar/PAN/GSTIN), and payout bank/UPI accounts.

### Enums

```sql
CREATE TYPE user_verification_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED');
CREATE TYPE user_account_type AS ENUM ('BANK', 'UPI');
```

### Table: `user_profiles`

One-to-one with `auth_users`. Created automatically on registration with defaults.

```sql
CREATE TABLE user_profiles (
    user_id             UUID            PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
    full_name           VARCHAR(100)    NOT NULL,
    display_name        VARCHAR(50),
    avatar_url          VARCHAR(500),
    bio                 TEXT,
    date_of_birth       DATE,
    gender              VARCHAR(20),
    preferred_language  VARCHAR(5)      NOT NULL DEFAULT 'en',
    address_line        VARCHAR(255),
    city                VARCHAR(100),
    state               VARCHAR(100),
    pincode             VARCHAR(6),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Indian pincode validation
    CONSTRAINT chk_user_profiles_pincode
        CHECK (pincode IS NULL OR pincode ~ '^\d{6}$'),

    -- Minimum age 18
    CONSTRAINT chk_user_profiles_dob
        CHECK (date_of_birth IS NULL OR date_of_birth <= CURRENT_DATE - INTERVAL '18 years')
);

COMMENT ON TABLE user_profiles IS 'User profile data — one-to-one with auth_users';
COMMENT ON COLUMN user_profiles.preferred_language IS 'ISO 639-1 code: en, hi, ta, te, bn, etc.';
```

### Table: `user_host_verifications`

KYC data for hosts. Aadhaar is stored masked (last 4 digits only) per UIDAI compliance.

```sql
CREATE TABLE user_host_verifications (
    id                      UUID                        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID                        NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    aadhaar_number_masked   VARCHAR(16),
    aadhaar_doc_url         VARCHAR(500),
    pan_number              VARCHAR(10),
    pan_doc_url             VARCHAR(500),
    gstin                   VARCHAR(15),
    verification_status     user_verification_status    NOT NULL DEFAULT 'PENDING',
    admin_notes             TEXT,
    verified_by             UUID                        REFERENCES auth_users(id),
    verified_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),

    -- Only one KYC record per user
    CONSTRAINT uq_user_host_verifications_user UNIQUE (user_id),

    -- PAN format: ABCDE1234F (4th char 'P' for individual)
    CONSTRAINT chk_user_host_pan
        CHECK (pan_number IS NULL OR pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),

    -- GSTIN format: 22ABCDE1234F1Z5
    CONSTRAINT chk_user_host_gstin
        CHECK (gstin IS NULL OR gstin ~ '^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z0-9]$'),

    -- Aadhaar masked: XXXX-XXXX-1234
    CONSTRAINT chk_user_host_aadhaar_masked
        CHECK (aadhaar_number_masked IS NULL OR aadhaar_number_masked ~ '^XXXX-XXXX-\d{4}$')
);

COMMENT ON TABLE user_host_verifications IS 'Host KYC — Aadhaar (masked), PAN, GSTIN';
COMMENT ON COLUMN user_host_verifications.aadhaar_number_masked IS 'Only last 4 digits stored (UIDAI compliance): XXXX-XXXX-1234';
COMMENT ON COLUMN user_host_verifications.verified_by IS 'Admin user who approved/rejected';
```

### Table: `user_payout_accounts`

Bank or UPI accounts where hosts receive payouts. Bank account numbers are encrypted at rest.

```sql
CREATE TABLE user_payout_accounts (
    id                          UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID                NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    account_type                user_account_type   NOT NULL,
    bank_name                   VARCHAR(100),
    account_number_encrypted    VARCHAR(500),
    ifsc_code                   VARCHAR(11),
    account_holder_name         VARCHAR(100),
    upi_vpa                     VARCHAR(100),
    is_primary                  BOOLEAN             NOT NULL DEFAULT false,
    is_verified                 BOOLEAN             NOT NULL DEFAULT false,
    created_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    -- IFSC format: SBIN0001234
    CONSTRAINT chk_user_payout_ifsc
        CHECK (ifsc_code IS NULL OR ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),

    -- Bank account requires IFSC + holder name
    CONSTRAINT chk_user_payout_bank_fields
        CHECK (
            account_type != 'BANK'
            OR (account_number_encrypted IS NOT NULL AND ifsc_code IS NOT NULL AND account_holder_name IS NOT NULL)
        ),

    -- UPI account requires VPA
    CONSTRAINT chk_user_payout_upi_fields
        CHECK (
            account_type != 'UPI'
            OR upi_vpa IS NOT NULL
        )
);

COMMENT ON TABLE user_payout_accounts IS 'Host payout destinations — bank or UPI';
COMMENT ON COLUMN user_payout_accounts.account_number_encrypted IS 'AES-256-GCM encrypted. Decrypted only during payout processing';
COMMENT ON COLUMN user_payout_accounts.upi_vpa IS 'UPI Virtual Payment Address: e.g. rahul.sharma@okaxis';
```

### User Module Indexes

```sql
-- Profile lookup by user (1:1, PK covers it, but useful for joins)
-- PK on user_id already serves as the index

-- KYC lookup by status (admin dashboard)
CREATE INDEX idx_user_host_verifications_status
    ON user_host_verifications (verification_status);

-- KYC lookup by user
CREATE INDEX idx_user_host_verifications_user
    ON user_host_verifications (user_id);

-- Payout accounts for a user (host payout flow)
CREATE INDEX idx_user_payout_accounts_user
    ON user_payout_accounts (user_id);

-- Primary payout account
CREATE INDEX idx_user_payout_accounts_primary
    ON user_payout_accounts (user_id)
    WHERE is_primary = true;

-- Profile city/state (for analytics)
CREATE INDEX idx_user_profiles_city_state
    ON user_profiles (city, state);
```

---

## 5. Property Module Tables (`prop_`)

The property module manages accommodation listings, pricing, amenities, house rules, media, and seasonal pricing.

### Enums

```sql
CREATE TYPE prop_property_type AS ENUM (
    'HOMESTAY', 'HAVELI', 'HOUSEBOAT', 'FARMHOUSE', 'VILLA',
    'TEA_ESTATE_COTTAGE', 'TREEHOUSE', 'APARTMENT', 'BUNGALOW'
);

CREATE TYPE prop_listing_status AS ENUM (
    'DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'REJECTED'
);

CREATE TYPE prop_amenity_category AS ENUM ('BASIC', 'STANDOUT', 'SAFETY');

CREATE TYPE prop_rule_type AS ENUM (
    'VEG_ONLY', 'NO_ALCOHOL', 'NO_SMOKING', 'NO_PETS', 'PETS_ALLOWED',
    'NO_PARTIES', 'QUIET_HOURS', 'SHOES_OFF', 'CUSTOM'
);

CREATE TYPE prop_media_type AS ENUM ('IMAGE', 'VIDEO');
```

### Table: `prop_properties`

The main listing table. Each property belongs to one host and has a PostGIS `location` column for geo-spatial search.

```sql
CREATE TABLE prop_properties (
    id                  UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    host_user_id        UUID                NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    title               VARCHAR(100)        NOT NULL,
    description         TEXT,
    property_type       prop_property_type  NOT NULL,
    status              prop_listing_status NOT NULL DEFAULT 'DRAFT',
    latitude            DECIMAL(9,6)        NOT NULL,
    longitude           DECIMAL(9,6)        NOT NULL,
    location            GEOMETRY(Point, 4326) NOT NULL,
    address_line        VARCHAR(255)        NOT NULL,
    city                VARCHAR(100)        NOT NULL,
    district            VARCHAR(100),
    state               VARCHAR(100)        NOT NULL,
    pincode             VARCHAR(6)          NOT NULL,
    country             VARCHAR(50)         NOT NULL DEFAULT 'India',
    max_guests          INT                 NOT NULL DEFAULT 2,
    num_bedrooms        INT                 NOT NULL DEFAULT 1,
    num_beds            INT                 NOT NULL DEFAULT 1,
    num_bathrooms       INT                 NOT NULL DEFAULT 1,
    check_in_time       TIME                NOT NULL DEFAULT '14:00',
    check_out_time      TIME                NOT NULL DEFAULT '11:00',
    is_instant_book     BOOLEAN             NOT NULL DEFAULT false,
    cancellation_policy VARCHAR(20)         NOT NULL DEFAULT 'MODERATE',
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    -- India bounding box (lat: 6° — 37°, lon: 68° — 98°)
    CONSTRAINT chk_prop_properties_latitude
        CHECK (latitude BETWEEN 6.0 AND 37.0),
    CONSTRAINT chk_prop_properties_longitude
        CHECK (longitude BETWEEN 68.0 AND 98.0),

    -- Positive capacity
    CONSTRAINT chk_prop_properties_max_guests
        CHECK (max_guests > 0 AND max_guests <= 50),
    CONSTRAINT chk_prop_properties_bedrooms
        CHECK (num_bedrooms >= 0),
    CONSTRAINT chk_prop_properties_beds
        CHECK (num_beds > 0),
    CONSTRAINT chk_prop_properties_bathrooms
        CHECK (num_bathrooms >= 0),

    -- Pincode
    CONSTRAINT chk_prop_properties_pincode
        CHECK (pincode ~ '^\d{6}$'),

    -- Cancellation policy
    CONSTRAINT chk_prop_properties_cancellation
        CHECK (cancellation_policy IN ('FLEXIBLE', 'MODERATE', 'STRICT'))
);

COMMENT ON TABLE prop_properties IS 'Accommodation listings — the core entity of TravellGo';
COMMENT ON COLUMN prop_properties.location IS 'PostGIS Point (SRID 4326 / WGS84) for geo-spatial queries';
COMMENT ON COLUMN prop_properties.latitude IS 'Redundant copy of location.y for simple reads without PostGIS functions';
```

### Table: `prop_pricing`

One-to-one pricing record per property. All amounts in paise.

```sql
CREATE TABLE prop_pricing (
    id                      UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id             UUID            NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    base_price_paise        BIGINT          NOT NULL,
    weekend_price_paise     BIGINT,
    cleaning_fee_paise      BIGINT          NOT NULL DEFAULT 0,
    service_fee_percentage  DECIMAL(4,2)    NOT NULL DEFAULT 12.00,
    currency                VARCHAR(3)      NOT NULL DEFAULT 'INR',
    min_nights              INT             NOT NULL DEFAULT 1,
    max_nights              INT             NOT NULL DEFAULT 30,
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- One pricing record per property
    CONSTRAINT uq_prop_pricing_property UNIQUE (property_id),

    -- Price validations
    CONSTRAINT chk_prop_pricing_base
        CHECK (base_price_paise > 0),
    CONSTRAINT chk_prop_pricing_weekend
        CHECK (weekend_price_paise IS NULL OR weekend_price_paise > 0),
    CONSTRAINT chk_prop_pricing_cleaning
        CHECK (cleaning_fee_paise >= 0),
    CONSTRAINT chk_prop_pricing_service_fee
        CHECK (service_fee_percentage BETWEEN 0.00 AND 50.00),
    CONSTRAINT chk_prop_pricing_nights
        CHECK (min_nights > 0 AND max_nights >= min_nights)
);

COMMENT ON TABLE prop_pricing IS 'Pricing for a property. Amounts in paise (₹1 = 100)';
COMMENT ON COLUMN prop_pricing.base_price_paise IS 'Per-night price. Example: 450000 = ₹4,500';
COMMENT ON COLUMN prop_pricing.service_fee_percentage IS 'GST-linked: 12% for ≤₹7,500/night, 18% for >₹7,500/night';
```

### Table: `prop_amenities`

Multi-value table for property amenities.

```sql
CREATE TABLE prop_amenities (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID                    NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    amenity_name        VARCHAR(50)             NOT NULL,
    amenity_category    prop_amenity_category   NOT NULL,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- No duplicate amenities per property
    CONSTRAINT uq_prop_amenities_property_name UNIQUE (property_id, amenity_name)
);

COMMENT ON TABLE prop_amenities IS 'Amenities offered by a property (WiFi, AC, Pool, etc.)';
```

### Table: `prop_house_rules`

```sql
CREATE TABLE prop_house_rules (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID            NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    rule_type           prop_rule_type  NOT NULL,
    custom_rule_text    VARCHAR(300),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Custom rules require text
    CONSTRAINT chk_prop_house_rules_custom
        CHECK (rule_type != 'CUSTOM' OR custom_rule_text IS NOT NULL),

    -- No duplicate rule types per property (except CUSTOM)
    CONSTRAINT uq_prop_house_rules_type
        UNIQUE (property_id, rule_type)
);

COMMENT ON TABLE prop_house_rules IS 'House rules — predefined types plus custom free-text';
```

> [!NOTE]
> The `UNIQUE(property_id, rule_type)` constraint means a property can have only one of each predefined rule type, but the `CUSTOM` type can appear multiple times. If multiple custom rules are needed, the constraint should be adjusted or a partial unique index used. In practice, the application enforces uniqueness only for non-CUSTOM types.

### Table: `prop_media`

Photos and videos stored in AWS S3. The `display_order` determines gallery sequence.

```sql
CREATE TABLE prop_media (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id     UUID            NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    media_url       VARCHAR(500)    NOT NULL,
    media_type      prop_media_type NOT NULL DEFAULT 'IMAGE',
    display_order   INT             NOT NULL DEFAULT 0,
    caption         VARCHAR(200),
    is_cover        BOOLEAN         NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE prop_media IS 'Property photos and videos stored in S3';
COMMENT ON COLUMN prop_media.media_url IS 'S3 URL: https://travellgo-media.s3.ap-south-1.amazonaws.com/properties/{id}/{filename}';
COMMENT ON COLUMN prop_media.is_cover IS 'Only one cover photo per property (enforced by application)';
```

### Table: `prop_seasonal_pricing`

Override per-night price for specific date ranges (Diwali, Christmas, peak summer, etc.).

```sql
CREATE TABLE prop_seasonal_pricing (
    id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id             UUID        NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    season_name             VARCHAR(50) NOT NULL,
    start_date              DATE        NOT NULL,
    end_date                DATE        NOT NULL,
    price_per_night_paise   BIGINT      NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_prop_seasonal_dates
        CHECK (end_date > start_date),
    CONSTRAINT chk_prop_seasonal_price
        CHECK (price_per_night_paise > 0)
);

COMMENT ON TABLE prop_seasonal_pricing IS 'Date-range price overrides: Diwali, Holi, peak season, etc.';
COMMENT ON COLUMN prop_seasonal_pricing.season_name IS 'e.g. "Diwali 2025", "Goa Peak Season", "Shimla Summer"';
```

### Property Module Indexes

```sql
-- Host's properties (host dashboard)
CREATE INDEX idx_prop_properties_host
    ON prop_properties (host_user_id);

-- Active listings by city (search)
CREATE INDEX idx_prop_properties_city_status
    ON prop_properties (city, status)
    WHERE status = 'ACTIVE';

-- Active listings by state (search)
CREATE INDEX idx_prop_properties_state_status
    ON prop_properties (state, status)
    WHERE status = 'ACTIVE';

-- Active listings by type (filter)
CREATE INDEX idx_prop_properties_type_status
    ON prop_properties (property_type, status)
    WHERE status = 'ACTIVE';

-- ⭐ PostGIS spatial index — the most important index for search
CREATE INDEX idx_prop_properties_location_gist
    ON prop_properties USING GIST (location)
    WHERE status = 'ACTIVE';

-- Pending approval (admin queue)
CREATE INDEX idx_prop_properties_pending
    ON prop_properties (created_at)
    WHERE status = 'PENDING_APPROVAL';

-- Pricing by property (join optimization)
CREATE INDEX idx_prop_pricing_property
    ON prop_pricing (property_id);

-- Amenities by property
CREATE INDEX idx_prop_amenities_property
    ON prop_amenities (property_id);

-- Media by property, ordered
CREATE INDEX idx_prop_media_property_order
    ON prop_media (property_id, display_order);

-- Cover photo lookup
CREATE INDEX idx_prop_media_cover
    ON prop_media (property_id)
    WHERE is_cover = true;

-- Seasonal pricing date range overlap check
CREATE INDEX idx_prop_seasonal_property_dates
    ON prop_seasonal_pricing (property_id, start_date, end_date);
```

---

## 6. Search Module Tables (`search_`)

The search module relies heavily on **direct queries against `prop_properties`** using PostGIS (a key advantage of the single-database monolith — no data denormalization needed). It owns two additional tables for availability tracking and location autocomplete.

### Extensions (applied at database level)

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### Table: `search_availability_calendar`

Per-day availability for each property. Used by the booking flow to check/lock dates.

```sql
CREATE TABLE search_availability_calendar (
    id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id             UUID        NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    calendar_date           DATE        NOT NULL,
    is_available            BOOLEAN     NOT NULL DEFAULT true,
    price_override_paise    BIGINT,
    booking_id              UUID,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One row per property per date
    CONSTRAINT uq_search_calendar_property_date
        UNIQUE (property_id, calendar_date),

    -- Override price must be positive
    CONSTRAINT chk_search_calendar_price
        CHECK (price_override_paise IS NULL OR price_override_paise > 0)
);

COMMENT ON TABLE search_availability_calendar IS 'Per-day availability grid. Blocked dates have is_available=false';
COMMENT ON COLUMN search_availability_calendar.price_override_paise IS 'Date-specific price (overrides base and seasonal pricing)';
COMMENT ON COLUMN search_availability_calendar.booking_id IS 'If blocked by a booking, reference to book_bookings.id';
```

### Table: `search_location_autocomplete`

Pre-populated table of Indian cities, states, and landmarks for search autocomplete with fuzzy matching.

```sql
CREATE TABLE search_location_autocomplete (
    id                  SERIAL          PRIMARY KEY,
    location_name       VARCHAR(100)    NOT NULL,
    location_type       VARCHAR(20)     NOT NULL,
    state               VARCHAR(100),
    latitude            DECIMAL(9,6)    NOT NULL,
    longitude           DECIMAL(9,6)    NOT NULL,
    popularity_score    INT             NOT NULL DEFAULT 0,

    -- Type must be one of the allowed values
    CONSTRAINT chk_search_autocomplete_type
        CHECK (location_type IN ('CITY', 'STATE', 'LANDMARK', 'DISTRICT'))
);

COMMENT ON TABLE search_location_autocomplete IS 'Pre-seeded cities, states, landmarks for search typeahead';
COMMENT ON COLUMN search_location_autocomplete.popularity_score IS 'Higher = shown first. Goa=100, Manali=95, etc.';
```

**Example seed data:**

| location_name | location_type | state | latitude | longitude | popularity_score |
|:---|:---|:---|:---|:---|:---|
| Goa | STATE | Goa | 15.299326 | 74.123993 | 100 |
| Manali | CITY | Himachal Pradesh | 32.239040 | 77.188713 | 95 |
| Jaipur | CITY | Rajasthan | 26.912434 | 75.787270 | 90 |
| Alleppey | CITY | Kerala | 9.498067 | 76.338753 | 88 |
| Taj Mahal | LANDMARK | Uttar Pradesh | 27.175015 | 78.042155 | 97 |
| Udaipur | CITY | Rajasthan | 24.585445 | 73.712479 | 85 |
| Munnar | CITY | Kerala | 10.088830 | 77.059784 | 82 |
| Shimla | CITY | Himachal Pradesh | 31.104815 | 77.173401 | 87 |
| Varanasi | CITY | Uttar Pradesh | 25.317645 | 82.987289 | 83 |
| Coorg | DISTRICT | Karnataka | 12.336820 | 75.806980 | 80 |

### Search Module Indexes

```sql
-- Availability check: "Is property X available from date A to date B?"
CREATE INDEX idx_search_calendar_property_date_avail
    ON search_availability_calendar (property_id, calendar_date)
    WHERE is_available = true;

-- Blocked dates cleanup (find bookings to unblock after cancellation)
CREATE INDEX idx_search_calendar_booking
    ON search_availability_calendar (booking_id)
    WHERE booking_id IS NOT NULL;

-- ⭐ Trigram GIN index for fuzzy autocomplete ("Mana" → "Manali", "Jaipr" → "Jaipur")
CREATE INDEX idx_search_autocomplete_name_trgm
    ON search_location_autocomplete USING GIN (location_name gin_trgm_ops);

-- Sort by popularity (most popular first)
CREATE INDEX idx_search_autocomplete_popularity
    ON search_location_autocomplete (popularity_score DESC);

-- Filter by type
CREATE INDEX idx_search_autocomplete_type
    ON search_location_autocomplete (location_type);
```

> [!TIP]
> **Search queries hit `prop_properties` directly** using the GiST spatial index (`idx_prop_properties_location_gist`). A typical geo-search query:
> ```sql
> SELECT p.*, pr.base_price_paise, rpa.average_overall
> FROM prop_properties p
> JOIN prop_pricing pr ON pr.property_id = p.id
> LEFT JOIN review_property_aggregates rpa ON rpa.property_id = p.id
> WHERE p.status = 'ACTIVE'
>   AND ST_DWithin(p.location, ST_SetSRID(ST_MakePoint(77.1888, 32.2390), 4326), 0.1)
>   AND p.max_guests >= 4
>   AND pr.base_price_paise BETWEEN 200000 AND 1000000
> ORDER BY ST_Distance(p.location, ST_SetSRID(ST_MakePoint(77.1888, 32.2390), 4326));
> ```
> This is a **monolith advantage** — the query joins `prop_properties`, `prop_pricing`, and `review_property_aggregates` across three modules in a single SQL statement with full ACID consistency.

---

## 7. Booking Module Tables (`book_`)

The booking module manages reservations through a state machine, tracks booking history, and enforces date availability via Redis locks (application layer) with database-level status tracking.

### Enums

```sql
CREATE TYPE book_booking_status AS ENUM (
    'INITIATED', 'AWAITING_PAYMENT', 'CONFIRMED',
    'CHECKED_IN', 'COMPLETED',
    'CANCELLED', 'EXPIRED',
    'REFUND_PENDING', 'REFUNDED'
);

CREATE TYPE book_cancellation_policy AS ENUM ('FLEXIBLE', 'MODERATE', 'STRICT');
```

### Booking Status State Machine

```mermaid
stateDiagram-v2
    [*] --> INITIATED : Guest selects dates
    INITIATED --> AWAITING_PAYMENT : Dates locked (Redis)
    AWAITING_PAYMENT --> CONFIRMED : Razorpay payment captured
    AWAITING_PAYMENT --> EXPIRED : Payment timeout (15 min)
    CONFIRMED --> CHECKED_IN : Host marks check-in
    CHECKED_IN --> COMPLETED : Auto after check-out date
    CONFIRMED --> CANCELLED : Guest/Host cancels
    CANCELLED --> REFUND_PENDING : Refund calculated
    REFUND_PENDING --> REFUNDED : Razorpay refund processed
    EXPIRED --> [*]
    COMPLETED --> [*]
    REFUNDED --> [*]
```

### Table: `book_bookings`

The core booking record. Cross-references users (guest + host) and property across modules.

```sql
CREATE TABLE book_bookings (
    id                          UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code                VARCHAR(12)             UNIQUE NOT NULL,
    property_id                 UUID                    NOT NULL REFERENCES prop_properties(id),
    guest_user_id               UUID                    NOT NULL REFERENCES auth_users(id),
    host_user_id                UUID                    NOT NULL REFERENCES auth_users(id),
    check_in_date               DATE                    NOT NULL,
    check_out_date              DATE                    NOT NULL,
    num_guests                  INT                     NOT NULL,
    num_nights                  INT                     NOT NULL,
    base_price_per_night_paise  BIGINT                  NOT NULL,
    total_base_price_paise      BIGINT                  NOT NULL,
    cleaning_fee_paise          BIGINT                  NOT NULL DEFAULT 0,
    service_fee_paise           BIGINT                  NOT NULL DEFAULT 0,
    platform_commission_paise   BIGINT                  NOT NULL DEFAULT 0,
    total_amount_paise          BIGINT                  NOT NULL,
    currency                    VARCHAR(3)              NOT NULL DEFAULT 'INR',
    status                      book_booking_status     NOT NULL DEFAULT 'INITIATED',
    cancellation_policy         book_cancellation_policy NOT NULL DEFAULT 'MODERATE',
    guest_note                  TEXT,
    cancelled_by                UUID                    REFERENCES auth_users(id),
    cancellation_reason         TEXT,
    cancelled_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- Business rules
    CONSTRAINT chk_book_bookings_dates
        CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_book_bookings_guests
        CHECK (num_guests > 0),
    CONSTRAINT chk_book_bookings_nights
        CHECK (num_nights > 0),
    CONSTRAINT chk_book_bookings_amount
        CHECK (total_amount_paise > 0),
    CONSTRAINT chk_book_bookings_base_price
        CHECK (base_price_per_night_paise > 0),

    -- Guest cannot be the host
    CONSTRAINT chk_book_bookings_guest_not_host
        CHECK (guest_user_id != host_user_id)
);

COMMENT ON TABLE book_bookings IS 'Reservation records with full price breakdown';
COMMENT ON COLUMN book_bookings.booking_code IS 'Human-readable code: TG-XXXXXXXX (shown to users)';
COMMENT ON COLUMN book_bookings.platform_commission_paise IS 'TravellGo platform cut from host earnings';
COMMENT ON COLUMN book_bookings.service_fee_paise IS 'Service/GST fee charged to guest';
```

**Example booking record:**

| Column | Value | Display |
|:---|:---|:---|
| `booking_code` | `TG-A7K3M9X2` | — |
| `check_in_date` | `2025-03-15` | 15 Mar 2025 |
| `check_out_date` | `2025-03-18` | 18 Mar 2025 |
| `num_nights` | `3` | 3 nights |
| `base_price_per_night_paise` | `450000` | ₹4,500/night |
| `total_base_price_paise` | `1350000` | ₹13,500 |
| `cleaning_fee_paise` | `50000` | ₹500 |
| `service_fee_paise` | `168000` | ₹1,680 |
| `total_amount_paise` | `1568000` | ₹15,680 |

### Table: `book_status_history`

Audit trail for every status transition.

```sql
CREATE TABLE book_status_history (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID            NOT NULL REFERENCES book_bookings(id) ON DELETE CASCADE,
    old_status      book_booking_status,
    new_status      book_booking_status NOT NULL,
    changed_by      UUID            REFERENCES auth_users(id),
    reason          TEXT,
    changed_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE book_status_history IS 'Immutable audit log of all booking status transitions';
COMMENT ON COLUMN book_status_history.old_status IS 'NULL for the initial INITIATED status';
```

### Booking Module Indexes

```sql
-- Booking lookup by code (guest facing)
CREATE INDEX idx_book_bookings_code
    ON book_bookings (booking_code);

-- Guest's bookings (my trips)
CREATE INDEX idx_book_bookings_guest
    ON book_bookings (guest_user_id, created_at DESC);

-- Host's bookings (host dashboard)
CREATE INDEX idx_book_bookings_host
    ON book_bookings (host_user_id, created_at DESC);

-- Property bookings (calendar view)
CREATE INDEX idx_book_bookings_property_dates
    ON book_bookings (property_id, check_in_date, check_out_date)
    WHERE status NOT IN ('CANCELLED', 'EXPIRED', 'REFUNDED');

-- Active bookings by status
CREATE INDEX idx_book_bookings_status
    ON book_bookings (status)
    WHERE status IN ('INITIATED', 'AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN');

-- Expired payment detection (scheduled job)
CREATE INDEX idx_book_bookings_awaiting_payment
    ON book_bookings (created_at)
    WHERE status = 'AWAITING_PAYMENT';

-- Status history for a booking
CREATE INDEX idx_book_status_history_booking
    ON book_status_history (booking_id, changed_at);
```

---

## 8. Payment Module Tables (`pay_`)

The payment module handles Razorpay integration, escrow holding, host payouts, GST invoicing, TDS deduction, and double-entry transaction ledger.

### Enums

```sql
CREATE TYPE pay_payment_status AS ENUM (
    'CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED',
    'REFUND_INITIATED', 'REFUNDED'
);

CREATE TYPE pay_payment_method AS ENUM ('UPI', 'CARD', 'NETBANKING', 'WALLET');

CREATE TYPE pay_escrow_status AS ENUM ('HELD', 'RELEASED_TO_HOST', 'REFUNDED_TO_GUEST');

CREATE TYPE pay_payout_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TYPE pay_ledger_entry_type AS ENUM (
    'GUEST_PAYMENT', 'PLATFORM_COMMISSION', 'HOST_PAYOUT', 'REFUND', 'TDS'
);
```

### Table: `pay_payment_orders`

One payment order per booking attempt. Idempotency key prevents duplicate charges.

```sql
CREATE TABLE pay_payment_orders (
    id                      UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id              UUID                NOT NULL REFERENCES book_bookings(id),
    razorpay_order_id       VARCHAR(50),
    amount_paise            BIGINT              NOT NULL,
    currency                VARCHAR(3)          NOT NULL DEFAULT 'INR',
    status                  pay_payment_status  NOT NULL DEFAULT 'CREATED',
    idempotency_key         UUID                UNIQUE NOT NULL DEFAULT gen_random_uuid(),
    payment_method          pay_payment_method,
    razorpay_payment_id     VARCHAR(50),
    razorpay_signature      VARCHAR(255),
    gateway_response        JSONB,
    created_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_pay_orders_amount
        CHECK (amount_paise > 0)
);

COMMENT ON TABLE pay_payment_orders IS 'Razorpay payment orders — one per booking payment attempt';
COMMENT ON COLUMN pay_payment_orders.razorpay_order_id IS 'Razorpay order_XXXXXXXXXX identifier';
COMMENT ON COLUMN pay_payment_orders.idempotency_key IS 'Prevents duplicate payment processing on retries';
COMMENT ON COLUMN pay_payment_orders.gateway_response IS 'Full Razorpay webhook/callback JSON for audit';
```

### Table: `pay_escrow_holds`

Guest payment is held in escrow until check-in + 24h, then released to host.

```sql
CREATE TABLE pay_escrow_holds (
    id                  UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_order_id    UUID                NOT NULL REFERENCES pay_payment_orders(id),
    booking_id          UUID                NOT NULL REFERENCES book_bookings(id),
    amount_paise        BIGINT              NOT NULL,
    status              pay_escrow_status   NOT NULL DEFAULT 'HELD',
    hold_until          TIMESTAMPTZ         NOT NULL,
    released_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_pay_escrow_amount
        CHECK (amount_paise > 0)
);

COMMENT ON TABLE pay_escrow_holds IS 'Escrow holds — released to host after check-in confirmation';
COMMENT ON COLUMN pay_escrow_holds.hold_until IS 'Default: check-in date + 24 hours';
```

### Table: `pay_host_payouts`

Host earnings after deducting platform commission and TDS.

```sql
CREATE TABLE pay_host_payouts (
    id                          UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    host_user_id                UUID                NOT NULL REFERENCES auth_users(id),
    booking_id                  UUID                NOT NULL REFERENCES book_bookings(id),
    payout_account_id           UUID                NOT NULL REFERENCES user_payout_accounts(id),
    gross_amount_paise          BIGINT              NOT NULL,
    platform_commission_paise   BIGINT              NOT NULL DEFAULT 0,
    platform_commission_rate    DECIMAL(4,2)        NOT NULL,
    tds_amount_paise            BIGINT              NOT NULL DEFAULT 0,
    net_payout_amount_paise     BIGINT              NOT NULL,
    status                      pay_payout_status   NOT NULL DEFAULT 'PENDING',
    payout_reference            VARCHAR(100),
    scheduled_at                TIMESTAMPTZ,
    completed_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_pay_payout_amounts
        CHECK (gross_amount_paise > 0 AND net_payout_amount_paise > 0),
    CONSTRAINT chk_pay_payout_net
        CHECK (net_payout_amount_paise = gross_amount_paise - platform_commission_paise - tds_amount_paise)
);

COMMENT ON TABLE pay_host_payouts IS 'Host payout after commission + TDS deduction';
COMMENT ON COLUMN pay_host_payouts.tds_amount_paise IS '1% TDS u/s 194-O on e-commerce host payouts';
COMMENT ON COLUMN pay_host_payouts.platform_commission_rate IS 'Typically 3.00 — 5.00%';
```

**Example payout calculation:**

| Component | Paise | Display |
|:---|:---|:---|
| Gross (booking total) | `1568000` | ₹15,680 |
| Platform commission (5%) | `78400` | ₹784 |
| TDS (1% u/s 194-O) | `15680` | ₹156.80 |
| **Net payout** | **`1473920`** | **₹14,739.20** |

### Table: `pay_transaction_ledger`

Double-entry ledger for complete financial audit trail.

```sql
CREATE TABLE pay_transaction_ledger (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID                    REFERENCES book_bookings(id),
    entry_type          pay_ledger_entry_type   NOT NULL,
    debit_amount_paise  BIGINT                  NOT NULL DEFAULT 0,
    credit_amount_paise BIGINT                  NOT NULL DEFAULT 0,
    balance_paise       BIGINT                  NOT NULL,
    reference_id        UUID,
    description         TEXT,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- At least one side must be non-zero
    CONSTRAINT chk_pay_ledger_amounts
        CHECK (debit_amount_paise > 0 OR credit_amount_paise > 0),

    -- Cannot have both debit and credit in same entry
    CONSTRAINT chk_pay_ledger_single_side
        CHECK (NOT (debit_amount_paise > 0 AND credit_amount_paise > 0))
);

COMMENT ON TABLE pay_transaction_ledger IS 'Double-entry financial ledger — immutable audit trail';
COMMENT ON COLUMN pay_transaction_ledger.reference_id IS 'Links to pay_payment_orders.id or pay_host_payouts.id';
```

### Table: `pay_gst_invoices`

GST invoices per Indian tax law. CGST+SGST for intra-state, IGST for inter-state.

```sql
CREATE TABLE pay_gst_invoices (
    id                      UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id              UUID            NOT NULL REFERENCES book_bookings(id),
    invoice_number          VARCHAR(20)     UNIQUE NOT NULL,
    guest_name              VARCHAR(100)    NOT NULL,
    host_name               VARCHAR(100)    NOT NULL,
    host_gstin              VARCHAR(15),
    place_of_supply_state   VARCHAR(100)    NOT NULL,
    taxable_amount_paise    BIGINT          NOT NULL,
    cgst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    cgst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    sgst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    sgst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    igst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    igst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    total_amount_paise      BIGINT          NOT NULL,
    invoice_pdf_url         VARCHAR(500),
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- GST rate validation: either CGST+SGST or IGST, not both
    CONSTRAINT chk_pay_gst_rate_exclusivity
        CHECK (
            (cgst_amount_paise > 0 AND sgst_amount_paise > 0 AND igst_amount_paise = 0)
            OR (cgst_amount_paise = 0 AND sgst_amount_paise = 0 AND igst_amount_paise > 0)
            OR (cgst_amount_paise = 0 AND sgst_amount_paise = 0 AND igst_amount_paise = 0)
        ),

    CONSTRAINT chk_pay_gst_amounts
        CHECK (taxable_amount_paise > 0 AND total_amount_paise > 0)
);

COMMENT ON TABLE pay_gst_invoices IS 'GST tax invoices per Indian tax regulations';
COMMENT ON COLUMN pay_gst_invoices.invoice_number IS 'Format: TG/2025-26/000001';
COMMENT ON COLUMN pay_gst_invoices.place_of_supply_state IS 'Determines CGST+SGST vs IGST split';
```

> [!IMPORTANT]
> **GST Rules:**
> - Room tariff ≤ ₹7,500/night → **12% GST** (6% CGST + 6% SGST intra-state, or 12% IGST inter-state)
> - Room tariff > ₹7,500/night → **18% GST** (9% CGST + 9% SGST intra-state, or 18% IGST inter-state)
> - **TDS**: 1% deducted under Section 194-O for e-commerce operator host payouts

### Payment Module Indexes

```sql
-- Payment order lookup by booking
CREATE INDEX idx_pay_orders_booking
    ON pay_payment_orders (booking_id);

-- Razorpay ID lookup (webhook processing)
CREATE INDEX idx_pay_orders_razorpay_order
    ON pay_payment_orders (razorpay_order_id)
    WHERE razorpay_order_id IS NOT NULL;

CREATE INDEX idx_pay_orders_razorpay_payment
    ON pay_payment_orders (razorpay_payment_id)
    WHERE razorpay_payment_id IS NOT NULL;

-- Idempotency check
CREATE INDEX idx_pay_orders_idempotency
    ON pay_payment_orders (idempotency_key);

-- Active escrow holds (release scheduler)
CREATE INDEX idx_pay_escrow_held
    ON pay_escrow_holds (hold_until)
    WHERE status = 'HELD';

-- Escrow by booking
CREATE INDEX idx_pay_escrow_booking
    ON pay_escrow_holds (booking_id);

-- Pending payouts (payout scheduler)
CREATE INDEX idx_pay_payouts_pending
    ON pay_host_payouts (scheduled_at)
    WHERE status = 'PENDING';

-- Host payout history
CREATE INDEX idx_pay_payouts_host
    ON pay_host_payouts (host_user_id, created_at DESC);

-- Ledger by booking (financial reconciliation)
CREATE INDEX idx_pay_ledger_booking
    ON pay_transaction_ledger (booking_id, created_at);

-- Ledger by entry type (reporting)
CREATE INDEX idx_pay_ledger_type
    ON pay_transaction_ledger (entry_type, created_at);

-- GST invoice by booking
CREATE INDEX idx_pay_gst_booking
    ON pay_gst_invoices (booking_id);

-- GST invoice number lookup
CREATE INDEX idx_pay_gst_invoice_number
    ON pay_gst_invoices (invoice_number);
```

---

## 9. Review Module Tables (`review_`)

The review module implements **double-blind reviews** — both guest and host submit independently within a 14-day window. Reviews are only published (made visible) after both parties submit or the window closes.

### Enums

```sql
CREATE TYPE review_reviewer_role AS ENUM ('GUEST', 'HOST');

CREATE TYPE review_rating_category AS ENUM (
    'CLEANLINESS', 'ACCURACY', 'CHECK_IN',
    'COMMUNICATION', 'LOCATION', 'VALUE'
);
```

### Double-Blind Review Flow

```mermaid
sequenceDiagram
    participant System
    participant Guest
    participant Host

    System->>System: Booking COMPLETED → open review window (14 days)
    Guest->>System: Submit review (hidden)
    Host->>System: Submit review (hidden)
    System->>System: Both submitted → publish both
    System-->>Guest: See host's review
    System-->>Host: See guest's review

    Note over System: If window expires with<br/>only one review,<br/>publish that one alone
```

### Table: `review_reviews`

One review per booking per role (guest reviews property, host reviews guest).

```sql
CREATE TABLE review_reviews (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID                    NOT NULL REFERENCES book_bookings(id),
    property_id         UUID                    NOT NULL REFERENCES prop_properties(id),
    reviewer_user_id    UUID                    NOT NULL REFERENCES auth_users(id),
    reviewee_user_id    UUID                    NOT NULL REFERENCES auth_users(id),
    reviewer_role       review_reviewer_role    NOT NULL,
    overall_rating      INT                     NOT NULL,
    review_text         TEXT,
    is_published        BOOLEAN                 NOT NULL DEFAULT false,
    published_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- One review per booking per role
    CONSTRAINT uq_review_booking_role UNIQUE (booking_id, reviewer_role),

    -- Rating 1–5
    CONSTRAINT chk_review_rating
        CHECK (overall_rating BETWEEN 1 AND 5),

    -- Reviewer and reviewee must differ
    CONSTRAINT chk_review_different_users
        CHECK (reviewer_user_id != reviewee_user_id)
);

COMMENT ON TABLE review_reviews IS 'Double-blind reviews — hidden until both parties submit or window closes';
COMMENT ON COLUMN review_reviews.is_published IS 'false until both reviews submitted or 14-day window expires';
```

### Table: `review_category_ratings`

Six-category breakdown for guest reviews of properties.

```sql
CREATE TABLE review_category_ratings (
    id          UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id   UUID                    NOT NULL REFERENCES review_reviews(id) ON DELETE CASCADE,
    category    review_rating_category  NOT NULL,
    rating      INT                     NOT NULL,

    -- One rating per category per review
    CONSTRAINT uq_review_category UNIQUE (review_id, category),

    -- Rating 1–5
    CONSTRAINT chk_review_category_rating
        CHECK (rating BETWEEN 1 AND 5)
);

COMMENT ON TABLE review_category_ratings IS 'Six-category breakdown: Cleanliness, Accuracy, Check-in, Communication, Location, Value';
```

### Table: `review_windows`

Tracks the 14-day review submission window per booking.

```sql
CREATE TABLE review_windows (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID        UNIQUE NOT NULL REFERENCES book_bookings(id),
    window_opens_at     TIMESTAMPTZ NOT NULL,
    window_closes_at    TIMESTAMPTZ NOT NULL,
    guest_submitted     BOOLEAN     NOT NULL DEFAULT false,
    host_submitted      BOOLEAN     NOT NULL DEFAULT false,
    is_closed           BOOLEAN     NOT NULL DEFAULT false,

    CONSTRAINT chk_review_window_dates
        CHECK (window_closes_at > window_opens_at)
);

COMMENT ON TABLE review_windows IS 'Review window tracker — opens at checkout, closes after 14 days';
COMMENT ON COLUMN review_windows.window_closes_at IS 'Default: window_opens_at + INTERVAL 14 days';
```

### Table: `review_property_aggregates`

Pre-computed aggregate ratings. Updated via Spring `@TransactionalEventListener` when reviews are published.

```sql
CREATE TABLE review_property_aggregates (
    property_id         UUID            PRIMARY KEY REFERENCES prop_properties(id) ON DELETE CASCADE,
    average_overall     DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_cleanliness     DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_accuracy        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_check_in        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_communication   DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_location        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_value           DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    total_reviews       INT             NOT NULL DEFAULT 0,
    last_updated_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE review_property_aggregates IS 'Pre-computed rating aggregates — updated on review publish event';
COMMENT ON COLUMN review_property_aggregates.average_overall IS 'Weighted average of all 6 categories. Range: 1.00–5.00';
```

**Example aggregate:**

| Column | Value | Display |
|:---|:---|:---|
| `average_overall` | `4.72` | ★ 4.72 |
| `avg_cleanliness` | `4.85` | Cleanliness: 4.85 |
| `avg_accuracy` | `4.60` | Accuracy: 4.60 |
| `total_reviews` | `47` | 47 reviews |

### Review Module Indexes

```sql
-- Reviews for a property (property detail page)
CREATE INDEX idx_review_reviews_property
    ON review_reviews (property_id, created_at DESC)
    WHERE is_published = true;

-- Reviews by a user (profile page)
CREATE INDEX idx_review_reviews_reviewer
    ON review_reviews (reviewer_user_id, created_at DESC);

-- Reviews of a user (host reputation)
CREATE INDEX idx_review_reviews_reviewee
    ON review_reviews (reviewee_user_id, created_at DESC)
    WHERE is_published = true;

-- Unpublished reviews (double-blind publish job)
CREATE INDEX idx_review_reviews_unpublished
    ON review_reviews (booking_id)
    WHERE is_published = false;

-- Category ratings by review
CREATE INDEX idx_review_category_review
    ON review_category_ratings (review_id);

-- Open review windows (scheduler checks for expiry)
CREATE INDEX idx_review_windows_open
    ON review_windows (window_closes_at)
    WHERE is_closed = false;
```

---

## 10. Notification Module Tables (`notif_`)

The notification module handles Email (Spring Mail), SMS (Fast2SMS with TRAI DLT compliance), and in-app notifications.

### Enums

```sql
CREATE TYPE notif_channel AS ENUM ('SMS', 'EMAIL', 'IN_APP');
CREATE TYPE notif_status AS ENUM ('QUEUED', 'SENT', 'FAILED', 'DELIVERED');
```

### Table: `notif_templates`

Pre-defined templates for each event type and channel. SMS templates require TRAI DLT registration.

```sql
CREATE TABLE notif_templates (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type          VARCHAR(50)     NOT NULL,
    channel             notif_channel   NOT NULL,
    template_text       TEXT            NOT NULL,
    subject_line        VARCHAR(200),
    is_active           BOOLEAN         NOT NULL DEFAULT true,
    dlt_template_id     VARCHAR(50),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- One template per event per channel
    CONSTRAINT uq_notif_templates_event_channel UNIQUE (event_type, channel),

    -- SMS must have DLT template ID
    CONSTRAINT chk_notif_templates_dlt
        CHECK (channel != 'SMS' OR dlt_template_id IS NOT NULL),

    -- Email must have subject line
    CONSTRAINT chk_notif_templates_subject
        CHECK (channel != 'EMAIL' OR subject_line IS NOT NULL)
);

COMMENT ON TABLE notif_templates IS 'Notification templates — DLT-registered for SMS (TRAI compliance)';
COMMENT ON COLUMN notif_templates.event_type IS 'e.g. BOOKING_CONFIRMED, PAYMENT_RECEIVED, OTP_LOGIN, REVIEW_WINDOW_OPEN';
COMMENT ON COLUMN notif_templates.dlt_template_id IS 'TRAI DLT registered template ID (mandatory for transactional SMS in India)';
```

**Example templates:**

| event_type | channel | template_text | dlt_template_id |
|:---|:---|:---|:---|
| `OTP_LOGIN` | `SMS` | `{otp} is your TravellGo OTP. Valid for 5 mins. Do not share. -TravellGo` | `1107161234567890` |
| `BOOKING_CONFIRMED` | `SMS` | `Booking {booking_code} confirmed! Check-in {check_in_date} at {property_title}. -TravellGo` | `1107161234567891` |
| `BOOKING_CONFIRMED` | `EMAIL` | `Dear {guest_name}, Your booking at {property_title} is confirmed...` | `NULL` |
| `PAYOUT_COMPLETED` | `SMS` | `₹{amount} payout for booking {booking_code} credited to your account. -TravellGo` | `1107161234567892` |

### Table: `notif_logs`

Every notification sent is logged for audit and retry.

```sql
CREATE TABLE notif_logs (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID            NOT NULL REFERENCES auth_users(id),
    event_type          VARCHAR(50)     NOT NULL,
    channel             notif_channel   NOT NULL,
    recipient_address   VARCHAR(255)    NOT NULL,
    template_id         UUID            REFERENCES notif_templates(id),
    rendered_content    TEXT,
    status              notif_status    NOT NULL DEFAULT 'QUEUED',
    failure_reason      TEXT,
    sent_at             TIMESTAMPTZ,
    delivered_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notif_logs IS 'Immutable notification delivery log — every SMS, email, in-app push';
COMMENT ON COLUMN notif_logs.recipient_address IS 'Phone (+919876543210) for SMS, email for EMAIL, user_id for IN_APP';
COMMENT ON COLUMN notif_logs.rendered_content IS 'Final rendered message after template variable substitution';
```

### Table: `notif_user_preferences`

Per-user opt-in/opt-out per channel.

```sql
CREATE TABLE notif_user_preferences (
    user_id     UUID            NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    channel     notif_channel   NOT NULL,
    is_enabled  BOOLEAN         NOT NULL DEFAULT true,

    PRIMARY KEY (user_id, channel)
);

COMMENT ON TABLE notif_user_preferences IS 'User notification preferences — opt out of specific channels';
```

### Notification Module Indexes

```sql
-- User's notification history (in-app notification feed)
CREATE INDEX idx_notif_logs_user_channel
    ON notif_logs (user_id, channel, created_at DESC);

-- Failed notifications (retry queue)
CREATE INDEX idx_notif_logs_failed
    ON notif_logs (created_at)
    WHERE status = 'FAILED';

-- Queued notifications (delivery worker)
CREATE INDEX idx_notif_logs_queued
    ON notif_logs (created_at)
    WHERE status = 'QUEUED';

-- Template lookup by event type
CREATE INDEX idx_notif_templates_event
    ON notif_templates (event_type)
    WHERE is_active = true;

-- User preferences lookup
-- PK on (user_id, channel) already serves as index
```

---

## 11. Explore Module Tables (`explore_`)

The explore module provides nearby car/scooter rentals, AI-powered place guides, attractions, and route guidance around a booked property.

### Enums

```sql
CREATE TYPE explore_vehicle_type AS ENUM ('CAR', 'SCOOTER', 'BIKE', 'AUTO_RICKSHAW');

CREATE TYPE explore_place_category AS ENUM (
    'TEMPLE', 'BEACH', 'FORT', 'MUSEUM', 'MARKET', 'PARK',
    'WATERFALL', 'HILL_STATION', 'LAKE', 'HERITAGE', 'RESTAURANT', 'ADVENTURE'
);
```

### Table: `explore_rental_providers`

Local vehicle rental providers near popular tourist destinations.

```sql
CREATE TABLE explore_rental_providers (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_name       VARCHAR(100)            NOT NULL,
    vehicle_type        explore_vehicle_type    NOT NULL,
    city                VARCHAR(100)            NOT NULL,
    state               VARCHAR(100)            NOT NULL,
    latitude            DECIMAL(9,6)            NOT NULL,
    longitude           DECIMAL(9,6)            NOT NULL,
    location            GEOMETRY(Point, 4326)   NOT NULL,
    price_per_day_paise BIGINT,
    price_per_hour_paise BIGINT,
    contact_phone       VARCHAR(15)             NOT NULL,
    booking_url         VARCHAR(500),
    rating              DECIMAL(3,2)            DEFAULT 0.00,
    is_active           BOOLEAN                 NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- India bounding box
    CONSTRAINT chk_explore_rental_latitude
        CHECK (latitude BETWEEN 6.0 AND 37.0),
    CONSTRAINT chk_explore_rental_longitude
        CHECK (longitude BETWEEN 68.0 AND 98.0),

    -- At least one pricing option
    CONSTRAINT chk_explore_rental_pricing
        CHECK (price_per_day_paise IS NOT NULL OR price_per_hour_paise IS NOT NULL),

    -- Indian phone
    CONSTRAINT chk_explore_rental_phone
        CHECK (contact_phone ~ '^\+91[6-9]\d{9}$'),

    -- Rating 0–5
    CONSTRAINT chk_explore_rental_rating
        CHECK (rating BETWEEN 0.00 AND 5.00)
);

COMMENT ON TABLE explore_rental_providers IS 'Local vehicle rental providers near tourist destinations';
COMMENT ON COLUMN explore_rental_providers.price_per_day_paise IS 'e.g. 150000 = ₹1,500/day for a scooter in Goa';
```

**Example data:**

| provider_name | vehicle_type | city | price_per_day_paise | Display |
|:---|:---|:---|:---|:---|
| Goa Wheels Rental | SCOOTER | Panaji | `50000` | ₹500/day |
| Himalayan Moto Tours | BIKE | Manali | `150000` | ₹1,500/day |
| Kerala Auto Connect | AUTO_RICKSHAW | Alleppey | `15000` | ₹150/hr |
| Jaipur Car Hire | CAR | Jaipur | `250000` | ₹2,500/day |

### Table: `explore_places_of_interest`

Pre-curated points of interest near properties.

```sql
CREATE TABLE explore_places_of_interest (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    place_name          VARCHAR(200)            NOT NULL,
    description         TEXT,
    category            explore_place_category  NOT NULL,
    city                VARCHAR(100)            NOT NULL,
    state               VARCHAR(100)            NOT NULL,
    latitude            DECIMAL(9,6)            NOT NULL,
    longitude           DECIMAL(9,6)            NOT NULL,
    location            GEOMETRY(Point, 4326)   NOT NULL,
    entry_fee_paise     BIGINT                  NOT NULL DEFAULT 0,
    timings             VARCHAR(200),
    best_time_to_visit  VARCHAR(100),
    image_url           VARCHAR(500),
    popularity_score    INT                     NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- India bounding box
    CONSTRAINT chk_explore_poi_latitude
        CHECK (latitude BETWEEN 6.0 AND 37.0),
    CONSTRAINT chk_explore_poi_longitude
        CHECK (longitude BETWEEN 68.0 AND 98.0),

    -- Entry fee cannot be negative
    CONSTRAINT chk_explore_poi_fee
        CHECK (entry_fee_paise >= 0)
);

COMMENT ON TABLE explore_places_of_interest IS 'Curated attractions, temples, beaches, forts near properties';
COMMENT ON COLUMN explore_places_of_interest.timings IS 'e.g. "6:00 AM – 6:00 PM (Closed on Mondays)"';
COMMENT ON COLUMN explore_places_of_interest.best_time_to_visit IS 'e.g. "October – March", "Early morning"';
```

**Example data:**

| place_name | category | city | entry_fee_paise | timings |
|:---|:---|:---|:---|:---|
| Amber Fort | FORT | Jaipur | `20000` (₹200) | 8:00 AM – 5:30 PM |
| Baga Beach | BEACH | Goa | `0` (Free) | Open 24 hours |
| Meenakshi Temple | TEMPLE | Madurai | `0` (Free) | 5:00 AM – 12:30 PM, 4:00 PM – 9:30 PM |
| Alleppey Backwaters | LAKE | Alleppey | `0` (Free) | Sunrise – Sunset |
| Rohtang Pass | ADVENTURE | Manali | `55000` (₹550) | 7:00 AM – 4:00 PM (May–Nov) |

### Table: `explore_ai_response_cache`

Caches Google Gemini API responses to reduce API calls and latency.

```sql
CREATE TABLE explore_ai_response_cache (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    cache_key       VARCHAR(255)    UNIQUE NOT NULL,
    question_hash   VARCHAR(64)     NOT NULL,
    property_id     UUID            REFERENCES prop_properties(id),
    response_text   TEXT            NOT NULL,
    model_used      VARCHAR(50)     NOT NULL,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ     NOT NULL
);

COMMENT ON TABLE explore_ai_response_cache IS 'Cache for Gemini AI place guide responses (TTL-based eviction)';
COMMENT ON COLUMN explore_ai_response_cache.cache_key IS 'Hash of question + property context — for deduplication';
COMMENT ON COLUMN explore_ai_response_cache.model_used IS 'e.g. gemini-1.5-flash, gemini-1.5-pro';
COMMENT ON COLUMN explore_ai_response_cache.expires_at IS 'Default TTL: 7 days. Stale entries cleaned by scheduled job';
```

### Explore Module Indexes

```sql
-- ⭐ Spatial index on rental providers (find nearby rentals from property location)
CREATE INDEX idx_explore_rental_location_gist
    ON explore_rental_providers USING GIST (location)
    WHERE is_active = true;

-- Rental providers by city
CREATE INDEX idx_explore_rental_city
    ON explore_rental_providers (city)
    WHERE is_active = true;

-- Rental providers by vehicle type
CREATE INDEX idx_explore_rental_vehicle
    ON explore_rental_providers (vehicle_type)
    WHERE is_active = true;

-- ⭐ Spatial index on places of interest (find nearby attractions)
CREATE INDEX idx_explore_poi_location_gist
    ON explore_places_of_interest USING GIST (location);

-- Places by city
CREATE INDEX idx_explore_poi_city
    ON explore_places_of_interest (city);

-- Places by category
CREATE INDEX idx_explore_poi_category
    ON explore_places_of_interest (category);

-- Places by popularity (sorted listing)
CREATE INDEX idx_explore_poi_popularity
    ON explore_places_of_interest (popularity_score DESC);

-- AI cache lookup
CREATE INDEX idx_explore_ai_cache_key
    ON explore_ai_response_cache (cache_key);

-- AI cache TTL cleanup (scheduled job)
CREATE INDEX idx_explore_ai_cache_expires
    ON explore_ai_response_cache (expires_at);

-- AI cache by property
CREATE INDEX idx_explore_ai_cache_property
    ON explore_ai_response_cache (property_id)
    WHERE property_id IS NOT NULL;
```

---

## 12. Admin Module Tables (`admin_`)

The admin module provides an immutable audit trail of all administrative actions.

### Table: `admin_audit_logs`

```sql
CREATE TABLE admin_audit_logs (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id   UUID            NOT NULL REFERENCES auth_users(id),
    action          VARCHAR(50)     NOT NULL,
    entity_type     VARCHAR(50)     NOT NULL,
    entity_id       UUID            NOT NULL,
    old_value       JSONB,
    new_value       JSONB,
    ip_address      VARCHAR(45),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE admin_audit_logs IS 'Immutable audit log of all admin actions (KYC, moderation, etc.)';
COMMENT ON COLUMN admin_audit_logs.action IS 'e.g. APPROVE_KYC, REJECT_KYC, SUSPEND_LISTING, ACTIVATE_LISTING';
COMMENT ON COLUMN admin_audit_logs.entity_type IS 'e.g. USER_HOST_VERIFICATION, PROP_PROPERTY, AUTH_USER';
COMMENT ON COLUMN admin_audit_logs.ip_address IS 'IPv4 or IPv6 (up to 45 chars for IPv6)';
```

**Example audit entries:**

| action | entity_type | old_value | new_value |
|:---|:---|:---|:---|
| `APPROVE_KYC` | `USER_HOST_VERIFICATION` | `{"status": "UNDER_REVIEW"}` | `{"status": "VERIFIED"}` |
| `SUSPEND_LISTING` | `PROP_PROPERTY` | `{"status": "ACTIVE"}` | `{"status": "SUSPENDED"}` |
| `FORCE_REFUND` | `BOOK_BOOKING` | `{"status": "CONFIRMED"}` | `{"status": "REFUND_PENDING"}` |

### Admin Module Indexes

```sql
-- Audit log by admin
CREATE INDEX idx_admin_audit_admin
    ON admin_audit_logs (admin_user_id, created_at DESC);

-- Audit log by entity (see all actions on a specific entity)
CREATE INDEX idx_admin_audit_entity
    ON admin_audit_logs (entity_type, entity_id, created_at DESC);

-- Audit log by action type (compliance reports)
CREATE INDEX idx_admin_audit_action
    ON admin_audit_logs (action, created_at DESC);

-- Time-range queries (admin dashboard filtering)
CREATE INDEX idx_admin_audit_created
    ON admin_audit_logs (created_at DESC);
```

---

## 13. Flyway Migration Strategy

All database migrations are managed by **Flyway** in a single directory, following a linear versioning scheme with module-specific version ranges.

### Migration Directory

```
backend/app/src/main/resources/db/migration/
├── V1__create_extensions.sql
├── V2__create_auth_enums_and_tables.sql
├── V3__create_auth_indexes.sql
├── V4__create_user_enums_and_tables.sql
├── V5__create_user_indexes.sql
├── V6__create_property_enums_and_tables.sql
├── V7__create_property_indexes.sql
├── V8__create_search_tables.sql
├── V9__create_search_indexes.sql
├── V10__create_booking_enums_and_tables.sql
├── V11__create_booking_indexes.sql
├── V12__create_payment_enums_and_tables.sql
├── V13__create_payment_indexes.sql
├── V14__create_review_enums_and_tables.sql
├── V15__create_review_indexes.sql
├── V16__create_notification_enums_and_tables.sql
├── V17__create_notification_indexes.sql
├── V18__create_explore_enums_and_tables.sql
├── V19__create_explore_indexes.sql
├── V20__create_admin_tables_and_indexes.sql
│
├── V50__seed_location_autocomplete.sql
├── V51__seed_notification_templates.sql
├── V52__seed_explore_places_of_interest.sql
└── V53__seed_explore_rental_providers.sql
```

### Version Range Allocation

| Version Range | Module | Description |
|:---|:---|:---|
| `V1` | Global | Extensions (PostGIS, pgcrypto, pg_trgm) |
| `V2 – V3` | Auth | Enums, tables, indexes |
| `V4 – V5` | User | Enums, tables, indexes |
| `V6 – V7` | Property | Enums, tables, indexes |
| `V8 – V9` | Search | Tables, indexes |
| `V10 – V11` | Booking | Enums, tables, indexes |
| `V12 – V13` | Payment | Enums, tables, indexes |
| `V14 – V15` | Review | Enums, tables, indexes |
| `V16 – V17` | Notification | Enums, tables, indexes |
| `V18 – V19` | Explore | Enums, tables, indexes |
| `V20` | Admin | Tables, indexes |
| `V50 – V59` | Seed Data | Location autocomplete, templates, POIs |
| `V100+` | Future | Schema changes, ALTER TABLEs |

### Flyway Configuration (`application.yml`)

```yaml
spring:
  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: false
    validate-on-migrate: true
    out-of-order: false
    table: flyway_schema_history
  datasource:
    url: jdbc:postgresql://localhost:5432/travellgo_db
    username: travellgo_app
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
      connection-timeout: 30000
```

> [!WARNING]
> **Migration ordering matters.** Because cross-module FKs exist (e.g., `book_bookings.property_id → prop_properties.id`), the auth module must be migrated first, then user, then property, etc. Never reorder the version numbers.

### Example Migration: `V1__create_extensions.sql`

```sql
-- V1: Enable required PostgreSQL extensions
-- These must run before any table creation

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### Example Seed: `V50__seed_location_autocomplete.sql`

```sql
-- V50: Seed location autocomplete with popular Indian destinations

INSERT INTO search_location_autocomplete (location_name, location_type, state, latitude, longitude, popularity_score) VALUES
    ('Goa', 'STATE', 'Goa', 15.299326, 74.123993, 100),
    ('Manali', 'CITY', 'Himachal Pradesh', 32.239040, 77.188713, 95),
    ('Jaipur', 'CITY', 'Rajasthan', 26.912434, 75.787270, 92),
    ('Udaipur', 'CITY', 'Rajasthan', 24.585445, 73.712479, 88),
    ('Alleppey', 'CITY', 'Kerala', 9.498067, 76.338753, 90),
    ('Shimla', 'CITY', 'Himachal Pradesh', 31.104815, 77.173401, 87),
    ('Munnar', 'CITY', 'Kerala', 10.088830, 77.059784, 85),
    ('Varanasi', 'CITY', 'Uttar Pradesh', 25.317645, 82.987289, 83),
    ('Coorg', 'DISTRICT', 'Karnataka', 12.336820, 75.806980, 82),
    ('Rishikesh', 'CITY', 'Uttarakhand', 30.086928, 78.267639, 80),
    ('Ooty', 'CITY', 'Tamil Nadu', 11.410500, 76.695221, 78),
    ('Darjeeling', 'CITY', 'West Bengal', 27.041050, 88.263494, 76),
    ('Leh', 'CITY', 'Ladakh', 34.152588, 77.577049, 75),
    ('Agra', 'CITY', 'Uttar Pradesh', 27.176670, 78.008072, 93),
    ('Pondicherry', 'CITY', 'Puducherry', 11.934891, 79.829799, 79),
    ('Hampi', 'LANDMARK', 'Karnataka', 15.335012, 76.460075, 70),
    ('Andaman Islands', 'LANDMARK', 'Andaman and Nicobar', 11.740751, 92.659264, 73),
    ('Jodhpur', 'CITY', 'Rajasthan', 26.238947, 73.024309, 74),
    ('Nainital', 'CITY', 'Uttarakhand', 29.380300, 79.454521, 72),
    ('Kodaikanal', 'CITY', 'Tamil Nadu', 10.237440, 77.489108, 71)
ON CONFLICT DO NOTHING;
```

---

## 14. Cross-Module FK Relationship Map

This is the **single biggest advantage of the modular monolith** over microservices. All these foreign keys are enforced by PostgreSQL at the database level, giving us guaranteed referential integrity with zero eventual-consistency headaches.

### Complete Foreign Key Map

| Source Table | Source Column | → Target Table | Target Column | Relationship |
|:---|:---|:---|:---|:---|
| **User → Auth** | | | | |
| `user_profiles` | `user_id` | `auth_users` | `id` | 1:1 profile per user |
| `user_host_verifications` | `user_id` | `auth_users` | `id` | 1:1 KYC per host |
| `user_host_verifications` | `verified_by` | `auth_users` | `id` | Admin who verified |
| `user_payout_accounts` | `user_id` | `auth_users` | `id` | Host payout destinations |
| **Auth internal** | | | | |
| `auth_refresh_tokens` | `user_id` | `auth_users` | `id` | Active sessions |
| **Property → Auth** | | | | |
| `prop_properties` | `host_user_id` | `auth_users` | `id` | Host who owns listing |
| **Property internal** | | | | |
| `prop_pricing` | `property_id` | `prop_properties` | `id` | 1:1 pricing |
| `prop_amenities` | `property_id` | `prop_properties` | `id` | Many amenities |
| `prop_house_rules` | `property_id` | `prop_properties` | `id` | Many rules |
| `prop_media` | `property_id` | `prop_properties` | `id` | Many photos/videos |
| `prop_seasonal_pricing` | `property_id` | `prop_properties` | `id` | Many seasonal overrides |
| **Search → Property** | | | | |
| `search_availability_calendar` | `property_id` | `prop_properties` | `id` | Availability per property |
| **Booking → Auth + Property** | | | | |
| `book_bookings` | `property_id` | `prop_properties` | `id` | Booked property |
| `book_bookings` | `guest_user_id` | `auth_users` | `id` | Guest who booked |
| `book_bookings` | `host_user_id` | `auth_users` | `id` | Host of property |
| `book_bookings` | `cancelled_by` | `auth_users` | `id` | Who cancelled |
| **Booking internal** | | | | |
| `book_status_history` | `booking_id` | `book_bookings` | `id` | Status audit trail |
| `book_status_history` | `changed_by` | `auth_users` | `id` | Who changed status |
| **Payment → Booking + Auth + User** | | | | |
| `pay_payment_orders` | `booking_id` | `book_bookings` | `id` | Payment for booking |
| `pay_escrow_holds` | `payment_order_id` | `pay_payment_orders` | `id` | Escrow on payment |
| `pay_escrow_holds` | `booking_id` | `book_bookings` | `id` | Escrow for booking |
| `pay_host_payouts` | `host_user_id` | `auth_users` | `id` | Payout recipient |
| `pay_host_payouts` | `booking_id` | `book_bookings` | `id` | Payout for booking |
| `pay_host_payouts` | `payout_account_id` | `user_payout_accounts` | `id` | ⭐ **Cross-module FK** |
| `pay_transaction_ledger` | `booking_id` | `book_bookings` | `id` | Ledger entry for booking |
| `pay_gst_invoices` | `booking_id` | `book_bookings` | `id` | GST invoice for booking |
| **Review → Booking + Property + Auth** | | | | |
| `review_reviews` | `booking_id` | `book_bookings` | `id` | Review for booking |
| `review_reviews` | `property_id` | `prop_properties` | `id` | Reviewed property |
| `review_reviews` | `reviewer_user_id` | `auth_users` | `id` | Who wrote the review |
| `review_reviews` | `reviewee_user_id` | `auth_users` | `id` | Who is being reviewed |
| **Review internal** | | | | |
| `review_category_ratings` | `review_id` | `review_reviews` | `id` | Category breakdown |
| `review_windows` | `booking_id` | `book_bookings` | `id` | Review window |
| `review_property_aggregates` | `property_id` | `prop_properties` | `id` | Aggregate ratings |
| **Notification → Auth** | | | | |
| `notif_logs` | `user_id` | `auth_users` | `id` | Notification recipient |
| `notif_logs` | `template_id` | `notif_templates` | `id` | Template used |
| `notif_user_preferences` | `user_id` | `auth_users` | `id` | User opt-in/out |
| **Explore → Property** | | | | |
| `explore_ai_response_cache` | `property_id` | `prop_properties` | `id` | AI guide for property |
| **Admin → Auth** | | | | |
| `admin_audit_logs` | `admin_user_id` | `auth_users` | `id` | Admin who acted |

### Cross-Module FK Dependency Graph

```mermaid
flowchart LR
    AUTH["auth_users<br/>(Central Identity)"]

    AUTH --> USER_PROF["user_profiles"]
    AUTH --> USER_KYC["user_host_verifications"]
    AUTH --> USER_PAY["user_payout_accounts"]
    AUTH --> PROP["prop_properties"]
    AUTH --> BOOK["book_bookings"]
    AUTH --> NOTIF["notif_logs"]
    AUTH --> ADMIN["admin_audit_logs"]
    AUTH --> REVIEW["review_reviews"]

    PROP --> SEARCH["search_availability_calendar"]
    PROP --> BOOK
    PROP --> REVIEW
    PROP --> REVIEW_AGG["review_property_aggregates"]
    PROP --> EXPLORE_AI["explore_ai_response_cache"]

    BOOK --> PAY_ORD["pay_payment_orders"]
    BOOK --> PAY_ESCROW["pay_escrow_holds"]
    BOOK --> PAY_PAYOUT["pay_host_payouts"]
    BOOK --> PAY_LEDGER["pay_transaction_ledger"]
    BOOK --> PAY_GST["pay_gst_invoices"]
    BOOK --> REVIEW
    BOOK --> REVIEW_WIN["review_windows"]
    BOOK --> BOOK_HIST["book_status_history"]

    USER_PAY -->|"⭐ Cross-module FK"| PAY_PAYOUT

    style AUTH fill:#4f46e5,stroke:#3730a3,color:#fff
    style USER_PAY fill:#059669,stroke:#047857,color:#fff
    style PAY_PAYOUT fill:#059669,stroke:#047857,color:#fff
```

> [!CAUTION]
> **`auth_users` is the root entity.** It has the most inbound FKs. Deleting a user cascades through profiles, verifications, bookings, reviews, notifications, and audit logs. In production, users are **soft-deleted** (`is_active = false`) rather than hard-deleted to preserve financial and audit records.

### Table Count Summary

| Module | Tables | Enums | Total Indexes |
|:---|:---|:---|:---|
| Auth | 3 | 1 | 7 |
| User | 3 | 2 | 5 |
| Property | 6 | 5 | 11 |
| Search | 2 | 0 | 5 |
| Booking | 2 | 2 | 7 |
| Payment | 5 | 5 | 11 |
| Review | 4 | 2 | 7 |
| Notification | 3 | 2 | 4 |
| Explore | 3 | 2 | 9 |
| Admin | 1 | 0 | 4 |
| **Total** | **32** | **21** | **70** |

---

> [!TIP]
> **Why a single database works for TravellGo:**
> - **ACID across modules** — A booking creation that updates availability, creates a payment order, and sends a notification all happen in one transaction.
> - **Real foreign keys** — The database enforces that you can't book a non-existent property or pay for a non-existent booking.
> - **Simple queries** — The search module joins `prop_properties`, `prop_pricing`, and `review_property_aggregates` in one SQL query across three modules.
> - **No data sync** — Zero risk of stale reads or eventual consistency bugs.
> - **Easy refactoring** — When a module is extracted to a microservice later, the FK is replaced with an application-level check and an async event.
