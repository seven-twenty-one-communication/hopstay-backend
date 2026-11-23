# Phase 05: Geo-Spatial Search, Discovery & Availability Filtering

**Status**: `READY_FOR_DEV`  
**Phase ID**: `PHASE-05`  
**Target Completion**: Sprint 5  
**Document Reference**: `PHASE-05-SEARCH-AND-DISCOVERY`  
**Module Scope**: `com.travellgo.search`, PostGIS Geospatial Engine, Redis Query Caching, Map & List Views  

---

## 1. Objective

Engineer a high-throughput, low-latency search and discovery engine for **Indian Travelgo** that enables travellers to discover Indian accommodations and verified commercial rental vehicles using pure PostGIS spatial vector queries (`ST_DWithin`, `ST_Distance`). The subsystem powers simultaneous interactive map and list views, dynamic multi-attribute filtering (Indian stay archetypes, price range in paise, veg-only kitchens, power backup, couples friendly), availability calendar date intersection, and a 5-minute Redis response cache. In strict alignment with platform tenets, 100% of spatial calculations and search resolution are performed internally with zero Google Places API calls.

---

## 2. Scope

### In-Scope
* **PostGIS Geospatial Discovery Engine**:
  * Geo-radius discovery: Querying properties within a defined radius (e.g. 10km, 25km) around a destination coordinate or bounding box using `ST_DWithin(location, ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography, radiusMeters)`.
  * Geodetic distance computation (`ST_Distance`) returning human-readable distance in kilometers/meters.
* **Date Availability & Calendar Intersection**:
  * Filtering out properties that have overlapping confirmed bookings or host calendar blockouts between check-in and check-out dates.
* **Multi-Facet Indian Hospitality Filters**:
  * Price range in paise (min/max slider).
  * 9 Indian stay archetypes (`HAVELI`, `HOUSEBOAT`, `HOMESTAY`, etc.).
  * Capacity (guests, bedrooms, bathrooms).
  * Indian Cultural Filters: `is_veg_only`, `power_backup`, `shoes_off`, `driver_accommodation`, `unmarried_couples_allowed`.
* **Caching & Performance Optimization**:
  * Query-hash-based Redis caching (`search:properties:{sha256_hash}`) with 5-minute TTL.
  * Invalidation hooks on booking creation or listing price changes.
* **Synchronized Map & List Experience**:
  * Bounding box search (`minLon, minLat, maxLon, maxLat`) for viewport updates as user pans/zooms the map.
  * Aggregated cluster pins with price pills in Indian Rupee format.

### Out-of-Scope
* Vehicle rental catalog search (covered in Phase 08).
* Booking initiation and transactional payment checkout (covered in Phase 06).
* AI Travel Concierge (AskMe) natural language conversational discovery (covered in Phase 11).

---

## 3. Prerequisites

* **Phase 03 & 04**: Accommodation catalog tables (`prop_properties`, `prop_photos`) and Internal Location tables (`loc_cities`, `loc_destinations`) populated with PostGIS 4326 geometry and spatial GIST indexes.
* **Redis 7 Instance**: Active and reachable via Spring Data Redis connection pool.

---

## 4. Business Logic & Rules

### 4.1 Strict Internal Spatial Calculation
1. All coordinate lookups, destination boundary centers, and distance calculations MUST be calculated natively in PostgreSQL using PostGIS functions.
2. The search service accepts either:
   * Explicit destination slug (e.g. `destination=lake-pichola`) which resolves coordinates from `loc_destinations`.
   * Explicit coordinates (`lat=24.5764&lon=73.6800&radiusKm=15`).
   * Bounding box coordinates (`swLat, swLon, neLat, neLon`) from the frontend map viewport.

### 4.2 Availability Intersection Rule
A property is deemed available for dates `[checkInDate, checkOutDate]` if and only if:
1. `status = 'PUBLISHED'`.
2. It has NO overlapping records in `book_stays` where:
   `booking_status IN ('AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN')` AND
   `check_in_date < :requestedCheckOut` AND
   `check_out_date > :requestedCheckIn`.
3. It has NO host calendar blockouts in `prop_calendar_blocks` intersecting the requested date range.

### 4.3 Redis Search Caching Protocol
1. Cache Key Strategy: `search:prop:v1:{MD5/SHA256 of normalized search criteria}`.
2. TTL: 300 seconds (5 minutes).
3. Cache Bypass: When dates are within 24 hours of today (last-minute booking surge), TTL drops to 60 seconds to avoid stale availability.

