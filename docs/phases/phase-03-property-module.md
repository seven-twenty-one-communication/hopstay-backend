# Phase 3: Property & Listing Module Documentation

> **TravellGo Modular Monolith**  
> Property listings lifecycle, Indian accommodation types, PostGIS spatial point auto-generation, multi-tier pricing, AWS S3 photo uploads, and admin listing moderation.

---

## 1. Objective

The primary objective of **Phase 3** is to build the listing management engine of **TravellGo**. TravellGo specializes in authentic Indian travel experiences across varied regional typologies (such as heritage Rajasthani Haveli, Kerala Backwater Houseboat, and Darjeeling Tea Estate Cottage).

This module delivers:
- Full lifecycle management for accommodation listings across 9 culturally authentic Indian property categories.
- Database enforcement of India's geographical bounding box (latitude 6.0° to 37.0° N, longitude 68.0° to 98.0° E) with automatic PostGIS `GEOMETRY(Point, 4326)` generation on listing creation and updates.
- Dynamic pricing infrastructure stored in paise: base per-night price, weekend surge, cleaning fee, and date-range seasonal pricing overrides (Diwali, Holi, New Year peak season).
- Amenities categorization (Basic, Standout, Safety) and Indian-specific house rules (`VEG_ONLY`, `NO_ALCOHOL`, `SHOES_OFF`, `NO_SMOKING`, `CUSTOM`).
- High-performance direct-to-S3 photo and video upload pipeline using AWS S3 Presigned URLs, enforcing a minimum of 5 gallery photos and 1 designated cover image.
- Host listing lifecycle state machine (`DRAFT` → `PENDING_APPROVAL` → `ACTIVE` or `REJECTED`), coupled with admin review controls and in-process Spring Events (`ListingApprovedEvent`, `ListingUpdatedEvent`).

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
- **Indian Property Types**: `HOMESTAY`, `HAVELI`, `HOUSEBOAT`, `FARMHOUSE`, `VILLA`, `TEA_ESTATE_COTTAGE`, `TREEHOUSE`, `APARTMENT`, `BUNGALOW`.
- **Database Schema**: Flyway migration `V4__create_property_tables.sql` creating:
  - `prop_properties` (Main listing with PostGIS `location` point column).
  - `prop_pricing` (Base price, weekend price, cleaning fee, service fee %, min/max nights).
  - `prop_amenities` (Categorized amenities with unique constraints).
  - `prop_house_rules` (Rule enums plus optional custom rule text).
  - `prop_media` (S3 URLs, display sequence order, cover image indicator).
  - `prop_seasonal_pricing` (Date range overrides with name and price in paise).
- **PostGIS Geo-Point Generation**:
  - Automatically constructing `ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)` via JPA entity lifecycle callbacks or PostgreSQL triggers.
- **Listing State Machine & Publishing Rules**:
  - Transition from `DRAFT` to `PENDING_APPROVAL` requires: verified host KYC, complete pricing, at least 5 photos with 1 cover image, valid address, and house rules.
  - Admin approval transitions listing to `ACTIVE` and publishes `ListingApprovedEvent`.
  - Host updates to published listings emit `ListingUpdatedEvent`.
- **Media Management**:
  - Presigned S3 PUT URL generation with key format `properties/{propertyId}/{uuid}.webp`.
  - Setting cover image and updating media display ordering.

### Out-of-Scope
- Consumer geo-spatial radius searching, polygon queries, and faceted filtering (Phase 4: Search Module).
- Availability calendar day-locking and double-booking concurrency control (Phase 4 & 5: Search & Booking Modules).
- Guest checkout, payments, and escrow disbursements (Phase 6: Payment Module).

---

## 3. Prerequisites (Phase Dependencies)

- **Phase 0, 1 & 2 Completed**:
  - PostGIS extension enabled in PostgreSQL (`V1__extensions.sql`).
  - `auth_users` table and JWT security filter active.
  - Host KYC verification operational; only users with `user_host_verifications.verification_status = 'VERIFIED'` are permitted to publish listings to `PENDING_APPROVAL`.
- S3 bucket `travellgo-property-photos` configured in MinIO / AWS S3.

---

## 4. Business Logic & Rules

