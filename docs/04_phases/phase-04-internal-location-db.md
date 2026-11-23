# Phase 04: Internal Zero-Cost Location & Points of Interest Database

**Status**: `READY_FOR_DEV`  
**Phase ID**: `PHASE-04`  
**Target Completion**: Sprint 4  
**Document Reference**: `PHASE-04-INTERNAL-LOCATION-DB`  
**Module Scope**: `com.travellgo.location`, PostGIS Geospatial Engine, Trigram Search, Location Provider SPI  

---

## 1. Objective

Architect and seed a comprehensive, **Zero-Cost Internal Location & POI (Points of Interest) Engine** for **Indian Travelgo**. Eliminate 100% of recurring external Google Places API dependencies and costs (Places Nearby, Text Search, Details, Autocomplete, Place Photos) by persisting Indian states, cities, micro-destinations, and curated attractions directly in PostgreSQL 16 using PostGIS geospatial vector geometry (`GEOMETRY(Point, 4326)`) and Trigram (`pg_trgm`) GIN indexes. Provide a clean `LocationProvider` domain interface abstraction with an active `InternalLocationProvider` and a dormant, stubbed `GooglePlacesLocationProvider` to maintain architecture extensibility while ensuring ₹0 monthly location API bills.

---

## 2. Scope

### In-Scope
* **Hierarchical Indian Geography Data Model**:
  * States & Union Territories (`loc_states`): 28 States and 8 Union Territories with state codes and tourist regional flags.
  * Tier 1, 2, and 3 Indian Cities (`loc_cities`): PostGIS centroids, bounding boxes, airport codes, railway codes.
  * Curated Tourist Micro-Destinations (`loc_destinations`): Areas such as Anjuna & Palolem (Goa), Old City & Lake Pichola (Udaipur), Old Manali & Solang Valley (Manali), Amer & C-Scheme (Jaipur), Laxman Jhula & Tapovan (Rishikesh).
  * Points of Interest & Attractions (`loc_attractions`): Categorized by `BEACH`, `FORT_PALACE`, `TEMPLE_SPIRITUAL`, `FOOD_STREET`, `WATERFALL_NATURE`, `ADVENTURE_SPORT`, `MARKET_BAZAAR`.
* **Zero-Cost Provider Abstraction Pattern (SPI)**:
  * Interface `LocationProvider`: Methods `searchPlaces()`, `getPlaceDetails()`, `findNearbyAttractions()`, `suggestAutocomplete()`.
  * Implementation `InternalLocationProvider`: Active `@Primary` Spring Bean executing native PostGIS queries and trigram similarity calculations.
  * Implementation `GooglePlacesLocationProvider`: Stubbed / disabled profile bean that logs a warning if ever invoked.
* **Geospatial & Fuzzy Text Indexing**:
  * PostGIS 2D Spatial Index (`GIST`) on all point coordinates.
  * PostgreSQL Trigram GIN indexes (`gin(name gin_trgm_ops)`) on destination and attraction names for high-speed prefix and typo-tolerant search (`similarity > 0.3`).
* **Production Seed Data**:
  * High-fidelity initial seed dataset covering top 5 iconic Indian travel hubs: **Goa**, **Udaipur**, **Manali**, **Jaipur**, and **Rishikesh** with exact lat/long coordinates, descriptions, and visiting hours.
* **Database Migration**: Flyway script `V5__create_location_tables.sql`.

### Out-of-Scope
* Client-side map rendering (OpenStreetMap / Leaflet tiles or Google Maps SDK base layer are rendered on web/mobile; but zero Places API calls are made).
* Dynamic live traffic and turn-by-turn routing navigation (deferred to Phase 12).

---

## 3. Prerequisites

* **Phase 00 Foundation**: PostgreSQL 16 container running with `postgis` and `pg_trgm` extensions enabled (`V1__extensions.sql`).
* **Common Kernel**: `ApiResponse` and `BaseAuditEntity` accessible via Maven classpath.

---

## 4. Business Logic & Rules

### 4.1 Strict Zero-Cost Architectural Mandate
1. **No External Google Places Calls**: No developer or module may instantiate HTTP calls to `maps.googleapis.com/maps/api/place/*`.
2. **Local Resolution**: Any search bar typing, destination selector, attraction recommendation, or distance calculation must query `loc_cities`, `loc_destinations`, or `loc_attractions`.
3. **Map SDK Boundary**: Google Maps SDK (on mobile) or Leaflet/MapLibre (on web) may ONLY be used to render empty visual vector tiles and markers. The markers themselves, place titles, coordinates, and nearby discovery items are served 100% from our own Spring Boot REST endpoints.