---

## 5. Database Changes

### 5.1 Indexes & Calendar Blockout Table (`V5_1__search_optimization.sql`)

```sql
-- ============================================================================
-- Migration: V5_1__search_optimization.sql
-- Description: Indexes for spatial search, calendar blockouts, and fast filtering
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Module: search-module
-- ============================================================================

-- 1. Table: prop_calendar_blocks (Host manual unavailability dates)
CREATE TABLE prop_calendar_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    block_start_date DATE NOT NULL,
    block_end_date DATE NOT NULL,
    reason VARCHAR(100), -- MAINTENANCE, PERSONAL_USE, SEASONAL_CLOSURE
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_block_dates CHECK (block_end_date >= block_start_date)
);

CREATE INDEX idx_prop_calendar_blocks_range 
ON prop_calendar_blocks (property_id, block_start_date, block_end_date);

-- 2. Composite Partial Indexes on prop_properties for fast search filtering
CREATE INDEX idx_prop_search_active 
ON prop_properties (status, stay_type, base_price_paise) 
WHERE deleted_at IS NULL AND status = 'PUBLISHED';

-- 3. Composite Index on capacity
CREATE INDEX idx_prop_capacity 
ON prop_properties (max_guests, bedrooms, beds) 
WHERE deleted_at IS NULL AND status = 'PUBLISHED';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement Search Criteria DTO:
  - `PropertySearchCriteria.java`: Destination, lat/lon, radius, check-in, check-out, min/max paise, stay types list, amenities list, pagination, sort (`PRICE_ASC`, `PRICE_DESC`, `DISTANCE`, `RATING`).
- [ ] Implement Dynamic Query Specification with Spring Data JPA & PostGIS:
  - `PropertySearchSpecification.java`: Uses `CriteriaBuilder` or native SQL builder joining `prop_properties`, `prop_photos` (cover photo), and `prop_amenities`.
  - Spatial radius clause: `ST_DWithin(p.location, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography, :radiusMeters)`.
  - Spatial distance selection: `ST_Distance(p.location, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography) / 1000.0`.
  - Subquery anti-join on booked dates and host calendar blocks.
- [ ] Implement Redis Query Caching Service:
  - `SearchCacheService.java`: Compute deterministic SHA-256 hash of search criteria, serialize page results to JSON, retrieve cached result on cache hit.
- [ ] Implement REST Controller `com.travellgo.search.controller.SearchController`:
  - `GET /api/v1/search/properties`: Paginated property discovery.
  - `GET /api/v1/search/properties/map`: Lightweight geo-points endpoint returning coordinates, ID, title, and nightly paise for rendering map markers.

---

## 7. Frontend Tasks (Next.js 15 Search & Map Page)

- [ ] Route `frontend/src/app/(guest)/search/page.tsx`:
  - Split screen layout: Left 55% scrollable property cards, Right 45% sticky Leaflet.js interactive map.
  - Responsive toggle button on mobile ("Show Map" / "Show List").
- [ ] Filter Sidebar / Modal (`frontend/src/components/search/SearchFilterDrawer.tsx`):
  - Dual-handle Indian Rupee price slider (₹500 to ₹50,000+).
  - Indian Stay Archetype multi-select chips (Haveli, Houseboat, Homestay, etc.).
  - Indian Amenities toggles (Pure Veg, Power Backup, Bonfire, Driver Accommodation).
- [ ] Interactive Leaflet Map (`frontend/src/components/map/PropertySearchMap.tsx`):
  - Custom HTML marker pills showing formatted price: `₹4,500`.
  - On hover / click: Highlight matching card in the left list and open popup card.
  - "Search as I move the map" checkbox capturing viewport bounding box.

---

## 8. API Contracts

### 8.1 Geo-Spatial Property Search
* **Method**: `GET`
* **Path**: `/api/v1/search/properties?destination=lake-pichola&checkIn=2026-12-20&checkOut=2026-12-25&guests=2&stayType=HAVELI&maxPricePaise=1000000&page=0&size=10`
* **Access**: Public
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Search executed successfully (Cache: MISS, QueryTime: 18ms)",
  "data": {
    "content": [
      {
        "id": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
        "title": "Heritage Mewar Haveli overlooking Lake Pichola",
        "slug": "heritage-mewar-haveli-lake-pichola-a9f82d",
        "stayType": "HAVELI",
        "city": "Udaipur",
        "state": "Rajasthan",
        "distanceKm": 0.45,
        "latitude": 24.5780,
        "longitude": 73.6821,
        "maxGuests": 4,
        "bedrooms": 2,
        "bathrooms": 2,
        "coverPhotoUrl": "http://localhost:9000/travellgo-property-photos/properties/8b12c4d5/cover_192.jpg",
        "nightlyPricePaise": 650000,
        "nightlyPriceInr": "₹6,500.00",
        "totalPricePaise": 3250000,
        "totalPriceInr": "₹32,500.00",
        "averageRating": 4.92,
        "totalReviews": 48,
        "isVegOnly": true,
        "hasPowerBackup": true
      }
    ],
    "page": 0,
    "size": 10,
    "totalElements": 1,
    "totalPages": 1,
    "isLast": true
  },
  "timestamp": "2026-11-23T18:45:00Z"
}
```

