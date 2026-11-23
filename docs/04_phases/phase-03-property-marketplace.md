# Phase 03: Property Marketplace & Indian Accommodation Listings

**Status**: `READY_FOR_DEV`  
**Phase ID**: `PHASE-03`  
**Target Completion**: Sprint 3  
**Document Reference**: `PHASE-03-PROPERTY-MARKETPLACE`  
**Module Scope**: `com.travellgo.property`, Accommodation Inventory, Seasonal Pricing, Media Pipeline  

---

## 1. Objective

Build the core accommodation marketplace engine for **Indian Travelgo**, tailored specifically for the Indian hospitality sector. The subsystem supports 9 distinct Indian accommodation types (Haveli, Houseboat, Homestay, Heritage Palace, Villa, Farmhouse, Plantation Stay, Cottage, Eco-Resort), an intuitive 8-step progressive host listing wizard, a presigned direct-to-S3 photo pipeline enforcing minimum 5 high-resolution photos with 1 designated primary cover photo, dynamic seasonal and festival pricing rules (Diwali, Holi, New Year, Durga Puja, Peak Summer), Indian cultural house rules (Vegetarian-only kitchen, Shoes-off, No alcohol, Unmarried couples policy), and an administrative listing moderation state machine.

---

## 2. Scope

### In-Scope
* **9 Indian Accommodation Archetypes**:
  * `HAVELI` (Heritage Rajasthani/North Indian mansion)
  * `HOUSEBOAT` (Traditional Kerala Kettuvallam / Kashmir Shikara)
  * `HOMESTAY` (Local family-hosted authentic stay)
  * `HERITAGE_PALACE` (Preserved royal estate / fort stay)
  * `VILLA` (Private luxury estate with pool)
  * `FARMHOUSE` (Agrarian retreat / countryside estate)
  * `PLANTATION_STAY` (Coorg/Wayanad coffee/tea/spice estate)
  * `COTTAGE` (Himalayan/hill-station wooden chalet)
  * `ECO_RESORT` (Sustainable forest / nature sanctuary)
* **8-Step Host Listing Wizard**:
  1. Category & Property Type Selection
  2. Location & Geo-Coordinates (`ST_SetSRID(ST_MakePoint(lon, lat), 4326)`)
  3. Space Specs & Capacity (Rooms, beds, bathrooms, max guests)
  4. Amenities & Indian Hospitality Features (Ayurvedic meals, bonfire, power backup, prayer room)
  5. S3 Photo Upload Pipeline (Minimum 5 verified photos, 1 designated cover photo)
  6. Title, Rich Description & Indian Cultural House Rules (`VEG_ONLY`, `NO_ALCOHOL`, `SHOES_OFF`, `COUPLES_WELCOME`)
  7. Base Pricing & Festive Seasonal Surges (Paise amounts)
  8. Host Identity Review & Submission for Admin Moderation
* **Pricing & Seasonal Multipliers**:
  * Base nightly price in `BIGINT` paise (e.g. ₹4,500/night = `450000` paise).
  * Cleaning fee & extra guest fee in paise.
  * Weekend surge percentages.
  * Festive seasonal date overrides (e.g. Goa New Year surge, Pushkar Mela surge).
* **Listing State Machine**:
  * `DRAFT` -> `PENDING_APPROVAL` -> `PUBLISHED` / `REJECTED` -> `DELISTED` / `SUSPENDED`.
* **Database Migration**: Flyway script `V4__create_property_tables.sql` managing `prop_properties`, `prop_photos`, `prop_amenities`, `prop_seasonal_prices`, and `prop_house_rules`.

### Out-of-Scope
* Guest search and geo-proximity discovery engine (covered in Phase 05: Search & Discovery).
* Reservation calendar blocking and locking (covered in Phase 06: Accommodation Booking).
* Reviews and guest ratings (covered in Phase 10: Reviews & Ratings).

---

## 3. Prerequisites

* **Phase 00, 01 & 02**: Modular monolith scaffolded; User verified with `ROLE_HOST`; MinIO bucket `travellgo-property-photos` configured with public read access.
* **Flyway `V1__extensions.sql`**: Active `postgis` extension (`GEOMETRY(Point, 4326)`).

