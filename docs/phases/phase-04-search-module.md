# Phase 4: Search & Discovery Module Documentation

> **TravellGo Modular Monolith**  
> PostGIS geo-spatial discovery, multi-faceted filtering, pg_trgm fuzzy location autocomplete, real-time availability calendar, and direct relational JOIN query engine.

---

## 1. Objective

The primary objective of **Phase 4** is to engineer the high-performance search and discovery engine for **TravellGo**. Unlike microservice architectures that require complex asynchronous event pipelines to build denormalized Elasticsearch or OpenSearch read models, TravellGo exploits the **Monolith Advantage**: executing high-speed, direct relational SQL queries joining `prop_properties`, `prop_pricing`, `search_availability_calendar`, and `review_property_aggregates` natively inside PostgreSQL 16.

This module delivers:
- Spatial radius and bounding box search using PostGIS functions (`ST_DWithin`, `ST_Distance`) over indexed `GEOMETRY(Point, 4326)` columns.
- Comprehensive search filtering: geographical radius, destination name, check-in/check-out date range availability, guest capacity, price range in paise, property types, and specific amenities.
- Fuzzy location autocomplete powered by PostgreSQL's `pg_trgm` trigram similarity index across pre-seeded top Indian travel destinations (e.g., Manali, Goa, Jaipur, Alleppey, Varanasi).
- Property availability calendar management tracking per-day reservation blocks and dynamic price overrides.
- In-process event integration listening to `BookingConfirmedEvent` and `BookingCancelledEvent` to atomically toggle calendar dates.
- Redis multi-tier caching for high-frequency queries (5-minute TTL for popular destination searches; 1-hour TTL for property availability calendars).

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
- **Database Schema**: Flyway migration `V5__create_search_tables.sql`:
  - `search_availability_calendar`: Per-property, per-date availability grid and price overrides.
  - `search_location_autocomplete`: Indian cities, states, districts, and landmarks with popularity scores and coordinates.
  - Seed dataset: Top 50 Indian travel destinations with verified coordinates.
- **Search Capabilities**:
  - Spatial radius search: Find properties within `X` km of given `(lat, lng)` coordinates.
  - Text location search: Destination string matching against city, state, or district.
  - Date availability filtering: Ensuring zero overlapping blocked dates between `checkIn` and `checkOut`.
  - Faceted filters: Capacity (`guests`), pricing (`minPricePaise`, `maxPricePaise`), `propertyType` (multi-select), `amenities` (multi-select).
  - Sorting: By price (`PRICE_ASC`, `PRICE_DESC`), distance (`DISTANCE_ASC`), rating (`RATING_DESC`), or default popularity.
- **Location Autocomplete**:
  - Trigram fuzzy text typeahead query returning Indian cities, hill stations, heritage hubs, and landmarks.
- **Availability Calendar Grid**:
  - Endpoint returning 12-month calendar availability and effective nightly pricing.
- **Modular Monolith Event Subscriptions**:
  - `@EventListener` handling `BookingConfirmedEvent` → sets `is_available = false` and links `booking_id`.
  - `@EventListener` handling `BookingCancelledEvent` → frees dates (`is_available = true`, `booking_id = null`).
- **Caching**:
  - Redis cache for repeated search query hashes and calendar grids with automatic cache eviction on date changes.

### Out-of-Scope
- Booking checkout payment processing and date lock acquisition (Phase 5: Booking Module & Phase 6: Payment Module).
- AI itinerary generation and nearby attractions guide (Phase 10: Explore Module).

---

## 3. Prerequisites (Phase Dependencies)

- **Phase 0, 1, 2 & 3 Completed**:
  - PostGIS and pg_trgm extensions enabled (`V1__extensions.sql`).
  - `prop_properties` and `prop_pricing` tables populated with active listings.
  - Redis 7 container operational for search result caching.

---

## 4. Business Logic & Rules

### 4.1. The "Monolith Advantage" in Search
In a distributed microservice architecture, search queries require syncing data from Property, Pricing, Booking, and Review services into a separate Elasticsearch cluster. In TravellGo's **Modular Monolith**:
- PostgreSQL 16 executes a single optimized query joining:
  - `prop_properties p`
  - `prop_pricing pr ON pr.property_id = p.id`
  - `prop_media m ON m.property_id = p.id AND m.is_cover = true`
  - `LEFT JOIN review_property_aggregates r ON r.property_id = p.id`
