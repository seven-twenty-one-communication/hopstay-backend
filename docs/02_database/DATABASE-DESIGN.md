# Indian Travelgo: Unified Relational Database Architecture & DDL Specification
**Platform**: Indian Travelgo (*Stay. Explore. Ride. Discover. All in One Place*)  
**Database**: PostgreSQL 16 LTS with PostGIS 3.4, pgcrypto, and pg_trgm  
**Document**: Production Schema Specification & Complete DDL  
**Path**: `docs/02_database/DATABASE-DESIGN.md`  
**Status**: APPROVED / PRODUCTION-READY  

---

## 1. Database Architecture & Design Standards

### 1.1 Structural Foundations
- **Target Engine**: PostgreSQL 16.2+
- **Extensions**:
  - `postgis`: Enables geospatial data types (`GEOMETRY(Point, 4326)`), R-tree GIST indexing, and spatial calculations (`ST_DWithin`, `ST_DistanceSphere`).
  - `pgcrypto`: Hardware-accelerated UUIDv4 generation (`gen_random_uuid()`) and hashing routines.
  - `pg_trgm`: Trigram fuzzy string indexing for lightning-fast zero-cost internal autocomplete on destinations, cities, and attractions.
- **Monetary Convention**: Every monetary value is stored as `BIGINT` representing Indian Paise (1 INR = 100 Paise).
  - Floating-point columns (`FLOAT`, `DOUBLE`, `REAL`) are strictly banned from financial and tariff columns.
- **Timestamp Standard**: All temporal timestamps are stored in UTC with timezone offset (`TIMESTAMPTZ`), defaulting to `CURRENT_TIMESTAMP`.
- **Soft Deletion & Auditability**: Core business records carry `is_active` or state flags along with `created_at` and `updated_at`. Financial ledger entries (`pay_ledger_entries`) are strictly append-only (immutable).

---

## 2. PostgreSQL 16 Complete DDL Specification