### 4.1. Indian Property Types
The marketplace models authentic Indian regional stays via `prop_property_type`:
1. `HOMESTAY`: Family-run accommodations offering local hospitality and home-cooked meals.
2. `HAVELI`: Traditional heritage mansions, primarily in Rajasthan, Gujarat, and Old Delhi.
3. `HOUSEBOAT`: Kettuvallam houseboats in Kerala (Alleppey/Kumarakom) or Dal Lake Shikaras in Kashmir.
4. `FARMHOUSE`: Agricultural retreats and weekend farm stays in Punjab, Maharashtra, and Karnataka.
5. `VILLA`: Standalone luxury villas in holiday hubs (Goa, Lonavala, Alibaug).
6. `TEA_ESTATE_COTTAGE`: Colonial or modern cottages situated within tea plantations in Assam, Darjeeling, Munnar, or Nilgiris.
7. `TREEHOUSE`: Eco-stays elevated in canopy forests in Wayanad, Athirappilly, or Coorg.
8. `APARTMENT`: Urban furnished service apartments in metros (Bengaluru, Mumbai, Delhi-NCR).
9. `BUNGALOW`: Colonial and heritage standalone bungalows in hill stations (Shimla, Ooty, Mussoorie).

### 4.2. Geographical Bounding Box (India)
- Listings must physically exist within India:
  - Latitude: Between **6.0° N** and **37.0° N**
  - Longitude: Between **68.0° E** and **98.0° E**
- `location` column is defined as `GEOMETRY(Point, 4326)` where SRID 4326 represents standard WGS 84 GPS coordinates (longitude x, latitude y).

### 4.3. Pricing Rules (Stored in Paise)
- **Minimum Base Price**: ₹500/night (`50000` paise). Prevents spam/invalid listings.
- **Maximum Base Price**: ₹10,00,000/night (`100000000` paise).
- **Weekend Price**: Optional surge price applied on Friday and Saturday nights.
- **Cleaning Fee**: Flat fee in paise applied once per reservation.
- **Platform Service Fee**: Configured default `12.00%` (calculated on base + weekend accommodation total).
- **Seasonal Pricing**:
  - Overrides base price for specified date ranges (e.g., "Diwali Holiday 2026", "Pushkar Camel Fair", "Goa Sunburn Week").
  - Date ranges cannot overlap for the same property. End date must be strictly after start date.

### 4.4. Indian House Rules
Predefined cultural and standard house rules:
- `VEG_ONLY`: Strictly pure vegetarian premises (no non-veg cooking or consumption allowed).
- `NO_ALCOHOL`: Consumption of alcoholic beverages prohibited on premises.
- `SHOES_OFF`: Footwear must be removed before entering living areas.
- `NO_SMOKING`: Smoking strictly forbidden indoors.
- `NO_PETS` / `PETS_ALLOWED`: Pet policy.
- `NO_PARTIES`: Quiet residential area rules.
- `QUIET_HOURS`: Noise restrictions between 10:00 PM and 7:00 AM.
- `CUSTOM`: Host-provided textual rule (e.g., "Ganga Aarti quiet hours from 6 PM").

### 4.5. Listing State Machine
```mermaid
stateDiagram-v2
    [*] --> DRAFT: Host creates listing
    DRAFT --> PENDING_APPROVAL: Host submits for review (Must have KYC Verified, >=5 photos, 1 cover, pricing)
    PENDING_APPROVAL --> ACTIVE: Admin Approves
    PENDING_APPROVAL --> REJECTED: Admin Rejects (Reason provided)
    REJECTED --> DRAFT: Host edits listing
    ACTIVE --> INACTIVE: Host pauses listing
    INACTIVE --> ACTIVE: Host unpauses listing
    ACTIVE --> SUSPENDED: Admin flags violation
```

### 4.6. In-Process Event Publishing (Modular Monolith)
When an admin approves a listing:
```java
public record ListingApprovedEvent(
    UUID propertyId,
    UUID hostUserId,
    String propertyType,
    String city,
    Instant approvedAt
) {}
```
- Listened by `search` module (invalidates search caches) and `notification` module (sends SMS to host via Fast2SMS DLT).
When a host updates an active listing:
```java
public record ListingUpdatedEvent(
    UUID propertyId,
    Instant updatedAt
) {}
```

---

## 5. Database Changes (DDL, Flyway migration names, indexes)