- Availability is verified directly by checking `NOT EXISTS (SELECT 1 FROM search_availability_calendar c WHERE c.property_id = p.id AND c.calendar_date >= :checkIn AND c.calendar_date < :checkOut AND c.is_available = false)`.
- **Result**: Zero eventual-consistency bugs, instant search indexing the millisecond a listing is approved, zero search indexing pipelines to maintain.

### 4.2. Geo-Spatial Radius Search (PostGIS)
- The client provides `latitude`, `longitude`, and optional `radiusKm` (default: 25 km, max: 100 km).
- PostGIS calculates geodesic distance on the WGS 84 spheroid:
  ```sql
  ST_DWithin(
      p.location::geography,
      ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
      :radiusMeters
  )
  ```
- Distance is computed and returned to the guest in kilometers rounded to one decimal place:
  ```sql
  ROUND((ST_Distance(p.location::geography, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography) / 1000)::numeric, 1) AS distance_km
  ```

### 4.3. Date Intersection & Availability Calendar Rules
- Booking check-in is inclusive; check-out is exclusive (e.g., booking from Nov 20 to Nov 23 requires Nov 20, 21, and 22 night availability; check-out occurs on morning of Nov 23).
- If any night in the requested range has `is_available = false` in `search_availability_calendar`, the property is excluded from results.
- Unlisted calendar dates default to **available** at standard base/weekend pricing.

### 4.4. Trigram Fuzzy Autocomplete (`pg_trgm`)
- Supports user typos (e.g., "Mnaali" matches "Manali", "Jaipoor" matches "Jaipur").
- Matching query utilizes the trigram similarity operator `%` and orders by popularity score and similarity:
  ```sql
  SELECT location_name, location_type, state, latitude, longitude
  FROM search_location_autocomplete
  WHERE location_name % :query OR location_name ILIKE :query || '%'
  ORDER BY popularity_score DESC, similarity(location_name, :query) DESC
  LIMIT 8;
  ```

### 4.5. Effective Price Calculation
The nightly price displayed to the guest incorporates:
1. `search_availability_calendar.price_override_paise` (Highest priority).
2. `prop_seasonal_pricing.price_per_night_paise` (If date falls within a seasonal range).
3. `prop_pricing.weekend_price_paise` (If the night is a Friday or Saturday).
4. `prop_pricing.base_price_paise` (Standard fallback).

### 4.6. In-Process Event Handling
```mermaid
flowchart LR
    BC[BookingConfirmedEvent] -->|Spring @EventListener| AC[Update Calendar: is_available=false]
    BX[BookingCancelledEvent] -->|Spring @EventListener| AF[Update Calendar: is_available=true]
    AC --> RC[Evict Redis Calendar Cache]
    AF --> RC
```

---

## 5. Database Changes (DDL, Flyway migration names, indexes)

### Migration File: `V5__create_search_tables.sql`