---

## 4. Business Logic & Rules

### 4.1 Accommodation Types & Indian Cultural Attributes
* Each property must belong to exactly one of the 9 supported Indian types.
* Indian amenities supported:
  * `POWER_BACKUP` (Critical in Indian hill stations and coastal belts)
  * `AIR_CONDITIONING`
  * `PURE_VEG_KITCHEN` (Separate vegetarian utensils)
  * `HOME_COOKED_MEALS` (Ghar ka khana on request)
  * `PRAYER_ROOM_POOJA_SPACE`
  * `DRIVER_ACCOMMODATION` (Common requirement for outstation travelers in India)
  * `BONFIRE_ARRANGEMENT`
  * `SWIMMING_POOL`
  * `WIFI_HIGH_SPEED`

### 4.2 S3 Presigned Media Pipeline Rules
1. Property listings cannot transition to `PENDING_APPROVAL` unless they contain **at least 5 uploaded photos**.
2. Exactly one photo must be flagged as `is_cover = true`.
3. Photos must be uploaded via client-side direct streaming to MinIO/S3 using signed PUT URLs with authorized content types (`image/jpeg`, `image/png`, `image/webp`).
4. Maximum photo size: 15MB per image. Image dimensions should be at least 1200x800.

### 4.3 Seasonal & Festival Dynamic Pricing Rules
1. Every property has a `base_price_paise` (mandatory).
2. Hosts can configure `prop_seasonal_prices` blocks specifying:
   * Start Date and End Date (inclusive).
   * Festival / Season Name (e.g., `"Diwali Vacation"`, `"Pushkar Camel Fair"`, `"Christmas & New Year"`).
   * Surge nightly price in paise OR percentage multiplier.
   * Minimum stay duration during festival (e.g., minimum 3 nights over New Year).
3. Priority Resolution: Festival/Date-specific price takes absolute precedence over weekend surges and standard base nightly rates.

### 4.4 Moderation Workflow
```mermaid
stateDiagram-v2
    [*] --> DRAFT: Host starts wizard
    DRAFT --> PENDING_APPROVAL: Host submits >= 5 photos + complete details
    PENDING_APPROVAL --> PUBLISHED: Admin verifies address & photos
    PENDING_APPROVAL --> REJECTED: Admin rejects (insufficient details)
    REJECTED --> DRAFT: Host amends listing
    PUBLISHED --> DELISTED: Host pauses listing
    DELISTED --> PUBLISHED: Host reactivates
    PUBLISHED --> SUSPENDED: Admin flags policy violation
```

---

## 5. Database Changes

### 5.1 Flyway Migration: `V4__create_property_tables.sql`