### 4.2 Location Hierarchy & Coordinates
```
[loc_states] (e.g. Rajasthan - RJ)
       |
       v
[loc_cities] (e.g. Udaipur - UDR)
       |
       +---> [loc_destinations] (e.g. Lake Pichola Precinct)
                   |
                   v
             [loc_attractions] (e.g. City Palace, Jag Mandir, Bagore Ki Haveli)
```
* Coordinates must use standard WGS 84 (`SRID 4326`).
* Points are constructed using `ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)`. Note: PostGIS convention is `(longitude, latitude)` / `(X, Y)`.

### 4.3 Trigram Fuzzy Autocomplete Logic
* Queries under 3 characters use SQL prefix matching (`name ILIKE :query%`).
* Queries with 3 or more characters utilize `similarity(name, :query)` with a threshold `>= 0.3`, ordered by similarity score descending and popularity rank.

---

## 5. Database Changes

### 5.1 Flyway Migration: `V5__create_location_tables.sql`

```sql
-- ============================================================================
-- Migration: V5__create_location_tables.sql
-- Description: Zero-Cost Location Architecture: States, Cities, Destinations, POIs
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Module: location-module
-- ============================================================================

-- 1. Table: loc_states
CREATE TABLE loc_states (
    id SERIAL PRIMARY KEY,
    state_code VARCHAR(5) NOT NULL UNIQUE, -- RJ, GA, HP, UK, KL, MH, etc.
    name VARCHAR(100) NOT NULL UNIQUE,
    capital_city VARCHAR(100) NOT NULL,
    region VARCHAR(30) NOT NULL, -- NORTH, SOUTH, WEST, EAST, NORTH_EAST, CENTRAL
    is_union_territory BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Table: loc_cities
CREATE TABLE loc_cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_id INT NOT NULL REFERENCES loc_states(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    tier VARCHAR(10) NOT NULL DEFAULT 'TIER_2', -- TIER_1, TIER_2, TIER_3
    pincode_prefix VARCHAR(3) NOT NULL,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    is_popular_tourist_hub BOOLEAN NOT NULL DEFAULT FALSE,
    airport_code VARCHAR(3),
    railway_station_code VARCHAR(5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_cities_coords ON loc_cities USING GIST (coordinates);
CREATE INDEX idx_loc_cities_name_trgm ON loc_cities USING GIN (name gin_trgm_ops);
CREATE INDEX idx_loc_cities_slug ON loc_cities (slug);

-- 3. Table: loc_destinations (Micro-locations & tourist precincts)
CREATE TABLE loc_destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES loc_cities(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    tagline VARCHAR(255),
    description TEXT,
    destination_type VARCHAR(50) NOT NULL, -- BEACH_STRIP, HERITAGE_QUARTER, HILL_RIDGE, SPIRITUAL_GHAT
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    search_popularity_score INT NOT NULL DEFAULT 0,
    cover_photo_url VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_destinations_coords ON loc_destinations USING GIST (coordinates);
CREATE INDEX idx_loc_destinations_name_trgm ON loc_destinations USING GIN (name gin_trgm_ops);
CREATE INDEX idx_loc_destinations_slug ON loc_destinations (slug);

-- 4. Table: loc_attractions (Points of Interest / POIs)
CREATE TABLE loc_attractions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    destination_id UUID NOT NULL REFERENCES loc_destinations(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL, -- BEACH, FORT_PALACE, TEMPLE_SPIRITUAL, FOOD_STREET, WATERFALL_NATURE, ADVENTURE_SPORT, MARKET_BAZAAR
    description TEXT NOT NULL,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    timings VARCHAR(100), -- e.g. "09:00 AM - 06:00 PM"
    entry_fee_indian_paise BIGINT NOT NULL DEFAULT 0,
    entry_fee_foreign_paise BIGINT NOT NULL DEFAULT 0,
    recommended_duration_hours NUMERIC(3, 1) DEFAULT 2.0,
    best_time_of_day VARCHAR(30), -- SUNRISE, MORNING, AFTERNOON, SUNSET, NIGHT
    thumbnail_url VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_attractions_coords ON loc_attractions USING GIST (coordinates);
CREATE INDEX idx_loc_attractions_name_trgm ON loc_attractions USING GIN (name gin_trgm_ops);
CREATE INDEX idx_loc_attractions_category ON loc_attractions (category);

-- ============================================================================
-- SEED DATA: 5 Top Indian Tourist Hubs (Goa, Udaipur, Manali, Jaipur, Rishikesh)
-- ============================================================================

-- States
INSERT INTO loc_states (state_code, name, capital_city, region, is_union_territory) VALUES
('GA', 'Goa', 'Panaji', 'WEST', FALSE),
('RJ', 'Rajasthan', 'Jaipur', 'NORTH', FALSE),
('HP', 'Himachal Pradesh', 'Shimla', 'NORTH', FALSE),
('UK', 'Uttarakhand', 'Dehradun', 'NORTH', FALSE),
('KL', 'Kerala', 'Thiruvananthapuram', 'SOUTH', FALSE)
ON CONFLICT (state_code) DO NOTHING;

-- Cities
INSERT INTO loc_cities (id, state_id, name, slug, tier, pincode_prefix, coordinates, is_popular_tourist_hub, airport_code, railway_station_code)
VALUES
('a0000001-0000-0000-0000-000000000001', (SELECT id FROM loc_states WHERE state_code='GA'), 'North Goa', 'north-goa', 'TIER_2', '403', ST_SetSRID(ST_MakePoint(73.8180, 15.5494), 4326), TRUE, 'GOI', 'MAO'),
('a0000001-0000-0000-0000-000000000002', (SELECT id FROM loc_states WHERE state_code='RJ'), 'Udaipur', 'udaipur', 'TIER_2', '313', ST_SetSRID(ST_MakePoint(73.7125, 24.5854), 4326), TRUE, 'UDR', 'UDZ'),
('a0000001-0000-0000-0000-000000000003', (SELECT id FROM loc_states WHERE state_code='HP'), 'Manali', 'manali', 'TIER_3', '175', ST_SetSRID(ST_MakePoint(77.1887, 32.2396), 4326), TRUE, 'KUU', 'CDG'),
('a0000001-0000-0000-0000-000000000004', (SELECT id FROM loc_states WHERE state_code='RJ'), 'Jaipur', 'jaipur', 'TIER_1', '302', ST_SetSRID(ST_MakePoint(75.7873, 26.9124), 4326), TRUE, 'JAI', 'JP'),
('a0000001-0000-0000-0000-000000000005', (SELECT id FROM loc_states WHERE state_code='UK'), 'Rishikesh', 'rishikesh', 'TIER_3', '249', ST_SetSRID(ST_MakePoint(78.2676, 30.0869), 4326), TRUE, 'DED', 'RKSH')
ON CONFLICT (slug) DO NOTHING;

-- Destinations
INSERT INTO loc_destinations (id, city_id, name, slug, tagline, description, destination_type, coordinates, search_popularity_score)
VALUES
('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000001', 'Anjuna & Vagator', 'anjuna-vagator', 'Sunsets, Cliffs & Bohemian Flea Markets', 'Vibrant coastal hub famous for red laterite cliffs and lively beach shacks.', 'BEACH_STRIP', ST_SetSRID(ST_MakePoint(73.7431, 15.5808), 4326), 95),
('b0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000002', 'Lake Pichola Precinct', 'lake-pichola', 'Venice of the East & Royal Palaces', 'Romantic heart of Udaipur surrounded by historic havelis and mirror-like waters.', 'HERITAGE_QUARTER', ST_SetSRID(ST_MakePoint(73.6800, 24.5764), 4326), 92),
('b0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000003', 'Old Manali & Hadimba Forest', 'old-manali', 'Cedar Woods & Mountain Cafes', 'Charming village vibe surrounded by ancient deodar forests and apple orchards.', 'HILL_RIDGE', ST_SetSRID(ST_MakePoint(77.1812, 32.2472), 4326), 90),
('b0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000004', 'Amer & Pink City Heritage Zone', 'amer-pink-city', 'Grand Forts & Mughal-Rajput Architecture', 'Historic walled city featuring majestic hill forts, courtyards and vibrant bazaars.', 'HERITAGE_QUARTER', ST_SetSRID(ST_MakePoint(75.8507, 26.9855), 4326), 94),
('b0000001-0000-0000-0000-000000000005', 'a0000001-0000-0000-0000-000000000005', 'Tapovan & Laxman Jhula', 'tapovan-laxman-jhula', 'Yoga Capital of the World along Holy Ganga', 'Serene spiritual hub with Ganga riverbanks, ashrams, and adventure rafting points.', 'SPIRITUAL_GHAT', ST_SetSRID(ST_MakePoint(78.3245, 30.1347), 4326), 91)
ON CONFLICT (slug) DO NOTHING;

-- Attractions (POIs)
INSERT INTO loc_attractions (id, destination_id, name, slug, category, description, coordinates, timings, entry_fee_indian_paise, entry_fee_foreign_paise, recommended_duration_hours, best_time_of_day)
VALUES
-- Goa
('c0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'Anjuna Beach & Flea Market', 'anjuna-beach', 'BEACH', 'World-famous rocky shore known for its vibrant Wednesday flea market and seaside cafes.', ST_SetSRID(ST_MakePoint(73.7438, 15.5802), 4326), 'Open 24 Hours', 0, 0, 3.0, 'SUNSET'),
('c0000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000001', 'Chapora Fort', 'chapora-fort', 'FORT_PALACE', 'Historic red laterite fort with panoramic views of the Arabian Sea and Vagator Beach (Dil Chahta Hai spot).', ST_SetSRID(ST_MakePoint(73.7383, 15.6053), 4326), '09:00 AM - 05:30 PM', 0, 0, 1.5, 'SUNSET'),

-- Udaipur
('c0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000002', 'Udaipur City Palace', 'udaipur-city-palace', 'FORT_PALACE', 'Massive 400-year-old architectural marvel overlooking Lake Pichola with Mewar artifacts.', ST_SetSRID(ST_MakePoint(73.6835, 24.5762), 4326), '09:00 AM - 05:30 PM', 30000, 30000, 3.5, 'MORNING'),
('c0000001-0000-0000-0000-000000000004', 'b0000001-0000-0000-0000-000000000002', 'Bagore Ki Haveli & Folk Dance', 'bagore-ki-haveli', 'FORT_PALACE', 'Ancient waterfront haveli hosting evening Rajasthani Dharohar folk and puppet dance performances.', ST_SetSRID(ST_MakePoint(73.6811, 24.5794), 4326), '10:00 AM - 08:00 PM', 10000, 10000, 2.0, 'NIGHT'),

-- Manali
('c0000001-0000-0000-0000-000000000005', 'b0000001-0000-0000-0000-000000000003', 'Hadimba Temple', 'hadimba-temple', 'TEMPLE_SPIRITUAL', '16th-century pagoda-style wooden temple dedicated to Hidimbi Devi nestled amidst giant deodars.', ST_SetSRID(ST_MakePoint(77.1706, 32.2483), 4326), '08:00 AM - 06:00 PM', 0, 0, 1.0, 'MORNING'),
('c0000001-0000-0000-0000-000000000006', 'b0000001-0000-0000-0000-000000000003', 'Jogini Waterfall', 'jogini-waterfall', 'WATERFALL_NATURE', 'Picturesque mountain cascade offering a scenic 3km nature trek from Vashisht village.', ST_SetSRID(ST_MakePoint(77.1994, 32.2690), 4326), 'Open Daylight Hours', 0, 0, 3.0, 'MORNING'),

-- Jaipur
('c0000001-0000-0000-0000-000000000007', 'b0000001-0000-0000-0000-000000000004', 'Amer Fort & Maota Lake', 'amer-fort', 'FORT_PALACE', 'Iconic hilltop citadel showcasing majestic courtyards, Sheesh Mahal, and Rajput artistry.', ST_SetSRID(ST_MakePoint(75.8513, 26.9855), 4326), '08:00 AM - 06:00 PM', 10000, 50000, 3.0, 'MORNING'),
('c0000001-0000-0000-0000-000000000008', 'b0000001-0000-0000-0000-000000000004', 'Hawa Mahal (Palace of Winds)', 'hawa-mahal', 'FORT_PALACE', 'Five-story pink sandstone palace with 953 ornate jharokha honeycomb windows.', ST_SetSRID(ST_MakePoint(75.8267, 26.9239), 4326), '09:00 AM - 05:00 PM', 5000, 20000, 1.5, 'AFTERNOON'),

-- Rishikesh
('c0000001-0000-0000-0000-000000000009', 'b0000001-0000-0000-0000-000000000005', 'Triveni Ghat Evening Aarti', 'triveni-ghat-aarti', 'TEMPLE_SPIRITUAL', 'Spiritual confluence where hundreds gather daily for the holy Maha Aarti with floating diyas.', ST_SetSRID(ST_MakePoint(78.2936, 30.1030), 4326), '05:30 PM - 07:30 PM', 0, 0, 2.0, 'SUNSET'),
('c0000001-0000-0000-0000-000000000010', 'b0000001-0000-0000-0000-000000000005', 'Shivpuri River Rafting Point', 'shivpuri-rafting', 'ADVENTURE_SPORT', 'Renowned adrenaline hub offering Grade III and IV white-water rapids along the Ganga.', ST_SetSRID(ST_MakePoint(78.3892, 30.1348), 4326), '08:00 AM - 04:00 PM', 120000, 120000, 4.0, 'MORNING')
ON CONFLICT (slug) DO NOTHING;
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement JPA Entities in `com.travellgo.location.domain.entity`:
  - `LocState.java`
  - `LocCity.java` (with PostGIS Point `coordinates`)
  - `LocDestination.java`
  - `LocAttraction.java`
- [ ] Define Provider Interface `com.travellgo.location.service.LocationProvider`:
  ```java
  public interface LocationProvider {
      List<LocationSearchResult> searchAutocomplete(String query, int limit);
      List<AttractionDto> findAttractionsNearby(double lat, double lon, double radiusMeters);
      PlaceDetailsDto getPlaceDetails(UUID placeId);
  }
  ```
- [ ] Implement `@Service @Primary InternalLocationProvider`:
  - Execute PostgreSQL Trigram similarity query for `searchAutocomplete`:
    `SELECT d.id, d.name, c.name as city, s.name as state, similarity(d.name, :q) ... WHERE similarity > 0.3 ORDER BY similarity DESC LIMIT :limit`
  - Execute PostGIS spatial query for `findAttractionsNearby`:
    `SELECT a.* FROM loc_attractions a WHERE ST_DWithin(a.coordinates, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography, :radiusMeters) ORDER BY ST_Distance(...)`
- [ ] Implement stubbed `GooglePlacesLocationProvider`:
  - Marked with `@Profile("google-maps-costly-disabled")` or annotated with disabled condition.
  - Throws `UnsupportedOperationException("External Google Places API is strictly disabled to enforce zero operational cost.")`.
- [ ] Implement Location Controller `com.travellgo.location.controller.LocationController`:
  - `GET /api/v1/locations/autocomplete?q=anj`
  - `GET /api/v1/locations/cities`
  - `GET /api/v1/locations/destinations/{slug}`
  - `GET /api/v1/locations/attractions/nearby?lat=...&lon=...&radiusKm=10`

---

## 7. Frontend Tasks (Next.js 15 Zero-Cost Map & Search)

- [ ] Location Search Bar Component (`frontend/src/components/search/LocationSearchBar.tsx`):
  - Fast debounce (200ms) input triggering `/api/v1/locations/autocomplete`.
  - Dropdown grouping results by Cities, Micro-Destinations, and Attractions with distinct Indian iconography.
- [ ] Destination Showcase Page (`(guest)/destinations/[slug]/page.tsx`):
  - High-res cover image, historical overview, curated list of attractions.
  - PostGIS-powered nearby stays and rental scooter/car listings located in that destination.
- [ ] Leaflet.js Interactive Map View:
  - Free OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`).
  - Render custom SVG markers for Havelis, Houseboats, and Attractions with zero Google Places API usage.