### Migration File: `V4__create_property_tables.sql`

```sql
-- ============================================================================
-- Migration: V4__create_property_tables.sql
-- Description: Create Property Module Tables, Enums, and Spatial Indexes
-- Module: property (com.travellgo.property)
-- ============================================================================

-- 1. Create Enums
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

-- 2. Create Properties Table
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
    admin_rejection_reason TEXT,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    -- India bounding box (lat: 6.0 — 37.0, lon: 68.0 — 98.0)
    CONSTRAINT chk_prop_properties_latitude
        CHECK (latitude BETWEEN 6.0 AND 37.0),
    CONSTRAINT chk_prop_properties_longitude
        CHECK (longitude BETWEEN 68.0 AND 98.0),

    -- Capacity constraints
    CONSTRAINT chk_prop_properties_max_guests
        CHECK (max_guests > 0 AND max_guests <= 50),
    CONSTRAINT chk_prop_properties_bedrooms
        CHECK (num_bedrooms >= 0),
    CONSTRAINT chk_prop_properties_beds
        CHECK (num_beds > 0),
    CONSTRAINT chk_prop_properties_bathrooms
        CHECK (num_bathrooms >= 0),

    -- Indian pincode
    CONSTRAINT chk_prop_properties_pincode
        CHECK (pincode ~ '^\d{6}$')
);

COMMENT ON TABLE prop_properties IS 'Accommodation listings table with PostGIS location column';
COMMENT ON COLUMN prop_properties.location IS 'PostGIS Point (SRID 4326) generated from lon/lat';

-- 3. Create Property Pricing Table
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

    -- One-to-one with property
    CONSTRAINT uq_prop_pricing_property UNIQUE (property_id),

    -- Price validations (Min ₹500 = 50000 paise)
    CONSTRAINT chk_prop_pricing_base
        CHECK (base_price_paise >= 50000 AND base_price_paise <= 100000000),
    CONSTRAINT chk_prop_pricing_weekend
        CHECK (weekend_price_paise IS NULL OR weekend_price_paise >= 50000),
    CONSTRAINT chk_prop_pricing_cleaning
        CHECK (cleaning_fee_paise >= 0),
    CONSTRAINT chk_prop_pricing_service_fee
        CHECK (service_fee_percentage BETWEEN 0.00 AND 50.00),
    CONSTRAINT chk_prop_pricing_nights
        CHECK (min_nights > 0 AND max_nights >= min_nights)
);

COMMENT ON TABLE prop_pricing IS 'Pricing for a property. Amounts in paise (₹1 = 100)';

-- 4. Create Amenities Table
CREATE TABLE prop_amenities (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID                    NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    amenity_name        VARCHAR(50)             NOT NULL,
    amenity_category    prop_amenity_category   NOT NULL,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_prop_amenities_property_name UNIQUE (property_id, amenity_name)
);

-- 5. Create House Rules Table
CREATE TABLE prop_house_rules (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID            NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    rule_type           prop_rule_type  NOT NULL,
    custom_rule_text    VARCHAR(300),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_prop_house_rules_custom
        CHECK (rule_type != 'CUSTOM' OR custom_rule_text IS NOT NULL),
    CONSTRAINT uq_prop_house_rules_type
        UNIQUE (property_id, rule_type)
);

-- 6. Create Media Table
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

-- 7. Create Seasonal Pricing Table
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
        CHECK (price_per_night_paise >= 50000)
);

-- ============================================================================
-- Indexes for Property Module
-- ============================================================================

-- PostGIS GiST index for geo-spatial distance & boundary queries
CREATE INDEX idx_prop_properties_location
    ON prop_properties USING GIST (location);

-- Fast lookup for host listings dashboard
CREATE INDEX idx_prop_properties_host
    ON prop_properties (host_user_id);

-- City + Status compound index for active city discovery
CREATE INDEX idx_prop_properties_city_status
    ON prop_properties (city, status)
    WHERE status = 'ACTIVE';

-- Admin moderation queue query for pending listings
CREATE INDEX idx_prop_properties_pending
    ON prop_properties (status, created_at)
    WHERE status = 'PENDING_APPROVAL';

-- Media lookup ordered by display sequence
CREATE INDEX idx_prop_media_property
    ON prop_media (property_id, display_order ASC);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Repositories**:
  - [ ] Implement JPA entity `Property` with PostGIS `Point` mapped to `org.locationtech.jts.geom.Point`.
  - [ ] Implement JPA entities `PropertyPricing`, `PropertyAmenity`, `PropertyHouseRule`, `PropertyMedia`, `PropertySeasonalPricing`.
  - [ ] Create `PropertyRepository` with custom PostGIS queries.
  - [ ] Create `PropertyPricingRepository`, `PropertyMediaRepository`, `PropertySeasonalPricingRepository`.
- [ ] **Spatial Geometry Auto-Generation**:
  - [ ] Implement `@PrePersist` and `@PreUpdate` entity lifecycle hooks on `Property` to automatically construct `Point` geometry: `geometryFactory.createPoint(new Coordinate(longitude, latitude))`.
- [ ] **Service Layer**:
  - [ ] Implement `PropertyService`: Create DRAFT, update basic info, set address, submit for review.
  - [ ] Implement `PropertyPricingService`: Upsert base/weekend pricing, validate min ₹500.
  - [ ] Implement `PropertyAmenitiesService`: Bulk sync amenities for property.
  - [ ] Implement `PropertyHouseRulesService`: Upsert house rules with custom rule text validations.
  - [ ] Implement `PropertyMediaService`: Presigned S3 PUT URL generation, record saved media, set cover photo, reorder media.
  - [ ] Implement `SeasonalPricingService`: Add, edit, remove seasonal pricing ranges.
  - [ ] Implement `AdminPropertyService`: Review pending queue, approve listing (publishes `ListingApprovedEvent`), reject listing with reason notes.
- [ ] **Controller Layer (14 Endpoints)**:
  - [ ] `POST /api/v1/properties` (Create initial draft)
  - [ ] `GET /api/v1/properties/{id}` (Get property detail)
  - [ ] `PUT /api/v1/properties/{id}` (Update details)
  - [ ] `GET /api/v1/properties/my-listings` (List host properties)
  - [ ] `POST /api/v1/properties/{id}/pricing` (Set pricing)
  - [ ] `POST /api/v1/properties/{id}/amenities` (Sync amenities)
  - [ ] `POST /api/v1/properties/{id}/house-rules` (Sync house rules)
  - [ ] `POST /api/v1/properties/{id}/media/upload-url` (Generate presigned S3 upload URL)
  - [ ] `POST /api/v1/properties/{id}/media` (Confirm uploaded photo)
  - [ ] `PUT /api/v1/properties/{id}/media/{mediaId}/cover` (Set cover photo)
  - [ ] `POST /api/v1/properties/{id}/seasonal-pricing` (Add seasonal override)
  - [ ] `POST /api/v1/properties/{id}/submit` (Submit for approval)
  - [ ] `GET /api/v1/admin/properties/pending` (Admin pending listings)
  - [ ] `POST /api/v1/admin/properties/{id}/moderate` (Admin approve/reject)
- [ ] **Flyway**:
  - [ ] Run and verify `V4__create_property_tables.sql`.

---

## 7. Frontend Tasks (Which pages in the Next.js 15 app)

1. `/(host)/listings/create/page.tsx` — **8-Step Listing Wizard**:
   - **Step 1: Property Type**: Visual card grid selecting one of the 9 types (Homestay, Haveli, Houseboat, etc.).
   - **Step 2: Location & Address**: Street address, city, state, 6-digit pincode, and interactive Leaflet map pin placement to capture precise latitude/longitude.
   - **Step 3: Capacity**: Counters for max guests, bedrooms, beds, and bathrooms.
   - **Step 4: Amenities**: Filterable checklist grouped by Basic, Standout, and Safety.
   - **Step 5: Photos**: Drag-and-drop S3 upload dropzone with preview grid, minimum 5 photos counter, and badge indicating cover photo.
   - **Step 6: House Rules**: Toggle chips (`VEG_ONLY`, `NO_ALCOHOL`, `SHOES_OFF`, etc.) + custom rule text area.
   - **Step 7: Pricing**: Base price input (₹), weekend toggle, cleaning fee, and seasonal overrides calendar selector.
   - **Step 8: Review & Publish**: Summary checklist confirming KYC status and submission button.
2. `/(host)/listings/page.tsx`:
   - Host listings table displaying photo, title, property type, price/night, status badge (`ACTIVE`, `PENDING_APPROVAL`, `DRAFT`, `REJECTED`), and quick actions (Edit, Pause, View).
3. `/(admin)/listings-moderation/page.tsx`:
   - Admin listing moderation dashboard showing photo gallery preview, host details, PostGIS coordinates on mini-map, pricing, and "Approve" / "Reject with Reason" dialog.
4. `/(guest)/properties/[id]/page.tsx`:
   - Public property presentation page with photo gallery modal, host bio, property specifications, amenities grid, house rules alerts, and Leaflet location map.

---

## 8. API Contracts (Endpoints, Request/Response JSON)

### Endpoint 1: Create Property Listing Draft
- **Route**: `POST /api/v1/properties`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "title": "Rawla Narlai Heritage Haveli Stay",
  "description": "Authentic 17th-century heritage haveli nestled under the Aravali hills. Experience Rajasthani royal hospitality, courtyard folk music, and traditional vegetarian dining.",
  "propertyType": "HAVELI",
  "latitude": 25.321456,
  "longitude": 73.534210,
  "addressLine": "Village Narlai, Near Elephant Hill",
  "city": "Pali",
  "district": "Pali",
  "state": "Rajasthan",
  "pincode": "306703",
  "maxGuests": 4,
  "numBedrooms": 2,
  "numBeds": 2,
  "numBathrooms": 2,
  "checkInTime": "14:00",
  "checkOutTime": "11:00",
  "cancellationPolicy": "MODERATE"
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "Property listing draft created successfully",
  "data": {
    "id": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "hostUserId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "title": "Rawla Narlai Heritage Haveli Stay",
    "propertyType": "HAVELI",
    "status": "DRAFT",
    "city": "Pali",
    "state": "Rajasthan",
    "createdAt": "2026-11-20T18:30:00Z"
  },
  "timestamp": "2026-11-20T18:30:00.000Z",
  "traceId": "4be2f3a4-b5c6-7d8e-9f0a-1b2c3d4e5f6a"
}
```