```sql
-- ============================================================================
-- Migration: V4__create_property_tables.sql
-- Description: Stays Inventory, Indian Stay Archetypes, Media, Pricing & Rules
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Module: property-module
-- ============================================================================

-- 1. Table: prop_properties
CREATE TABLE prop_properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    host_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    stay_type VARCHAR(40) NOT NULL, -- HAVELI, HOUSEBOAT, HOMESTAY, HERITAGE_PALACE, VILLA, FARMHOUSE, PLANTATION_STAY, COTTAGE, ECO_RESORT
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_APPROVAL, PUBLISHED, REJECTED, DELISTED, SUSPENDED
    
    -- Location & Geo-Spatial PostGIS Point (WGS 84 SRID 4326)
    address_line_1 VARCHAR(255) NOT NULL,
    address_line_2 VARCHAR(255),
    landmark VARCHAR(150),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(6) NOT NULL,
    country VARCHAR(50) NOT NULL DEFAULT 'India',
    location GEOMETRY(Point, 4326) NOT NULL,
    
    -- Dimensions & Capacity
    max_guests INT NOT NULL DEFAULT 2,
    bedrooms INT NOT NULL DEFAULT 1,
    beds INT NOT NULL DEFAULT 1,
    bathrooms INT NOT NULL DEFAULT 1,
    property_size_sqft INT,
    
    -- Base Pricing in Paise (₹1 = 100 paise)
    base_price_paise BIGINT NOT NULL,
    weekend_price_paise BIGINT,
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0,
    extra_guest_fee_paise BIGINT NOT NULL DEFAULT 0,
    security_deposit_paise BIGINT NOT NULL DEFAULT 0,
    
    -- Booking Constraints
    min_nights INT NOT NULL DEFAULT 1,
    max_nights INT NOT NULL DEFAULT 30,
    check_in_time TIME NOT NULL DEFAULT '14:00:00',
    check_out_time TIME NOT NULL DEFAULT '11:00:00',
    
    -- Metrics & Audit
    average_rating NUMERIC(3, 2) DEFAULT 0.00,
    total_reviews INT NOT NULL DEFAULT 0,
    is_instant_book_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    
    CONSTRAINT chk_prop_pincode CHECK (pincode ~ '^[1-9][0-9]{5}$'),
    CONSTRAINT chk_prop_pricing CHECK (base_price_paise > 0 AND cleaning_fee_paise >= 0)
);

-- Spatial and Filtering Indexes
CREATE INDEX idx_prop_location_gist ON prop_properties USING GIST (location);
CREATE INDEX idx_prop_host ON prop_properties (host_id);
CREATE INDEX idx_prop_status ON prop_properties (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_prop_city_state ON prop_properties (city, state);
CREATE INDEX idx_prop_stay_type ON prop_properties (stay_type);
CREATE INDEX idx_prop_slug ON prop_properties (slug);

-- 2. Table: prop_photos
CREATE TABLE prop_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    photo_url VARCHAR(500) NOT NULL,
    s3_key VARCHAR(300) NOT NULL,
    caption VARCHAR(255),
    display_order INT NOT NULL DEFAULT 0,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    file_size_bytes BIGINT,
    mime_type VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prop_photos_prop ON prop_photos (property_id, display_order);

-- 3. Table: prop_amenities (Catalog & Property Association)
CREATE TABLE prop_amenities (
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    amenity_code VARCHAR(50) NOT NULL, -- POWER_BACKUP, AIR_CONDITIONING, PURE_VEG_KITCHEN, DRIVER_ACCOMMODATION, BONFIRE, etc.
    PRIMARY KEY (property_id, amenity_code)
);

CREATE INDEX idx_prop_amenities_code ON prop_amenities (amenity_code);

-- 4. Table: prop_seasonal_prices (Festive and Peak Season Overrides)
CREATE TABLE prop_seasonal_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    season_name VARCHAR(100) NOT NULL, -- Diwali, New Year, Pushkar Fair, Summer Vacation
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    price_paise BIGINT NOT NULL,
    min_nights INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_seasonal_dates CHECK (end_date >= start_date),
    CONSTRAINT chk_seasonal_price CHECK (price_paise > 0)
);

CREATE INDEX idx_prop_seasonal_prop_dates ON prop_seasonal_prices (property_id, start_date, end_date);

-- 5. Table: prop_house_rules
CREATE TABLE prop_house_rules (
    property_id UUID PRIMARY KEY REFERENCES prop_properties(id) ON DELETE CASCADE,
    is_smoking_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    is_alcohol_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    is_pets_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    is_parties_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    is_veg_only BOOLEAN NOT NULL DEFAULT FALSE,
    is_shoes_off_inside BOOLEAN NOT NULL DEFAULT FALSE,
    are_unmarried_couples_allowed BOOLEAN NOT NULL DEFAULT TRUE,
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    custom_rules TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement JPA Entities in `com.travellgo.property.domain.entity`:
  - `Property.java` (with PostGIS `Point location` mapped via Hibernate Spatial)
  - `PropertyPhoto.java`
  - `PropertyAmenity.java`
  - `PropertySeasonalPrice.java`
  - `PropertyHouseRule.java`
- [ ] Implement Repositories:
  - `PropertyRepository.java` (methods for host listings, spatial proximity queries, status filtering)
  - `PropertyPhotoRepository.java`
  - `PropertySeasonalPriceRepository.java`
- [ ] Implement S3 Presigned URL Service for Property Photos:
  - Generate upload URLs pointing to `travellgo-property-photos` bucket.
  - Enforce max 15MB file limit and supported image formats.
- [ ] Implement Property Management Service `PropertyListingService`:
  - Slug generator (e.g. `rajasthani-royal-haveli-jaipur-` + random 6-hex).
  - Geo-location converter: Taking `latitude` and `longitude` and creating PostGIS Point with SRID 4326.
  - Step-by-step draft persistence allowing incomplete listing updates.
  - Validation engine before submission: Ensure >= 5 photos, 1 cover photo, all pricing details complete.
- [ ] Implement Pricing Engine Service `PropertyPricingCalculator`:
  - Date range nightly fee evaluation taking into account base price, weekend overrides, and seasonal festival records.
- [ ] Implement REST Controllers:
  - `HostPropertyController.java`:
    - `POST /api/v1/host/properties` (Create draft)
    - `PUT /api/v1/host/properties/{id}` (Update listing draft / details)
    - `POST /api/v1/host/properties/{id}/photos/presigned-url`
    - `POST /api/v1/host/properties/{id}/photos` (Attach uploaded photo)
    - `POST /api/v1/host/properties/{id}/submit` (Transition to `PENDING_APPROVAL`)
  - `AdminPropertyController.java`:
    - `GET /api/v1/admin/properties/pending`
    - `PUT /api/v1/admin/properties/{id}/moderation` (Publish or Reject)

---

## 7. Frontend Tasks (Next.js 15 Host Wizard)

- [ ] Route Group `(host)/properties/new/`:
  - 8-Step Progressive Form Wizard with local autosave.
  - Interactive Leaflet.js Pin Dropper to select exact latitude and longitude on Indian map.
  - Multi-image uploader with drag-and-drop, thumbnail previews, upload progress bars, and "Set as Cover" toggle.
  - Indian Cultural Amenities checklist (Power Backup, Veg Kitchen, Bonfire, Driver Room).
  - Indian House Rules toggle switches (Veg only, Shoes off, Couples welcome).
  - Seasonal Pricing calendar picker allowing hosts to add Diwali/New Year pricing spikes.
- [ ] Host Dashboard `(host)/dashboard/listings/`:
  - Listing overview cards with thumbnail, status badge (`PUBLISHED`, `PENDING_APPROVAL`, `DRAFT`), nightly rate, and occupancy rate.
  - Quick action to pause/delist property.

---

## 8. API Contracts

### 8.1 Create Initial Property Draft
* **Method**: `POST`
* **Path**: `/api/v1/host/properties`
* **Access**: Restricted (`ROLE_HOST`)
* **Request Body**:
```json
{
  "title": "Heritage Neemrana Royal Haveli",
  "stayType": "HAVELI",
  "addressLine1": "Near Pushkar Lake Ghat No. 4",
  "city": "Pushkar",
  "state": "Rajasthan",
  "pincode": "305022",
  "latitude": 26.4897,
  "longitude": 74.5511,
  "basePricePaise": 550000
}
```
* **Response Status**: `201 Created`
```json
{
  "success": true,
  "message": "Property listing draft initialized successfully.",
  "data": {
    "propertyId": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
    "slug": "heritage-neemrana-royal-haveli-pushkar-a9f82d",
    "status": "DRAFT",
    "basePriceInr": "₹5,500.00",
    "basePricePaise": 550000
  },
  "timestamp": "2026-11-23T18:15:00Z"
}
```

### 8.2 Add Seasonal Festive Pricing Override
* **Method**: `POST`
* **Path**: `/api/v1/host/properties/{id}/seasonal-prices`
* **Access**: Restricted (`ROLE_HOST`)
* **Request Body**:
```json
{
  "seasonName": "Pushkar Camel Fair 2026",
  "startDate": "2026-11-18",
  "endDate": "2026-11-26",
  "pricePaise": 1400000,
  "minNights": 3
}
```
* **Response Status**: `201 Created`
```json
{
  "success": true,
  "message": "Seasonal pricing rule added successfully.",
  "data": {
    "seasonalPriceId": "4f3a2b1c-9d8e-7f6a-5b4c-3d2e1f0a9b8c",
    "seasonName": "Pushkar Camel Fair 2026",
    "priceInr": "₹14,000.00",
    "startDate": "2026-11-18",
    "endDate": "2026-11-26",
    "minNights": 3
  },
  "timestamp": "2026-11-23T18:20:00Z"
}
```

### 8.3 Submit Listing for Verification
* **Method**: `POST`
* **Path**: `/api/v1/host/properties/{id}/submit`
* **Access**: Restricted (`ROLE_HOST`)
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Property submitted for verification. Admin review will be completed within 24 hours.",
  "data": {
    "propertyId": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
    "status": "PENDING_APPROVAL",
    "photoCount": 8,
    "hasCoverPhoto": true
  },
  "timestamp": "2026-11-23T18:25:00Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `title` | 10 to 150 characters | `^[a-zA-Z0-9\s,\-'.]{10,150}$` | `INVALID_TITLE_LENGTH` |
| `stayType` | Must match 1 of 9 Indian types | `HAVELI`, `HOUSEBOAT`, `HOMESTAY`, etc. | `INVALID_STAY_TYPE` |
| `pincode` | Exactly 6 Indian digits | `^[1-9][0-9]{5}$` | `INVALID_INDIAN_PINCODE` |
| `latitude` | Indian bounding box | `6.0 <= lat <= 38.0` | `COORDINATE_OUT_OF_BOUNDS` |
| `longitude` | Indian bounding box | `68.0 <= lon <= 98.0` | `COORDINATE_OUT_OF_BOUNDS` |
| `basePricePaise` | Positive integer (min ₹300) | `>= 30000` (₹300.00) | `MINIMUM_TARIFF_VIOLATED` |
| `photos` | Minimum count on submit | `>= 5` photos | `INSUFFICIENT_PHOTOS` |
| `coverPhoto` | Exactly 1 cover photo | Exactly one `is_cover = true` | `MISSING_COVER_PHOTO` |

---

## 10. Security Requirements

1. **Host Ownership Authorization**: A host can only update, delete, or upload photos to properties where `host_id == authenticatedUserId`. Tested via `@PreAuthorize("@propertySecurity.isHostOwner(#id, principal.userId)")`.
2. **S3 Key Isolation**: S3 upload keys must be isolated under property sub-paths (e.g. `properties/{propertyId}/{uuid}.jpg`) to prevent namespace collisions and unauthorized overwrites.
3. **Admin Moderation Protection**: Only accounts with `ROLE_ADMIN` can execute status transitions to `PUBLISHED` or `REJECTED`.

---

## 11. Testing Strategy

* **Unit Tests**:
  * `PropertyPricingCalculatorTest`: Verify price calculation across ordinary weekday, weekend, and seasonal dates (Pushkar Fair dates return ₹14,000; non-fair dates return base ₹5,500).
  * `PropertySubmissionValidatorTest`: Verify rejection when listing has only 4 photos or no cover photo.
* **Spatial Integration Tests**:
  * Insert property with Point(74.5511, 26.4897).
  * Assert PostGIS `ST_DWithin` finds property within 5km radius of Pushkar center.
* **End-to-End Wizard Mock**:
  * Create draft -> Update amenities -> Add 5 photos -> Submit -> Admin approves -> Assert state is `PUBLISHED`.

---

## 12. Acceptance Criteria

1. [ ] Flyway migration `V4__create_property_tables.sql` executes without error on PostgreSQL 16.
2. [ ] Spatial GIST index is created successfully on `prop_properties.location`.
3. [ ] Attempting to submit a listing with fewer than 5 photos fails with HTTP 422 `INSUFFICIENT_PHOTOS`.
4. [ ] Listing with valid 5 photos and designated cover photo transitions to `PENDING_APPROVAL`.
5. [ ] Seasonal festive pricing overrides base price on matching calendar days.
6. [ ] Indian amenities (Power backup, Veg kitchen, Bonfire) and house rules (Shoes off, Veg only) persist accurately.

---

## 13. Completion Checklist

- [ ] `V4__create_property_tables.sql` script executed and indexed.
- [ ] `property-module` entities, repositories, and DTOs compiled.
- [ ] S3 presigned photo upload handler verified with MinIO.
- [ ] 8-step host listing wizard frontend integrated with Next.js 15.
- [ ] Seasonal festival pricing calculator unit tested.
- [ ] Admin moderation endpoint tested and verified.
- [ ] Phase 03 reviewed and approved.