```sql
-- ============================================================================
-- Migration: V5__create_search_tables.sql
-- Description: Create Search Module Tables, Autocomplete Trigram Index, and Seed Top 50 Indian Cities
-- Module: search (com.travellgo.search)
-- ============================================================================

-- 1. Create Availability Calendar Table
CREATE TABLE search_availability_calendar (
    id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id             UUID        NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    calendar_date           DATE        NOT NULL,
    is_available            BOOLEAN     NOT NULL DEFAULT true,
    price_override_paise    BIGINT,
    booking_id              UUID,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Unique date entry per property
    CONSTRAINT uq_search_calendar_property_date
        UNIQUE (property_id, calendar_date),

    -- Price override validation
    CONSTRAINT chk_search_calendar_price
        CHECK (price_override_paise IS NULL OR price_override_paise >= 50000)
);

COMMENT ON TABLE search_availability_calendar IS 'Per-day availability grid. Blocked dates have is_available=false';
COMMENT ON COLUMN search_availability_calendar.price_override_paise IS 'Date-specific price (overrides base and seasonal pricing)';

-- 2. Create Location Autocomplete Table
CREATE TABLE search_location_autocomplete (
    id                  SERIAL          PRIMARY KEY,
    location_name       VARCHAR(100)    NOT NULL,
    location_type       VARCHAR(20)     NOT NULL,
    state               VARCHAR(100),
    latitude            DECIMAL(9,6)    NOT NULL,
    longitude           DECIMAL(9,6)    NOT NULL,
    popularity_score    INT             NOT NULL DEFAULT 0,

    CONSTRAINT chk_search_autocomplete_type
        CHECK (location_type IN ('CITY', 'STATE', 'LANDMARK', 'DISTRICT'))
);

COMMENT ON TABLE search_location_autocomplete IS 'Pre-seeded cities, states, landmarks for search typeahead';

-- ============================================================================
-- Indexes for Search Module
-- ============================================================================

-- Composite index for fast date availability lookups
CREATE INDEX idx_search_calendar_lookup
    ON search_availability_calendar (property_id, calendar_date)
    WHERE is_available = false;

-- Trigram index for fuzzy text matching on autocomplete
CREATE INDEX idx_search_autocomplete_trgm
    ON search_location_autocomplete USING GIN (location_name gin_trgm_ops);

-- Popularity index for ranking autocomplete results
CREATE INDEX idx_search_autocomplete_popularity
    ON search_location_autocomplete (popularity_score DESC);

-- ============================================================================
-- Seed Data: Top 50 Indian Travel Destinations
-- ============================================================================

INSERT INTO search_location_autocomplete (location_name, location_type, state, latitude, longitude, popularity_score) VALUES
('Goa', 'STATE', 'Goa', 15.299326, 74.123993, 100),
('Manali', 'CITY', 'Himachal Pradesh', 32.239040, 77.188713, 98),
('Jaipur', 'CITY', 'Rajasthan', 26.912434, 75.787270, 96),
('Alleppey', 'CITY', 'Kerala', 9.498067, 76.338753, 94),
('Udaipur', 'CITY', 'Rajasthan', 24.585445, 73.712479, 93),
('Shimla', 'CITY', 'Himachal Pradesh', 31.104815, 77.173401, 92),
('Munnar', 'CITY', 'Kerala', 10.088830, 77.059784, 91),
('Varanasi', 'CITY', 'Uttar Pradesh', 25.317645, 82.987289, 90),
('Coorg', 'DISTRICT', 'Karnataka', 12.336820, 75.806980, 89),
('Rishikesh', 'CITY', 'Uttarakhand', 30.086928, 78.267612, 88),
('Ooty', 'CITY', 'Tamil Nadu', 11.410190, 76.695847, 87),
('Jodhpur', 'CITY', 'Rajasthan', 26.238947, 73.024307, 86),
('Darjeeling', 'CITY', 'West Bengal', 27.041022, 88.266296, 85),
('Pondicherry', 'CITY', 'Puducherry', 11.941591, 79.808311, 84),
('Agra', 'CITY', 'Uttar Pradesh', 27.176670, 78.008072, 83),
('Kochi', 'CITY', 'Kerala', 9.931233, 76.267303, 82),
('Jaisalmer', 'CITY', 'Rajasthan', 26.915749, 70.908340, 81),
('Amritsar', 'CITY', 'Punjab', 31.633980, 74.872261, 80),
('Wayanad', 'DISTRICT', 'Kerala', 11.685358, 76.132034, 79),
('Mussoorie', 'CITY', 'Uttarakhand', 30.459800, 78.064400, 78),
('Nainital', 'CITY', 'Uttarakhand', 29.391900, 79.454200, 77),
('Dharamshala', 'CITY', 'Himachal Pradesh', 32.219000, 76.323400, 76),
('Kodaikanal', 'CITY', 'Tamil Nadu', 10.238100, 77.489200, 75),
('Gokarna', 'CITY', 'Karnataka', 14.547900, 74.318800, 74),
('Pushkar', 'CITY', 'Rajasthan', 26.489700, 74.551100, 73),
('Khajuraho', 'CITY', 'Madhya Pradesh', 24.831800, 79.919900, 72),
('Hampi', 'LANDMARK', 'Karnataka', 15.335000, 76.460000, 71),
('Shillong', 'CITY', 'Meghalaya', 25.578800, 91.893300, 70),
('Srinagar', 'CITY', 'Jammu and Kashmir', 34.083700, 74.797300, 69),
('Kasol', 'CITY', 'Himachal Pradesh', 32.010000, 77.315000, 68),
('Lonavala', 'CITY', 'Maharashtra', 18.754600, 73.406200, 67),
('Mahabaleshwar', 'CITY', 'Maharashtra', 17.930700, 73.647700, 66),
('Pelling', 'CITY', 'Sikkim', 27.316700, 88.233300, 65),
('Kumarakom', 'CITY', 'Kerala', 9.617500, 76.430100, 64),
('Varkala', 'CITY', 'Kerala', 8.737900, 76.716300, 63),
('Alibaug', 'CITY', 'Maharashtra', 18.641400, 72.872200, 62),
('Mount Abu', 'CITY', 'Rajasthan', 24.592500, 72.715600, 61),
('Pahalgam', 'CITY', 'Jammu and Kashmir', 34.016700, 75.183300, 60),
('Chikmagalur', 'CITY', 'Karnataka', 13.316100, 75.772000, 59),
('Kaza (Spiti)', 'CITY', 'Himachal Pradesh', 32.227600, 78.071000, 58),
('Leh', 'CITY', 'Ladakh', 34.152600, 77.577100, 57),
('Auli', 'CITY', 'Uttarakhand', 30.529000, 79.569400, 56),
('Bikaner', 'CITY', 'Rajasthan', 28.022900, 73.311900, 55),
('Madurai', 'CITY', 'Tamil Nadu', 9.925200, 78.119800, 54),
('Tirupati', 'CITY', 'Andhra Pradesh', 13.628800, 79.419200, 53),
('Rameswaram', 'CITY', 'Tamil Nadu', 9.287600, 79.312900, 52),
('Puri', 'CITY', 'Odisha', 19.813500, 85.831200, 51),
('Bengaluru', 'CITY', 'Karnataka', 12.971600, 77.594600, 50),
('Mumbai', 'CITY', 'Maharashtra', 19.076000, 72.877700, 50),
('New Delhi', 'CITY', 'Delhi', 28.613900, 77.209000, 50);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Repositories**:
  - [ ] Implement entity `SearchAvailabilityCalendar` mapped to `search_availability_calendar`.
  - [ ] Implement entity `SearchLocationAutocomplete` mapped to `search_location_autocomplete`.
  - [ ] Create `SearchAvailabilityCalendarRepository` with range checking and bulk block queries.
  - [ ] Create `SearchLocationAutocompleteRepository` with pg_trgm fuzzy similarity native query.
- [ ] **Search Dynamic Query Builder (JPA / Native SQL)**:
  - [ ] Implement `PropertySearchRepositoryCustomImpl` constructing SQL with PostGIS `ST_DWithin`, date exclusions, dynamic filters, and pagination.
- [ ] **Modular Monolith Event Subscriptions**:
  - [ ] Implement `SearchEventListener`:
    - `@EventListener` on `BookingConfirmedEvent`: Call `AvailabilityService.blockDates(propertyId, checkIn, checkOut, bookingId)`.
    - `@EventListener` on `BookingCancelledEvent`: Call `AvailabilityService.unblockDates(propertyId, bookingId)`.
- [ ] **Redis Caching Layer**:
  - [ ] Configure `searchCacheManager` with 5-minute TTL for search result sets.
  - [ ] Configure `calendarCacheManager` with 1-hour TTL for property calendar grids.
  - [ ] Implement cache evictions upon availability updates.
- [ ] **Service Layer**:
  - [ ] Implement `PropertySearchService`: Validate search parameters, execute spatial/filter query, assemble DTOs.
  - [ ] Implement `AutocompleteService`: Query `search_location_autocomplete` with typo tolerance.
  - [ ] Implement `AvailabilityCalendarService`: Fetch 12-month calendar for property, calculate day prices.
- [ ] **Controller Layer (3 Primary Endpoints)**:
  - [ ] `GET /api/v1/search/properties` (Multi-faceted search)
  - [ ] `GET /api/v1/search/autocomplete` (Fuzzy location typeahead)
  - [ ] `GET /api/v1/search/properties/{id}/calendar` (12-month availability & pricing)
- [ ] **Flyway**:
  - [ ] Run and verify `V5__create_search_tables.sql`.

---

## 7. Frontend Tasks (Which pages in the Next.js 15 app)

1. `/(guest)/search/page.tsx` — **Split Screen Map & Listings Search**:
   - Left pane: Scrollable listing cards with photo carousel, property type badge, rating star, distance, price per night in ₹, and total stay price.
   - Right pane: Interactive **Leaflet.js** map rendering custom price marker pins (e.g., `₹6.5k`). Clicking a pin highlights the corresponding left card; moving the map triggers "Search as I move the map".
2. **Filter Sidebar & Top Bar Component**:
   - Autocomplete search input with debounced drop-down showing matching cities/landmarks.
   - Date range picker component selecting `checkIn` and `checkOut`.
   - Guests counter popover (Adults, Children).
   - Price range slider (₹500 to ₹50,000+).
   - Property type pill selectors (`Homestay`, `Haveli`, `Houseboat`, etc.).
   - Amenities toggle grid (`WiFi`, `Pool`, `Veg Only`, `Air Conditioning`).
3. `/(guest)/properties/[id]/calendar`:
   - Interactive 2-month view booking calendar highlighting unavailable dates in grey strikethrough and showing dynamic per-night rates underneath each day cell.

---

## 8. API Contracts (Endpoints, Request/Response JSON)

### Endpoint 1: Multi-Param Property Search
- **Route**: `GET /api/v1/search/properties`
- **Access**: Public
- **Query Parameters**:
  - `location`: "Jaipur" (or `latitude=26.9124&longitude=75.7872&radiusKm=30`)
  - `checkIn`: "2026-12-20"
  - `checkOut`: "2026-12-25"
  - `guests`: 2
  - `minPricePaise`: 300000 (₹3,000)
  - `maxPricePaise`: 1500000 (₹15,000)
  - `propertyTypes`: "HAVELI,HOMESTAY"
  - `amenities`: "High-Speed WiFi,Air Conditioning"
  - `sortBy`: "PRICE_ASC" (options: `PRICE_ASC`, `PRICE_DESC`, `DISTANCE_ASC`, `RATING_DESC`)
  - `page`: 0
  - `size`: 10
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Properties retrieved successfully",
  "data": {
    "content": [
      {
        "id": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
        "title": "Rawla Narlai Heritage Haveli Stay",
        "propertyType": "HAVELI",
        "city": "Pali",
        "state": "Rajasthan",
        "latitude": 25.321456,
        "longitude": 73.534210,
        "distanceKm": 18.4,
        "coverImageUrl": "https://travellgo-property-photos.s3.ap-south-1.amazonaws.com/properties/e3b0c442/haveli_facade.webp",
        "maxGuests": 4,
        "numBedrooms": 2,
        "numBeds": 2,
        "numBathrooms": 2,
        "basePricePaise": 650000,
        "effectivePricePaise": 650000,
        "priceFormatted": "₹6,500.00",
        "totalStayPricePaise": 3250000,
        "totalStayPriceFormatted": "₹32,500.00",
        "averageRating": 4.92,
        "reviewCount": 48,
        "isInstantBook": false
      }
    ],
    "page": {
      "pageNumber": 0,
      "pageSize": 10,
      "totalElements": 1,
      "totalPages": 1,
      "isLast": true
    }
  },
  "timestamp": "2026-11-20T18:50:00.000Z",
  "traceId": "3eb1c2d3-e4f5-6a7b-8c9d-0e1f2a3b4c5d"
}
```