### Endpoint 2: Configure Property Pricing
- **Route**: `POST /api/v1/properties/{id}/pricing`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "basePricePaise": 650000,
  "weekendPricePaise": 850000,
  "cleaningFeePaise": 75000,
  "minNights": 1,
  "maxNights": 14
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Property pricing updated successfully",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "basePricePaise": 650000,
    "basePriceFormatted": "₹6,500.00",
    "weekendPricePaise": 850000,
    "weekendPriceFormatted": "₹8,500.00",
    "cleaningFeePaise": 75000,
    "cleaningFeeFormatted": "₹750.00",
    "serviceFeePercentage": 12.00,
    "minNights": 1,
    "maxNights": 14
  },
  "timestamp": "2026-11-20T18:32:00.000Z",
  "traceId": "5cf3a4b5-c6d7-8e9f-0a1b-2c3d4e5f6a7b"
}
```

### Endpoint 3: Sync Property Amenities
- **Route**: `POST /api/v1/properties/{id}/amenities`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "amenities": [
    { "name": "High-Speed WiFi", "category": "BASIC" },
    { "name": "Air Conditioning", "category": "BASIC" },
    { "name": "Courtyard Pool", "category": "STANDOUT" },
    { "name": "Rooftop Heritage View", "category": "STANDOUT" },
    { "name": "Fire Extinguisher", "category": "SAFETY" },
    { "name": "First Aid Kit", "category": "SAFETY" }
  ]
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Amenities synchronized successfully",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "totalCount": 6
  },
  "timestamp": "2026-11-20T18:33:00.000Z",
  "traceId": "6da4b5c6-d7e8-9f0a-1b2c-3d4e5f6a7b8c"
}
```