---

## 8. API Contracts

### 8.1 Fuzzy Location Autocomplete (Trigram Powered)
* **Method**: `GET`
* **Path**: `/api/v1/locations/autocomplete?q=udaip`
* **Access**: Public
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Locations retrieved successfully",
  "data": [
    {
      "id": "a0000001-0000-0000-0000-000000000002",
      "type": "CITY",
      "title": "Udaipur",
      "subtitle": "Rajasthan, India",
      "slug": "udaipur",
      "latitude": 24.5854,
      "longitude": 73.7125
    },
    {
      "id": "b0000001-0000-0000-0000-000000000002",
      "type": "DESTINATION",
      "title": "Lake Pichola Precinct",
      "subtitle": "Udaipur, Rajasthan",
      "slug": "lake-pichola",
      "latitude": 24.5764,
      "longitude": 73.6800
    },
    {
      "id": "c0000001-0000-0000-0000-000000000003",
      "type": "ATTRACTION",
      "title": "Udaipur City Palace",
      "subtitle": "Historic Palace · Lake Pichola Precinct",
      "slug": "udaipur-city-palace",
      "latitude": 24.5762,
      "longitude": 73.6835
    }
  ],
  "timestamp": "2026-11-23T18:30:00Z"
}
```

### 8.2 Nearby Attractions via PostGIS Radius
* **Method**: `GET`
* **Path**: `/api/v1/locations/attractions/nearby?latitude=15.5808&longitude=73.7431&radiusKm=5`
* **Access**: Public
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Nearby attractions discovered within 5.0 km",
  "data": [
    {
      "id": "c0000001-0000-0000-0000-000000000001",
      "name": "Anjuna Beach & Flea Market",
      "category": "BEACH",
      "distanceMeters": 120,
      "latitude": 15.5802,
      "longitude": 73.7438,
      "entryFeeInr": "₹0.00",
      "bestTime": "SUNSET",
      "timings": "Open 24 Hours"
    },
    {
      "id": "c0000001-0000-0000-0000-000000000002",
      "name": "Chapora Fort",
      "category": "FORT_PALACE",
      "distanceMeters": 2780,
      "latitude": 15.6053,
      "longitude": 73.7383,
      "entryFeeInr": "₹0.00",
      "bestTime": "SUNSET",
      "timings": "09:00 AM - 05:30 PM"
    }
  ],
  "timestamp": "2026-11-23T18:35:00Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `q` (Search query) | Min 2 characters, max 100 | `^[a-zA-Z0-9\s,\-']{2,100}$` | `INVALID_SEARCH_QUERY` |
| `latitude` | Indian Coordinate Bound | `6.0 <= latitude <= 38.0` | `INVALID_COORDINATES` |
| `longitude` | Indian Coordinate Bound | `68.0 <= longitude <= 98.0` | `INVALID_COORDINATES` |
| `radiusKm` | Positive float, max 100 km | `0.1 <= radiusKm <= 100.0` | `RADIUS_OUT_OF_BOUNDS` |

---

## 10. Security Requirements

1. **SQL Injection Defense on Trigram Queries**: Use parameterized Spring Data JPA `@Query` or Hibernate Criteria API; never concatenate raw user search strings into SQL text.
2. **Public Endpoint Rate Limiting**: The autocomplete and nearby endpoints are public but throttled via Redis Token Bucket to 60 requests per minute per IP to protect against scraping.
3. **Audit Zero External Cost**: CI/CD pipeline scans and static analysis checks must fail build if any dependency to Google Places REST client is introduced.

---

## 11. Testing Strategy

* **Spatial Database Unit Tests (Testcontainers PostgreSQL 16 PostGIS)**:
  * `InternalLocationProviderTest`:
    * Query `findAttractionsNearby` centered at Anjuna (lat 15.5808, lon 73.7431) with 5km radius -> Assert Anjuna Beach and Chapora Fort returned in order of proximity.
    * Assert Triveni Ghat (Rishikesh) is NOT returned.
* **Fuzzy Trigram Tests**:
  * Autocomplete search for `"udaypur"` (misspelled) -> Asserts `"Udaipur"` is matched due to trigram similarity threshold.
* **Provider Bean Verification**:
  * Assert `LocationProvider` resolves to `InternalLocationProvider.class` in all active Spring profiles.

---

## 12. Acceptance Criteria

1. [ ] Flyway migration `V5__create_location_tables.sql` executes and populates states, cities, destinations, and attractions for Goa, Udaipur, Manali, Jaipur, and Rishikesh.
2. [ ] Spatial GIST indexes on coordinates and GIN trigram indexes on names are confirmed active in PostgreSQL system catalog.
3. [ ] Querying `/api/v1/locations/autocomplete?q=rishikesh` returns Tapovan, Laxman Jhula, and Triveni Ghat.
4. [ ] Calling `/api/v1/locations/attractions/nearby` uses native PostGIS `ST_DWithin` and returns accurate distance in meters.
5. [ ] Total monthly Google Places API billing for location lookups remains strictly ₹0.

---

## 13. Completion Checklist

- [ ] `V5__create_location_tables.sql` written and verified.
- [ ] PostGIS and Trigram queries implemented in `location-module`.
- [ ] `InternalLocationProvider` tested against Testcontainers.
- [ ] Fast Redis cache (5-min TTL) configured for frequent autocomplete queries.
- [ ] Leaflet / OpenStreetMap integration tested on frontend.
- [ ] Phase 04 reviewed and approved.