### Endpoint 2: Location Autocomplete (Fuzzy Typeahead)
- **Route**: `GET /api/v1/search/autocomplete`
- **Access**: Public
- **Query Parameters**:
  - `q`: "manli" (Simulating user typo for "Manali")
  - `limit`: 5
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Autocomplete suggestions retrieved",
  "data": [
    {
      "id": 2,
      "locationName": "Manali",
      "locationType": "CITY",
      "state": "Himachal Pradesh",
      "latitude": 32.239040,
      "longitude": 77.188713,
      "popularityScore": 98
    }
  ],
  "timestamp": "2026-11-20T18:51:00.000Z",
  "traceId": "4fc2d3e4-f5a6-7b8c-9d0e-1f2a3b4c5d6e"
}
```

### Endpoint 3: Property Availability Calendar
- **Route**: `GET /api/v1/search/properties/{id}/calendar`
- **Access**: Public
- **Query Parameters**:
  - `startDate`: "2026-12-01"
  - `endDate`: "2026-12-31"
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Calendar availability retrieved",
  "data": {
    "propertyId": "e3b0c442-98fc-1c14-9afb-4c7fa3fb0001",
    "days": [
      {
        "date": "2026-12-20",
        "isAvailable": true,
        "pricePaise": 650000,
        "priceFormatted": "₹6,500.00"
      },
      {
        "date": "2026-12-21",
        "isAvailable": false,
        "pricePaise": 650000,
        "priceFormatted": "₹6,500.00"
      },
      {
        "date": "2026-12-24",
        "isAvailable": true,
        "pricePaise": 850000,
        "priceFormatted": "₹8,500.00"
      }
    ]
  },
  "timestamp": "2026-11-20T18:52:00.000Z",
  "traceId": "5ad3e4f5-a6b7-8c9d-0e1f-2a3b4c5d6e7f"
}
```