### Endpoint 4: Sync House Rules
- **Route**: `POST /api/v1/properties/{id}/house-rules`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "rules": [
    { "ruleType": "VEG_ONLY", "customRuleText": null },
    { "ruleType": "NO_ALCOHOL", "customRuleText": null },
    { "ruleType": "SHOES_OFF", "customRuleText": null },
    { "ruleType": "NO_SMOKING", "customRuleText": null },
    { "ruleType": "CUSTOM", "customRuleText": "Quiet hours in traditional inner courtyard after 10:00 PM." }
  ]
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "House rules saved successfully",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "rulesCount": 5
  },
  "timestamp": "2026-11-20T18:34:00.000Z",
  "traceId": "7eb5c6d7-e8f9-0a1b-2c3d-4e5f6a7b8c9d"
}
```

### Endpoint 5: Request Presigned Photo Upload URL
- **Route**: `POST /api/v1/properties/{id}/media/upload-url`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "fileName": "haveli_facade.webp",
  "contentType": "image/webp"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Presigned photo upload URL generated successfully",
  "data": {
    "uploadUrl": "https://travellgo-property-photos.s3.ap-south-1.amazonaws.com/properties/e3b0c442/haveli_facade_1795281000.webp?X-Amz-Algorithm=...",
    "mediaUrl": "https://travellgo-property-photos.s3.ap-south-1.amazonaws.com/properties/e3b0c442/haveli_facade_1795281000.webp",
    "expiresInSeconds": 900
  },
  "timestamp": "2026-11-20T18:35:00.000Z",
  "traceId": "8fc6d7e8-f9a0-1b2c-3d4e-5f6a7b8c9d0e"
}
```