```sql
-- ============================================================================
-- SCRIPT: V1_to_V10_travellgo_master_ddl.sql
-- TARGET: PostgreSQL 16
-- DESCRIPTION: Complete Unified DDL for Indian Travelgo Modular Monolith
-- ============================================================================

-- ============================================================================
-- SECTION 1: EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- SECTION 2: ENUM TYPES
-- ============================================================================
CREATE TYPE auth_role_enum AS ENUM (
    'ROLE_GUEST',
    'ROLE_HOST',
    'ROLE_VEHICLE_PROVIDER',
    'ROLE_ADMIN_OPS',
    'ROLE_ADMIN_FINANCE',
    'ROLE_SUPER_ADMIN'
);

CREATE TYPE kyc_status_enum AS ENUM (
    'PENDING',
    'VERIFIED',
    'REJECTED',
    'EXPIRED'
);

CREATE TYPE property_type_enum AS ENUM (
    'HAVELI',
    'HOUSEBOAT',
    'HOMESTAY',
    'VILLA',
    'FARMHOUSE',
    'HERITAGE_PALACE',
    'PLANTATION_BUNGALOW',
    'COTTAGE',
    'ECO_RESORT'
);

CREATE TYPE property_status_enum AS ENUM (
    'DRAFT',
    'UNDER_REVIEW',
    'ACTIVE',
    'PAUSED',
    'DELISTED'
);

CREATE TYPE vehicle_category_enum AS ENUM (
    'SCOOTER',
    'CRUISER_BIKE',
    'COMMUTER_BIKE',
    'HATCHBACK',
    'SEDAN',
    'SUV',
    'MUV'
);

CREATE TYPE vehicle_fuel_type_enum AS ENUM (
    'PETROL',
    'DIESEL',
    'ELECTRIC',
    'CNG'
);

CREATE TYPE transmission_type_enum AS ENUM (
    'MANUAL',
    'AUTOMATIC'
);

CREATE TYPE vehicle_status_enum AS ENUM (
    'AVAILABLE',
    'RENTED',
    'MAINTENANCE',
    'RETIRED'
);

CREATE TYPE booking_type_enum AS ENUM (
    'ACCOMMODATION',
    'VEHICLE'
);

CREATE TYPE booking_status_enum AS ENUM (
    'INITIATED',
    'PENDING_PAYMENT',
    'CONFIRMED',
    'ACTIVE',
    'COMPLETED',
    'CANCELLED',
    'REFUNDED'
);

CREATE TYPE pay_order_status_enum AS ENUM (
    'CREATED',
    'ATTEMPTED',
    'PAID',
    'FAILED',
    'EXPIRED',
    'REFUNDED'
);

CREATE TYPE pay_transaction_type_enum AS ENUM (
    'PAYMENT_CAPTURE',
    'ESCROW_HOLD',
    'ESCROW_RELEASE',
    'SECURITY_DEPOSIT_HOLD',
    'SECURITY_DEPOSIT_REFUND',
    'SECURITY_DEPOSIT_DEDUCTION',
    'HOST_PAYOUT',
    'PROVIDER_PAYOUT',
    'TDS_DEDUCTION',
    'GST_REMITTANCE',
    'REFUND_CANCELLATION'
);

CREATE TYPE pay_payout_status_enum AS ENUM (
    'PENDING_ELIGIBILITY',
    'SCHEDULED',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'ON_HOLD'
);

CREATE TYPE inspection_type_enum AS ENUM (
    'PICKUP',
    'RETURN'
);

CREATE TYPE notif_channel_enum AS ENUM (
    'SMS',
    'WHATSAPP',
    'EMAIL',
    'PUSH',
    'IN_APP'
);

CREATE TYPE notif_status_enum AS ENUM (
    'QUEUED',
    'SENT',
    'FAILED',
    'DELIVERED'
);

CREATE TYPE dispute_status_enum AS ENUM (
    'OPEN',
    'UNDER_INVESTIGATION',
    'RESOLVED_GUEST',
    'RESOLVED_PARTNER',
    'SPLIT'
);

-- ============================================================================
-- SECTION 3: AUTHENTICATION MODULE (auth_)
-- ============================================================================
CREATE TABLE auth_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_e164 VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(255) UNIQUE,
    is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    roles auth_role_enum[] NOT NULL DEFAULT '{ROLE_GUEST}',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_phone_e164 CHECK (phone_e164 ~ '^\+91[6-9][0-9]{9}$')
);

CREATE INDEX idx_auth_users_phone ON auth_users(phone_e164);
CREATE INDEX idx_auth_users_email ON auth_users(email);

CREATE TABLE auth_refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    family_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    version INT NOT NULL DEFAULT 1,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_tokens_hash ON auth_refresh_tokens(token_hash);
CREATE INDEX idx_auth_tokens_family ON auth_refresh_tokens(family_id);

CREATE TABLE auth_otp_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_e164 VARCHAR(15) NOT NULL,
    purpose VARCHAR(32) NOT NULL, -- LOGIN, SIGNUP, HANDOVER_SIGNATURE
    ip_address VARCHAR(45) NOT NULL,
    is_consumed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_otp_phone ON auth_otp_logs(phone_e164, created_at);

-- ============================================================================
-- SECTION 4: USER & COMPLIANCE MODULE (user_)
-- ============================================================================
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
    first_name VARCHAR(64) NOT NULL,
    last_name VARCHAR(64) NOT NULL,
    avatar_url TEXT,
    emergency_contact_phone VARCHAR(15),
    state_code VARCHAR(2) NOT NULL, -- 2-letter Indian State code (e.g., RJ, GA, MH)
    city VARCHAR(64) NOT NULL,
    pincode VARCHAR(6) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_kyc_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    pan_number VARCHAR(10) NOT NULL UNIQUE,
    pan_holder_name VARCHAR(128) NOT NULL,
    aadhaar_masked VARCHAR(12) NOT NULL, -- XXXXXXXX1234
    driving_license_number VARCHAR(32),
    dl_expiry_date DATE,
    dl_front_image_url TEXT,
    commercial_permit_number VARCHAR(64),
    commercial_permit_url TEXT,
    status kyc_status_enum NOT NULL DEFAULT 'PENDING',
    rejection_reason TEXT,
    verified_by UUID REFERENCES auth_users(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_pan_format CHECK (pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
    CONSTRAINT chk_aadhaar_mask CHECK (aadhaar_masked ~ '^XXXXXXXX[0-9]{4}$')
);

CREATE INDEX idx_user_kyc_user ON user_kyc_verifications(user_id);

CREATE TABLE user_bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    account_holder_name VARCHAR(128) NOT NULL,
    account_number_encrypted TEXT NOT NULL, -- AES-256-GCM Encrypted
    ifsc_code VARCHAR(11) NOT NULL CHECK (ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
    bank_name VARCHAR(128) NOT NULL,
    branch_name VARCHAR(128),
    is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_bank_user ON user_bank_accounts(user_id);

CREATE TABLE user_consent_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    consent_type VARCHAR(64) NOT NULL, -- DPDP_PRIVACY_POLICY, GEOLOCATION, TERMS_OF_SERVICE
    consent_version VARCHAR(16) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT NOT NULL,
    consented_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_consent_user ON user_consent_logs(user_id);

-- ============================================================================
-- SECTION 5: ZERO-COST LOCATION & GEOGRAPHY MODULE (loc_)
-- ============================================================================
CREATE TABLE loc_states (
    code VARCHAR(2) PRIMARY KEY, -- 'RJ', 'GA', 'KL', 'HP', 'UK'
    name VARCHAR(64) NOT NULL UNIQUE,
    gst_state_code VARCHAR(2) NOT NULL UNIQUE -- '08' for RJ, '30' for GA, etc.
);

CREATE TABLE loc_cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_code VARCHAR(2) NOT NULL REFERENCES loc_states(code) ON DELETE RESTRICT,
    name VARCHAR(64) NOT NULL,
    slug VARCHAR(64) NOT NULL UNIQUE,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_cities_geom ON loc_cities USING GIST(coordinates);
CREATE INDEX idx_loc_cities_name_trgm ON loc_cities USING GIN(name gin_trgm_ops);

CREATE TABLE loc_destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES loc_cities(id) ON DELETE RESTRICT,
    name VARCHAR(128) NOT NULL,
    slug VARCHAR(128) NOT NULL UNIQUE,
    overview_text TEXT NOT NULL,
    best_time_to_visit VARCHAR(64),
    banner_image_url TEXT NOT NULL,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_destinations_geom ON loc_destinations USING GIST(coordinates);
CREATE INDEX idx_loc_destinations_name_trgm ON loc_destinations USING GIN(name gin_trgm_ops);

CREATE TABLE loc_attractions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    destination_id UUID NOT NULL REFERENCES loc_destinations(id) ON DELETE RESTRICT,
    name VARCHAR(128) NOT NULL,
    category VARCHAR(64) NOT NULL, -- BEACH, FORT, TEMPLE, WATERFALL, MARKET
    description TEXT NOT NULL,
    entry_fee_paise BIGINT NOT NULL DEFAULT 0,
    opening_time TIME,
    closing_time TIME,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_attractions_geom ON loc_attractions USING GIST(coordinates);
CREATE INDEX idx_loc_attractions_name_trgm ON loc_attractions USING GIN(name gin_trgm_ops);

-- ============================================================================
-- SECTION 6: ACCOMMODATION PROPERTY MODULE (prop_)
-- ============================================================================
CREATE TABLE prop_properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    host_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    city_id UUID NOT NULL REFERENCES loc_cities(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    property_type property_type_enum NOT NULL,
    status property_status_enum NOT NULL DEFAULT 'DRAFT',
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255),
    pincode VARCHAR(6) NOT NULL,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    base_tariff_paise BIGINT NOT NULL CHECK (base_tariff_paise > 0),
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0,
    max_guests INT NOT NULL CHECK (max_guests > 0),
    num_bedrooms INT NOT NULL CHECK (num_bedrooms > 0),
    num_beds INT NOT NULL CHECK (num_beds > 0),
    num_bathrooms INT NOT NULL CHECK (num_bathrooms > 0),
    house_rules TEXT[] NOT NULL DEFAULT '{}', -- VEG_ONLY, NO_ALCOHOL, SHOES_OFF, COUPLES_FRIENDLY
    check_in_time TIME NOT NULL DEFAULT '14:00:00',
    check_out_time TIME NOT NULL DEFAULT '11:00:00',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prop_properties_geom ON prop_properties USING GIST(coordinates);
CREATE INDEX idx_prop_properties_host ON prop_properties(host_id);
CREATE INDEX idx_prop_properties_city ON prop_properties(city_id);
CREATE INDEX idx_prop_properties_status ON prop_properties(status);
CREATE INDEX idx_prop_properties_title_trgm ON prop_properties USING GIN(title gin_trgm_ops);

CREATE TABLE prop_amenities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    code VARCHAR(64) NOT NULL, -- WIFI, POOL, POWER_BACKUP, AC, PARKING, KITCHEN
    display_name VARCHAR(64) NOT NULL,
    CONSTRAINT uq_prop_amenity UNIQUE (property_id, code)
);

CREATE TABLE prop_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    caption VARCHAR(128),
    display_order INT NOT NULL DEFAULT 0,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prop_photos_prop ON prop_photos(property_id, display_order);

CREATE TABLE prop_pricing_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    name VARCHAR(64) NOT NULL, -- DIWALI_SURGE, NEW_YEAR_SURGE, WEEKEND
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    multiplier_percent INT NOT NULL CHECK (multiplier_percent >= 50 AND multiplier_percent <= 500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_prop_pricing_dates CHECK (end_date >= start_date)
);

CREATE INDEX idx_prop_pricing_prop ON prop_pricing_rules(property_id, start_date, end_date);

CREATE TABLE prop_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    blocked_date DATE NOT NULL,
    reason VARCHAR(64) NOT NULL, -- BOOKED, MAINTENANCE, HOST_BLOCKED
    booking_id UUID, -- Will link to book_bookings(id)
    CONSTRAINT uq_prop_date UNIQUE (property_id, blocked_date)
);

CREATE INDEX idx_prop_avail_date ON prop_availability(property_id, blocked_date);

-- ============================================================================
-- SECTION 7: COMMERCIAL VEHICLE RENTAL MODULE (veh_)
-- ============================================================================
CREATE TABLE veh_hubs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    city_id UUID NOT NULL REFERENCES loc_cities(id) ON DELETE RESTRICT,
    name VARCHAR(128) NOT NULL,
    address TEXT NOT NULL,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    contact_phone VARCHAR(15) NOT NULL,
    operating_hours_open TIME NOT NULL DEFAULT '07:00:00',
    operating_hours_close TIME NOT NULL DEFAULT '22:00:00',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_hubs_geom ON veh_hubs USING GIST(coordinates);
CREATE INDEX idx_veh_hubs_provider ON veh_hubs(provider_id);

CREATE TABLE veh_vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    hub_id UUID NOT NULL REFERENCES veh_hubs(id) ON DELETE RESTRICT,
    registration_number VARCHAR(16) NOT NULL UNIQUE,
    category vehicle_category_enum NOT NULL,
    brand VARCHAR(64) NOT NULL,
    model VARCHAR(64) NOT NULL,
    manufacturing_year INT NOT NULL CHECK (manufacturing_year >= 2015),
    fuel_type vehicle_fuel_type_enum NOT NULL,
    transmission transmission_type_enum NOT NULL,
    daily_rate_paise BIGINT NOT NULL CHECK (daily_rate_paise > 0),
    security_deposit_paise BIGINT NOT NULL CHECK (security_deposit_paise >= 0),
    free_km_per_day INT NOT NULL DEFAULT 150,
    extra_km_charge_paise BIGINT NOT NULL DEFAULT 1000, -- ₹10.00/km
    status vehicle_status_enum NOT NULL DEFAULT 'AVAILABLE',
    cover_photo_url TEXT NOT NULL,
    photos TEXT[] NOT NULL DEFAULT '{}',
    is_commercial_permit_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_veh_reg_format CHECK (registration_number ~ '^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$')
);

CREATE INDEX idx_veh_vehicles_hub ON veh_vehicles(hub_id);
CREATE INDEX idx_veh_vehicles_cat ON veh_vehicles(category);
CREATE INDEX idx_veh_vehicles_status ON veh_vehicles(status);

CREATE TABLE veh_inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES veh_vehicles(id) ON DELETE RESTRICT,
    booking_id UUID NOT NULL, -- Links to book_bookings(id)
    inspection_type inspection_type_enum NOT NULL,
    odometer_reading_km INT NOT NULL CHECK (odometer_reading_km >= 0),
    fuel_percentage INT NOT NULL CHECK (fuel_percentage >= 0 AND fuel_percentage <= 100),
    photo_front_url TEXT NOT NULL,
    photo_back_url TEXT NOT NULL,
    photo_left_url TEXT NOT NULL,
    photo_right_url TEXT NOT NULL,
    notes TEXT,
    handover_otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
    inspected_by UUID NOT NULL REFERENCES auth_users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_insp_booking ON veh_inspections(booking_id);

-- ============================================================================
-- SECTION 8: BOOKINGS & RESERVATIONS MODULE (book_)
-- ============================================================================
CREATE TABLE book_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference VARCHAR(16) NOT NULL UNIQUE,
    guest_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    booking_type booking_type_enum NOT NULL,
    status booking_status_enum NOT NULL DEFAULT 'INITIATED',
    base_amount_paise BIGINT NOT NULL CHECK (base_amount_paise > 0),
    seasonal_surge_paise BIGINT NOT NULL DEFAULT 0,
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0,
    gst_section_9_5_paise BIGINT NOT NULL DEFAULT 0,
    security_deposit_paise BIGINT NOT NULL DEFAULT 0,
    total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_book_bookings_guest ON book_bookings(guest_id);
CREATE INDEX idx_book_bookings_status ON book_bookings(status);
CREATE INDEX idx_book_bookings_ref ON book_bookings(booking_reference);

CREATE TABLE book_property_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES book_bookings(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    num_guests INT NOT NULL CHECK (num_guests > 0),
    special_requests TEXT,
    actual_check_in_at TIMESTAMPTZ,
    actual_check_out_at TIMESTAMPTZ,
    CONSTRAINT chk_reservation_dates CHECK (check_out_date > check_in_date)
);

CREATE INDEX idx_book_prop_res_prop ON book_property_reservations(property_id, check_in_date, check_out_date);

CREATE TABLE book_vehicle_rentals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES book_bookings(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES veh_vehicles(id) ON DELETE RESTRICT,
    hub_id UUID NOT NULL REFERENCES veh_hubs(id) ON DELETE RESTRICT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    helmet_count INT NOT NULL DEFAULT 1,
    driving_license_verified BOOLEAN NOT NULL DEFAULT FALSE,
    pickup_inspection_id UUID REFERENCES veh_inspections(id),
    return_inspection_id UUID REFERENCES veh_inspections(id),
    CONSTRAINT chk_rental_times CHECK (end_time > start_time)
);

CREATE INDEX idx_book_veh_rent_veh ON book_vehicle_rentals(vehicle_id, start_time, end_time);

CREATE TABLE book_cancellations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES book_bookings(id) ON DELETE RESTRICT,
    cancelled_by UUID NOT NULL REFERENCES auth_users(id),
    reason TEXT NOT NULL,
    cancellation_fee_paise BIGINT NOT NULL DEFAULT 0,
    refund_amount_paise BIGINT NOT NULL DEFAULT 0,
    cancelled_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- SECTION 9: PAYMENT & FINANCIAL LEDGER MODULE (pay_)
-- ============================================================================
CREATE TABLE pay_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    rzp_order_id VARCHAR(64) NOT NULL UNIQUE,
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    status pay_order_status_enum NOT NULL DEFAULT 'CREATED',
    receipt_reference VARCHAR(64) NOT NULL UNIQUE,
    attempts INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_orders_booking ON pay_orders(booking_id);
CREATE INDEX idx_pay_orders_rzp ON pay_orders(rzp_order_id);

CREATE TABLE pay_webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR(128) NOT NULL UNIQUE,
    event_type VARCHAR(64) NOT NULL,
    rzp_payment_id VARCHAR(64),
    rzp_order_id VARCHAR(64),
    payload_json JSONB NOT NULL,
    is_processed BOOLEAN NOT NULL DEFAULT FALSE,
    processed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_webhook_event ON pay_webhook_logs(event_id);

CREATE TABLE pay_ledger_accounts (
    account_code VARCHAR(16) PRIMARY KEY,
    account_name VARCHAR(128) NOT NULL,
    account_type VARCHAR(32) NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
    normal_balance VARCHAR(6) NOT NULL CHECK (normal_balance IN ('DEBIT', 'CREDIT')),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pay_ledger_journals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_type pay_transaction_type_enum NOT NULL,
    reference_id UUID NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL UNIQUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_journals_ref ON pay_ledger_journals(reference_id);

CREATE TABLE pay_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_id UUID NOT NULL REFERENCES pay_ledger_journals(id) ON DELETE RESTRICT,
    account_code VARCHAR(16) NOT NULL REFERENCES pay_ledger_accounts(account_code) ON DELETE RESTRICT,
    debit_paise BIGINT NOT NULL DEFAULT 0 CHECK (debit_paise >= 0),
    credit_paise BIGINT NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ledger_balanced_line CHECK (
        (debit_paise > 0 AND credit_paise = 0) OR
        (credit_paise > 0 AND debit_paise = 0)
    )
);

CREATE INDEX idx_pay_entries_journal ON pay_ledger_entries(journal_id);
CREATE INDEX idx_pay_entries_account ON pay_ledger_entries(account_code);

CREATE TABLE pay_partner_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    partner_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    payout_type VARCHAR(32) NOT NULL CHECK (payout_type IN ('HOST_STAY', 'VEHICLE_PROVIDER', 'SECURITY_DEPOSIT_REFUND')),
    gross_amount_paise BIGINT NOT NULL CHECK (gross_amount_paise > 0),
    commission_amount_paise BIGINT NOT NULL DEFAULT 0,
    commission_gst_paise BIGINT NOT NULL DEFAULT 0,
    tds_amount_paise BIGINT NOT NULL DEFAULT 0,
    net_payout_paise BIGINT NOT NULL CHECK (net_payout_paise >= 0),
    eligible_at TIMESTAMPTZ NOT NULL,
    status pay_payout_status_enum NOT NULL DEFAULT 'PENDING_ELIGIBILITY',
    rzp_payout_id VARCHAR(64),
    failure_reason TEXT,
    dispatched_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_payouts_eligible ON pay_partner_payouts(status, eligible_at);
CREATE INDEX idx_pay_payouts_partner ON pay_partner_payouts(partner_id);

-- ============================================================================
-- SECTION 10: RATINGS & REVIEWS MODULE (review_)
-- ============================================================================
CREATE TABLE review_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES book_bookings(id) ON DELETE RESTRICT,
    author_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    property_id UUID REFERENCES prop_properties(id) ON DELETE RESTRICT,
    vehicle_id UUID REFERENCES veh_vehicles(id) ON DELETE RESTRICT,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    cleanliness_rating INT CHECK (cleanliness_rating >= 1 AND cleanliness_rating <= 5),
    accuracy_rating INT CHECK (accuracy_rating >= 1 AND accuracy_rating <= 5),
    location_rating INT CHECK (location_rating >= 1 AND location_rating <= 5),
    value_rating INT CHECK (value_rating >= 1 AND value_rating <= 5),
    review_text TEXT NOT NULL,
    is_verified_stay BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_review_target CHECK (
        (property_id IS NOT NULL AND vehicle_id IS NULL) OR
        (vehicle_id IS NOT NULL AND property_id IS NULL)
    )
);

CREATE INDEX idx_review_prop ON review_reviews(property_id);
CREATE INDEX idx_review_veh ON review_reviews(vehicle_id);

CREATE TABLE review_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL UNIQUE REFERENCES review_reviews(id) ON DELETE CASCADE,
    responder_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    response_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- SECTION 11: NOTIFICATION MODULE (notif_)
-- ============================================================================
CREATE TABLE notif_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_code VARCHAR(64) NOT NULL UNIQUE,
    channel notif_channel_enum NOT NULL,
    dlt_template_id VARCHAR(64), -- Fast2SMS Indian DLT template ID
    title_template TEXT,
    body_template TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notif_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES notif_templates(id),
    channel notif_channel_enum NOT NULL,
    recipient_destination VARCHAR(255) NOT NULL, -- phone or email
    title VARCHAR(255),
    message TEXT NOT NULL,
    status notif_status_enum NOT NULL DEFAULT 'QUEUED',
    error_details TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notif_user ON notif_notifications(user_id, status);

-- ============================================================================
-- SECTION 12: AI TRAVEL ASSISTANT MODULE (askme_)
-- ============================================================================
CREATE TABLE askme_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth_users(id) ON DELETE SET NULL,
    session_id VARCHAR(64) NOT NULL,
    destination_city_id UUID REFERENCES loc_cities(id),
    title VARCHAR(128) NOT NULL DEFAULT 'Trip Planning',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_askme_conv_user ON askme_conversations(user_id);

CREATE TABLE askme_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES askme_conversations(id) ON DELETE CASCADE,
    sender_type VARCHAR(16) NOT NULL CHECK (sender_type IN ('USER', 'ASSISTANT', 'SYSTEM')),
    message_text TEXT NOT NULL,
    rag_context_json JSONB,
    tokens_consumed INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_askme_msg_conv ON askme_messages(conversation_id);

CREATE TABLE askme_cached_queries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    query_hash VARCHAR(64) NOT NULL UNIQUE,
    prompt_query TEXT NOT NULL,
    response_json JSONB NOT NULL,
    destination_id UUID REFERENCES loc_destinations(id),
    hit_count INT NOT NULL DEFAULT 1,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_askme_cache_hash ON askme_cached_queries(query_hash);

-- ============================================================================
-- SECTION 13: PLATFORM ADMINISTRATION & GOVERNANCE (admin_)
-- ============================================================================
CREATE TABLE admin_commission_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_type booking_type_enum NOT NULL,
    partner_id UUID REFERENCES user_profiles(id), -- Specific partner override or global if null
    property_id UUID REFERENCES prop_properties(id),
    commission_percent NUMERIC(5,2) NOT NULL CHECK (commission_percent >= 0.00 AND commission_percent <= 30.00),
    effective_from DATE NOT NULL,
    effective_to DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID NOT NULL REFERENCES auth_users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_comm_lookup ON admin_commission_rules(service_type, partner_id, is_active);

CREATE TABLE admin_disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    raised_by UUID NOT NULL REFERENCES auth_users(id),
    dispute_category VARCHAR(64) NOT NULL, -- VEHICLE_DAMAGE, STAY_AMENITY_MISMATCH, CANCELLATION
    claim_amount_paise BIGINT NOT NULL CHECK (claim_amount_paise >= 0),
    evidence_urls TEXT[] NOT NULL DEFAULT '{}',
    status dispute_status_enum NOT NULL DEFAULT 'OPEN',
    resolution_notes TEXT,
    resolved_by UUID REFERENCES auth_users(id),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_disputes_booking ON admin_disputes(booking_id);

CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID NOT NULL REFERENCES auth_users(id),
    action VARCHAR(64) NOT NULL, -- KYC_APPROVAL, ESCROW_FORCE_RELEASE, COMMISSION_CHANGE
    entity_name VARCHAR(64) NOT NULL,
    entity_id UUID NOT NULL,
    before_state JSONB,
    after_state JSONB,
    ip_address VARCHAR(45) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_audit_actor ON admin_audit_logs(actor_id, created_at);
```