---

## 9. Validation Rules (Field Constraints Table)

| Field | Type | Validation Rule | Error Message |
|:---|:---|:---|:---|
| `checkIn` | LocalDate | `>= currentDate` | "Check-in date cannot be in the past" |
| `checkOut` | LocalDate | `checkOut > checkIn` | "Check-out date must be after check-in date" |
| `radiusKm` | Double | `1.0 <= radiusKm <= 100.0` | "Search radius must be between 1 km and 100 km" |
| `guests` | Integer | `1 <= guests <= 50` | "Guest filter must be between 1 and 50" |
| `minPricePaise` | Long | `>= 0` | "Minimum price cannot be negative" |
| `maxPricePaise` | Long | `maxPricePaise >= minPricePaise` | "Maximum price must be greater than or equal to minimum price" |
| `autocomplete query`| String | Min 2 characters | "Search query must contain at least 2 characters" |

---

## 10. Security Requirements

1. **Public Discovery Endpoints**:
   - All search and discovery endpoints (`/api/v1/search/**`) are public to facilitate guest browsing without requiring account registration.
2. **SQL Injection Defense**:
   - Trigram search and dynamic spatial SQL queries utilize Spring Data JPA parameter binding and named parameters. Raw string concatenation in SQL queries is prohibited.
3. **Availability Calendar Privacy**:
   - The public calendar endpoint returns `isAvailable: false` for booked dates but **never exposes guest names or `booking_id` references** to the client.