### 8.2 Map Markers Viewport Endpoint
* **Method**: `GET`
* **Path**: `/api/v1/search/properties/map?swLat=24.55&swLon=73.65&neLat=24.60&neLon=73.72`
* **Access**: Public
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Map markers loaded",
  "data": [
    {
      "id": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
      "title": "Heritage Mewar Haveli",
      "latitude": 24.5780,
      "longitude": 73.6821,
      "nightlyPricePaise": 650000,
      "nightlyPriceFormatted": "₹6.5k",
      "stayType": "HAVELI"
    }
  ],
  "timestamp": "2026-11-23T18:46:00Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `checkIn` | Valid ISO-8601 Date | `>= Current Date` | `INVALID_CHECKIN_DATE` |
| `checkOut` | Valid ISO-8601 Date | `> checkIn` AND `<= checkIn + 30 days` | `INVALID_CHECKOUT_DATE` |
| `guests` | Positive integer | `1 <= guests <= 20` | `INVALID_GUEST_COUNT` |
| `minPricePaise` | Non-negative integer | `>= 0` | `INVALID_PRICE_FILTER` |
| `maxPricePaise` | Greater than min | `maxPricePaise >= minPricePaise` | `INVALID_PRICE_RANGE` |
| `radiusKm` | Max search radius | `1.0 <= radiusKm <= 50.0` | `RADIUS_OUT_OF_BOUNDS` |

---

## 10. Security Requirements

1. **Denial of Service (DoS) Spatial Query Throttling**: Complex PostGIS `ST_DWithin` queries are computationally intensive. The endpoint is rate-limited to 30 requests/minute per IP, and maximum search radius is hard-capped at 50 kilometers.
2. **SQL Injection Neutralization**: All spatial parameters (`latitude`, `longitude`, `radius`) are bound as typed numeric parameters via Hibernate Spatial / JPA criteria, preventing SQL injection.

---

## 11. Testing Strategy

* **Testcontainers Integration Tests**:
  * Create 3 properties in Udaipur (0.5km, 3km, 18km from Lake Pichola) and 1 property in Jaipur.
  * Search centered at Lake Pichola with radius 10km -> Assert only 2 Udaipur properties returned.
  * Assert Jaipur property never appears in Udaipur searches.
* **Calendar Overlap Tests**:
  * Property A has booking from Dec 20 to Dec 24.
  * Search for Dec 22 to Dec 26 -> Property A is excluded from results.
  * Search for Dec 25 to Dec 28 -> Property A is included in results.
* **Redis Cache Hit Verification**:
  * Execute query -> Check cache hit status is `MISS`.
  * Execute same query -> Assert cache hit status is `HIT` and latency is `< 5ms`.

---

## 12. Acceptance Criteria

1. [ ] Spatial search accurately finds properties within requested radius using native PostGIS `ST_DWithin`.
2. [ ] Distance is returned in kilometers calculated using `ST_Distance`.
3. [ ] Properties with conflicting bookings or host calendar blockouts are strictly excluded from date-filtered searches.
4. [ ] Multi-faceted filters (stay type, veg only, price range) operate conjunctively with accurate results.
5. [ ] Subsequent identical queries within 5 minutes return cached payloads from Redis.
6. [ ] Zero external calls to Google Places API occur during discovery.

---

## 13. Completion Checklist

- [ ] `V5_1__search_optimization.sql` applied.
- [ ] PostGIS spatial query specifications written and compiled.
- [ ] Redis search caching layer operational.
- [ ] Search API endpoints tested against loaded mock stays in Goa and Udaipur.
- [ ] Next.js 15 split-screen list & Leaflet map component verified.
- [ ] Phase 05 reviewed and approved.