### Endpoint 6: Confirm Uploaded Media
- **Route**: `POST /api/v1/properties/{id}/media`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "mediaUrl": "https://travellgo-property-photos.s3.ap-south-1.amazonaws.com/properties/e3b0c442/haveli_facade_1795281000.webp",
  "mediaType": "IMAGE",
  "displayOrder": 0,
  "caption": "Grand Courtyard and Archways",
  "isCover": true
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "Media record saved successfully",
  "data": {
    "mediaId": "fa9b0c1d-2e3f-4a5b-6c7d-8e9f0a1b2c3d",
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "mediaUrl": "https://travellgo-property-photos.s3.ap-south-1.amazonaws.com/properties/e3b0c442/haveli_facade_1795281000.webp",
    "isCover": true,
    "displayOrder": 0
  },
  "timestamp": "2026-11-20T18:36:00.000Z",
  "traceId": "9ad7e8f9-a0b1-2c3d-4e5f-6a7b8c9d0e1f"
}
```

### Endpoint 7: Add Seasonal Pricing Override
- **Route**: `POST /api/v1/properties/{id}/seasonal-pricing`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "seasonName": "Diwali Holiday 2026",
  "startDate": "2026-11-05",
  "endDate": "2026-11-12",
  "pricePerNightPaise": 1150000
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "Seasonal pricing override created",
  "data": {
    "id": "1b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e",
    "seasonName": "Diwali Holiday 2026",
    "startDate": "2026-11-05",
    "endDate": "2026-11-12",
    "pricePerNightPaise": 1150000,
    "priceFormatted": "₹11,500.00"
  },
  "timestamp": "2026-11-20T18:37:00.000Z",
  "traceId": "0be8f9a0-b1c2-3d4e-5f6a-7b8c9d0e1f2a"
}
```