---

## 11. Testing Strategy

1. **Unit Testing**:
   - `SearchQueryBuilderTest`: Verify SQL predicate generation for radius calculations, date exclusions, and price filters.
   - `EffectivePricingTest`: Test priority ordering of base price, weekend price, seasonal price, and calendar overrides.
2. **Integration Testing**:
   - Test PostGIS `ST_DWithin` spatial query using Testcontainers PostgreSQL 16 PostGIS: insert properties in Jaipur, verify search around Jaipur center finds them while excluding properties in Udaipur (350 km away).
   - Test trigram autocomplete query with intentional typographical errors.
   - Verify `BookingConfirmedEvent` listener marks dates in `search_availability_calendar` as unavailable.

---

## 12. Acceptance Criteria

1. Flyway migration `V5__create_search_tables.sql` executes cleanly and seeds all 50 Indian cities.
2. Searching for "manli" in autocomplete returns "Manali" in the suggestions array.
3. Radius search within 25 km of coordinates returns properties within that boundary and accurately displays `distanceKm`.
4. Properties with blocked dates during a requested `checkIn`/`checkOut` window are excluded from search results.
5. Search results accurately combine listing data, cover image, rating averages, and calculated total stay prices in a single query without N+1 query overhead.
6. Triggering `BookingConfirmedEvent` blocks the dates immediately, and subsequent searches for those dates exclude the property.

---

## 13. Completion Checklist

- [ ] `V5__create_search_tables.sql` created and verified with 50 seeded Indian destinations
- [ ] JPA entities `SearchAvailabilityCalendar` and `SearchLocationAutocomplete` created
- [ ] PostGIS spatial repository implementation (`ST_DWithin`, `ST_Distance`) completed
- [ ] Trigram fuzzy autocomplete query implemented and verified
- [ ] Availability calendar range queries and price overrides implemented
- [ ] `SearchEventListener` wired to `BookingConfirmedEvent` and `BookingCancelledEvent`
- [ ] Redis caching enabled for search and calendar lookups
- [ ] 3 search REST endpoints tested and documented
- [ ] Integration tests passing with Testcontainers PostGIS
- [ ] Phase 4 sign-off complete; ready for Phase 5 (Booking Module)