---

## 3. Seed Master Data: Chart of Accounts & Indian Destination Geography

```sql
-- Seed Chart of Accounts
INSERT INTO pay_ledger_accounts (account_code, account_name, account_type, normal_balance, description) VALUES
('1010', 'RAZORPAY_GATEWAY_CLEARING', 'ASSET', 'DEBIT', 'Funds cleared through Razorpay Gateway awaiting settlement'),
('1020', 'HDFC_OPERATING_ESCROW_BANK', 'ASSET', 'DEBIT', 'Scheduled commercial bank operating nodal escrow account'),
('2010', 'GUEST_ESCROW_LIABILITY_STAYS', 'LIABILITY', 'CREDIT', 'Guest funds held for accommodation hosts pending check-in + 24h'),
('2020', 'GUEST_ESCROW_LIABILITY_VEHICLES', 'LIABILITY', 'CREDIT', 'Guest funds held for vehicle fleet operators pending return'),
('2030', 'GUEST_SECURITY_DEPOSIT_ESCROW', 'LIABILITY', 'CREDIT', 'Refundable vehicle security deposits held in escrow'),
('2040', 'HOST_PAYABLE_LEDGER', 'LIABILITY', 'CREDIT', 'Host payout balance eligible for bank transfer'),
('2050', 'VEHICLE_PROVIDER_PAYABLE_LEDGER', 'LIABILITY', 'CREDIT', 'Vehicle provider payout balance eligible for bank transfer'),
('2060', 'TDS_SECTION_194O_PAYABLE', 'LIABILITY', 'CREDIT', 'Income Tax Section 194-O TDS withheld for Government Challan ITNS-281'),
('2070', 'GST_SECTION_9_5_PAYABLE', 'LIABILITY', 'CREDIT', 'GST Section 9(5) ECO accommodation tax payable to Government'),
('2080', 'GST_ON_COMMISSION_PAYABLE', 'LIABILITY', 'CREDIT', 'Output 18% GST collected on platform commission'),
('4010', 'COMMISSION_REVENUE_STAYS', 'REVENUE', 'CREDIT', 'Platform 8% commission earned on accommodation stays'),
('4020', 'COMMISSION_REVENUE_VEHICLES', 'REVENUE', 'CREDIT', 'Platform commission earned on commercial vehicle rentals'),
('4030', 'PLATFORM_CONVENIENCE_FEE', 'REVENUE', 'CREDIT', 'Platform convenience fees earned on guest bookings');

-- Seed Indian States
INSERT INTO loc_states (code, name, gst_state_code) VALUES
('RJ', 'Rajasthan', '08'),
('GA', 'Goa', '30'),
('KL', 'Kerala', '32'),
('HP', 'Himachal Pradesh', '02'),
('UK', 'Uttarakhand', '05'),
('MH', 'Maharashtra', '27'),
('KA', 'Karnataka', '29');

-- Seed Key Tourist Cities with PostGIS Coordinates
INSERT INTO loc_cities (id, state_code, name, slug, coordinates) VALUES
('a0000000-0000-0000-0000-000000000001', 'GA', 'North Goa', 'north-goa', ST_SetSRID(ST_MakePoint(73.7438, 15.5494), 4326)),
('a0000000-0000-0000-0000-000000000002', 'RJ', 'Jaipur', 'jaipur', ST_SetSRID(ST_MakePoint(75.7873, 26.9124), 4326)),
('a0000000-0000-0000-0000-000000000003', 'RJ', 'Udaipur', 'udaipur', ST_SetSRID(ST_MakePoint(73.7125, 24.5854), 4326)),
('a0000000-0000-0000-0000-000000000004', 'HP', 'Manali', 'manali', ST_SetSRID(ST_MakePoint(77.1892, 32.2432), 4326)),
('a0000000-0000-0000-0000-000000000005', 'UK', 'Rishikesh', 'rishikesh', ST_SetSRID(ST_MakePoint(78.2676, 30.0869), 4326)),
('a0000000-0000-0000-0000-000000000006', 'KL', 'Alleppey', 'alleppey', ST_SetSRID(ST_MakePoint(76.3388, 9.4981), 4326));

-- Seed Key Tourist Attractions for In-House Zero-Cost Exploration
INSERT INTO loc_attractions (destination_id, name, category, description, entry_fee_paise, opening_time, closing_time, coordinates) VALUES
((SELECT id FROM loc_cities WHERE slug = 'north-goa'), 'Anjuna Beach', 'BEACH', 'Famous for red laterite cliffs, trance music culture, and vibrant sunset flea markets.', 0, '06:00:00', '23:00:00', ST_SetSRID(ST_MakePoint(73.7438, 15.5804), 4326)),
((SELECT id FROM loc_cities WHERE slug = 'jaipur'), 'Amer Fort', 'FORT', 'Majestic hilltop Rajput fort with grand courtyards and Sheesh Mahal mirror mosaics.', 50000, '09:00:00', '18:00:00', ST_SetSRID(ST_MakePoint(75.8513, 26.9855), 4326)),
((SELECT id FROM loc_cities WHERE slug = 'udaipur'), 'City Palace', 'HERITAGE_PALACE', 'Grand palace complex on the banks of Lake Pichola exhibiting Mewar royalty architecture.', 30000, '09:30:00', '17:30:00', ST_SetSRID(ST_MakePoint(73.6835, 24.5764), 4326)),
((SELECT id FROM loc_cities WHERE slug = 'manali'), 'Solang Valley', 'ADVENTURE', 'Scenic high-altitude valley known for paragliding, zorbing, and winter snow sports.', 0, '08:00:00', '18:00:00', ST_SetSRID(ST_MakePoint(77.1578, 32.3166), 4326)),
((SELECT id FROM loc_cities WHERE slug = 'rishikesh'), 'Laxman Jhula & Ganga Aarti', 'SPIRITUAL', 'Iconic suspension bridge and divine evening Ganga Aarti at Triveni Ghat.', 0, '05:00:00', '21:00:00', ST_SetSRID(ST_MakePoint(78.3284, 30.1280), 4326)),
((SELECT id FROM loc_cities WHERE slug = 'alleppey'), 'Vembanad Backwaters', 'BACKWATERS', 'Tranquil palm-fringed backwater canals famous for traditional Kettuvallam houseboats.', 0, '06:00:00', '19:00:00', ST_SetSRID(ST_MakePoint(76.3524, 9.5840), 4326));
```