### Endpoint 8: Submit Listing for Approval
- **Route**: `POST /api/v1/properties/{id}/submit`
- **Access**: Authenticated (`HOST`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Listing submitted for administrative review",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "status": "PENDING_APPROVAL",
    "submittedAt": "2026-11-20T18:38:00Z"
  },
  "timestamp": "2026-11-20T18:38:00.000Z",
  "traceId": "1cf9a0b1-c2d3-4e5f-6a7b-8c9d0e1f2a3b"
}
```

### Endpoint 9: Admin Moderate Listing (Approve/Reject)
- **Route**: `POST /api/v1/admin/properties/{id}/moderate`
- **Access**: Admin only (`ROLE_ADMIN`)
- **Request Body**:
```json
{
  "action": "APPROVE",
  "reasonNotes": "Haveli photographs and documentation verified. Pricing meets quality criteria."
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Listing approved and activated successfully",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "status": "ACTIVE",
    "activatedAt": "2026-11-20T18:40:00Z"
  },
  "timestamp": "2026-11-20T18:40:00.000Z",
  "traceId": "2da0b1c2-d3e4-5f6a-7b8c-9d0e1f2a3b4c"
}
```

---

## 9. Validation Rules (Field Constraints Table)

| Field | Type | Validation Rule | Error Message |
|:---|:---|:---|:---|
| `title` | String | 5 to 100 characters | "Title must be between 5 and 100 characters" |
| `propertyType` | Enum | Valid `prop_property_type` | "Invalid property type. Must be one of the 9 Indian categories" |
| `latitude` | Decimal | Between 6.0 and 37.0 | "Latitude must be within India's geographical boundary (6.0 to 37.0)" |
| `longitude` | Decimal | Between 68.0 and 98.0 | "Longitude must be within India's geographical boundary (68.0 to 98.0)" |
| `pincode` | String | `^\d{6}$` | "Pincode must be exactly 6 numeric digits" |
| `maxGuests` | Integer | 1 to 50 | "Guest capacity must be between 1 and 50" |
| `basePricePaise` | Long | `>= 50000` (₹500) and `<= 100000000` (₹10L) | "Base price per night must be at least ₹500 (50,000 paise)" |
| `photosCount` | Collection | Minimum 5 images on submit | "A property must have at least 5 photos before submission" |
| `coverPhoto` | Boolean | Exactly 1 cover image | "Listing must have exactly one designated cover photo" |
| `seasonalDates` | Date Range | `endDate > startDate` | "Seasonal end date must be after start date" |

---

## 10. Security Requirements

1. **Host Verification Check**:
   - Submitting a listing (`POST /properties/{id}/submit`) requires checking `user_host_verifications.verification_status == 'VERIFIED'`. Unverified hosts receive HTTP 403.
2. **Ownership Guard**:
   - Hosts can only modify or view unpublished drafts of properties they own (`host_user_id == currentUserId`).
3. **Admin Lockdown**:
   - `/api/v1/admin/properties/**` strictly requires `ROLE_ADMIN`.
4. **S3 Presigned URL Security**:
   - Generated URLs expire after 15 minutes.
   - S3 bucket policy prevents public write access; client uploads directly using temporary AWS SigV4 signed headers.

---

## 11. Testing Strategy

1. **Unit Testing**:
   - `PropertyServiceTest`: Validate submission pre-checks (KYC check, minimum 5 photos, price non-null).
   - `PostgisGeometryTest`: Verify that `Property` entity lifecycle callback accurately creates a JTS `Point` with SRID 4326 matching `(longitude, latitude)`.
   - `PricingCalculationTest`: Test weekend and seasonal override pricing logic.
2. **Integration Testing**:
   - Test spatial PostGIS queries using `@SpringBootTest` with Testcontainers PostgreSQL 16 PostGIS.
   - Verify `ListingApprovedEvent` is dispatched when admin moderates listing to `ACTIVE`.
   - Verify S3 presigned URL generation and expiration.

---

## 12. Acceptance Criteria

1. Flyway migration `V4__create_property_tables.sql` creates tables and the PostGIS GiST index `idx_prop_properties_location`.
2. Inserting coordinates outside India (e.g., latitude 51.5074) fails database constraint check `chk_prop_properties_latitude`.
3. Creating a listing automatically generates the PostGIS `location` point without requiring manual spatial SQL from the frontend.
4. Setting a base price below 50,000 paise (₹500) fails validation with HTTP 400.
5. Attempting to submit a listing with fewer than 5 photos fails with a descriptive validation error.
6. Admin approval updates status to `ACTIVE` and publishes `ListingApprovedEvent`.

---

## 13. Completion Checklist

- [ ] `V4__create_property_tables.sql` applied and tested
- [ ] JPA entities `Property`, `PropertyPricing`, `PropertyAmenity`, `PropertyHouseRule`, `PropertyMedia`, `PropertySeasonalPricing` created
- [ ] PostGIS `Point` geometry lifecycle integration tested
- [ ] Property draft CRUD and host listings query implemented
- [ ] Pricing, amenities, house rules, and seasonal pricing services written
- [ ] S3 presigned photo upload flow implemented
- [ ] Listing submission pre-flight validation implemented
- [ ] Admin pending listing queue and moderation endpoints implemented
- [ ] `ListingApprovedEvent` and `ListingUpdatedEvent` defined and published
- [ ] All unit and integration tests passing
- [ ] Phase 3 sign-off complete; ready for Phase 4 (Search & Discovery Module)
