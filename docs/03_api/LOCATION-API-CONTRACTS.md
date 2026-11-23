# Indian Travelgo — Zero-Cost Location System & API Contracts
**Platform Tagline**: Stay. Explore. Ride. Discover. All in One Place.  
**Version**: 1.0.0  
**Domain Prefix**: `loc_`  
**Base URL**: `/api/v1/locations`  

---

## 1. Architectural Mandate: Zero Google Places API Cost

> [!IMPORTANT]
> **Strict Zero-Cost Mandate**: Indian Travelgo enforces a strict ₹0 external location API policy.
> - **Tile Display Only**: Google Maps SDK (mobile) and Leaflet.js / OpenStreetMap (web) are used **strictly for rendering visual raster/vector map tiles and plotting coordinates**.
> - **Zero Places API Invocations**: The platform makes **ZERO** calls to Google Places Autocomplete, Google Places Nearby Search, Google Place Details, Google Place Photos, or Google Geocoding.
> - **Self-Hosted Geodata**: 100% of location autocomplete, city lookups, destination pages, beaches, monuments, tourist circuits, and rental hub discovery are served directly from our internal PostgreSQL 16 database powered by **PostGIS** (`GEOMETRY(Point, 4326)`) and **Trigram Search** (`pg_trgm`).

### 1.1 Interface Abstraction Pattern (`LocationProvider`)

The platform implements an inversion-of-control pattern to guarantee zero external vendor lock-in and zero unbudgeted billing spikes:

```
                          ┌───────────────────────────┐
                          │     LocationProvider      │
                          │        (Interface)        │
                          └─────────────▲─────────────┘
                                        │
                 ┌──────────────────────┴──────────────────────┐
                 │                                             │
   ┌───────────────────────────┐                ┌───────────────────────────┐
   │ InternalLocationProvider  │                │GooglePlacesLocationProvider│
   │      (ACTIVE / DEFAULT)   │                │     (STUBBED / DISABLED)  │
   │  PostgreSQL 16 + PostGIS  │                │  Throws UnsupportedEx     │
   │  Cost: ₹0.00 / month      │                │  External Cost: ₹0.00     │
   └───────────────────────────┘                └───────────────────────────┘
```

- In `InternalLocationProvider`, all autocomplete matches use PostgreSQL `pg_trgm` GIN/GiST indexes with word-similarity thresholds (`similarity >= 0.3`).
- In `InternalLocationProvider`, all radius distance queries execute using PostGIS spatial indexing (`GIST (location_geom)`) with `ST_DWithin(location_geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_meters)`.

---

## 2. Database Schema & Indexing Supporting the APIs

The location engine relies on three core tables in PostgreSQL 16:
- `loc_cities`: Tier-1, Tier-2, and major tourist cities across India.
- `loc_destinations`: Curated tourist destination areas (e.g., North Goa, South Goa, Old Udaipur, Pushkar, Leh, Munnar).
- `loc_attractions`: Verified monuments, beaches, viewpoints, heritage temples, adventure points, and scenic spots.
- `veh_pickup_hubs`: Verified physical pickup/return points for commercial rental vehicles.

### 2.1 Spatial & Trigram DDL Excerpt
```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Trigram Index for Instant Autocomplete (<5ms)
CREATE INDEX IF NOT EXISTS idx_loc_destinations_name_trgm 
  ON loc_destinations USING GIST (name gist_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_loc_attractions_name_trgm 
  ON loc_attractions USING GIST (name gist_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_loc_cities_name_trgm 
  ON loc_cities USING GIST (name gist_trgm_ops);

-- PostGIS Spatial GIST Index for Proximity & Geofencing (<3ms)
CREATE INDEX IF NOT EXISTS idx_loc_destinations_geom 
  ON loc_destinations USING GIST (center_geom);

CREATE INDEX IF NOT EXISTS idx_loc_attractions_geom 
  ON loc_attractions USING GIST (location_geom);

CREATE INDEX IF NOT EXISTS idx_veh_pickup_hubs_geom 
  ON veh_pickup_hubs USING GIST (hub_geom);
```

---

## 3. Location API Contracts

### 3.1 Trigram Autocomplete Search
- **Endpoint**: `GET /api/v1/locations/autocomplete`
- **Description**: Fast, multi-entity fuzzy search matching cities, destinations, and attractions as the user types. Zero third-party calls.
- **Cache Policy**: Redis 1-hour cache for queries $\le$ 3 characters; browser cache 10 minutes.

#### Query Parameters
| Parameter | Type | Required | Description | Example |
|:---|:---|:---|:---|:---|
| `q` | String | Yes | Partial query string (min 2 characters) | `Bag` or `Udaip` or `Hawa` |
| `limit` | Integer | No | Max matches returned per category (default: 5) | `5` |

#### Behind-the-Scenes PostgreSQL Query
```sql
SELECT 
    'ATTRACTION' AS entity_type,
    id, name, slug, category, latitude, longitude,
    similarity(name, 'Baga') AS sim_score
FROM loc_attractions
WHERE name % 'Baga' OR name ILIKE 'Baga%'
UNION ALL
SELECT 
    'DESTINATION' AS entity_type,
    id, name, slug, state, latitude, longitude,
    similarity(name, 'Baga') AS sim_score
FROM loc_destinations
WHERE name % 'Baga' OR name ILIKE 'Baga%'
ORDER BY sim_score DESC
LIMIT 10;
```

#### Request Example
```http
GET /api/v1/locations/autocomplete?q=Bag HTTP/1.1
Host: api.travellgo.com
Accept: application/json
```

#### Response Example (200 OK)
```json
{
  "success": true,
  "message": "Autocomplete suggestions retrieved.",
  "data": {
    "query": "Bag",
    "totalResults": 3,
    "suggestions": [
      {
        "entityType": "ATTRACTION",
        "id": "att_baga_beach_goa",
        "title": "Baga Beach",
        "subtitle": "Famous Nightlife & Water Sports Beach",
        "category": "BEACH",
        "slug": "baga-beach-north-goa",
        "city": "North Goa",
        "state": "Goa",
        "coordinates": {
          "latitude": 15.5553,
          "longitude": 73.7517
        },
        "highlight": "Baga Beach, North Goa"
      },
      {
        "entityType": "ATTRACTION",
        "id": "att_bagore_ki_haveli_udaipur",
        "title": "Bagore Ki Haveli",
        "subtitle": "18th-century Palace on Waterfront of Lake Pichola",
        "category": "HERITAGE_MONUMENT",
        "slug": "bagore-ki-haveli-udaipur",
        "city": "Udaipur",
        "state": "Rajasthan",
        "coordinates": {
          "latitude": 24.5795,
          "longitude": 73.6821
        },
        "highlight": "Bagore Ki Haveli, Udaipur"
      },
      {
        "entityType": "DESTINATION",
        "id": "dest_baga_arpora_belt",
        "title": "Baga - Calangute Coastal Belt",
        "subtitle": "Popular Tourism Zone with Beach Shacks & Nightlife",
        "category": "COASTAL_CIRCUIT",
        "slug": "baga-calangute-coastal-belt",
        "city": "North Goa",
        "state": "Goa",
        "coordinates": {
          "latitude": 15.5500,
          "longitude": 73.7530
        },
        "highlight": "Baga, North Goa"
      }
    ]
  },
  "timestamp": "2026-11-23T18:40:00.000Z",
  "correlationId": "req_loc_auto_01"
}
```

---

### 3.2 Destination Detail API
- **Endpoint**: `GET /api/v1/locations/destinations/{slug}`
- **Description**: Returns detailed destination content including weather, seasonal tourist peak months, cultural advisory, PostGIS bounding box, and counts of verified stays and commercial rental hubs.

#### Path Parameters
| Parameter | Type | Required | Description | Example |
|:---|:---|:---|:---|:---|
| `slug` | String | Yes | Unique URL-safe slug of destination | `north-goa` or `udaipur` |

#### Request Example
```http
GET /api/v1/locations/destinations/north-goa HTTP/1.1
Host: api.travellgo.com
Accept: application/json
```

#### Response Example (200 OK)
```json
{
  "success": true,
  "message": "Destination details retrieved successfully.",
  "data": {
    "destinationId": "dest_goa_north_01",
    "name": "North Goa",
    "slug": "north-goa",
    "state": "Goa",
    "country": "India",
    "tagline": "Golden Beaches, Portuguese Forts, Vibrant Shacks & Bustling Night Markets",
    "heroImageUrl": "https://cdn.travellgo.com/destinations/north-goa-hero.webp",
    "centerCoordinates": {
      "latitude": 15.5432,
      "longitude": 73.7554
    },
    "boundingBox": {
      "minLatitude": 15.4500,
      "maxLatitude": 15.7200,
      "minLongitude": 73.6800,
      "maxLongitude": 73.9200
    },
    "seasonalProfile": {
      "peakMonths": ["NOVEMBER", "DECEMBER", "JANUARY", "FEBRUARY"],
      "monsoonMonths": ["JUNE", "JULY", "AUGUST", "SEPTEMBER"],
      "idealStayDurationDays": 4,
      "averageTemperatureCelsius": 28
    },
    "culturalAdvisory": {
      "clothingTip": "Casual beachwear acceptable at beaches; modest clothing required for churches and heritage temples.",
      "scooterRentingAdvisory": "Helmets mandatory for both rider and pillion across Goa. Strictly ensure yellow-on-black commercial rental plate.",
      "nightSafetyScore": 4.8
    },
    "marketplaceSummary": {
      "verifiedAccommodationsCount": 142,
      "commercialRentalHubsCount": 28,
      "availableVehiclesCount": 380,
      "topStaysStartingPricePaise": 250000,
      "scootyStartingPricePaise": 45000
    }
  },
  "timestamp": "2026-11-23T18:40:30.000Z",
  "correlationId": "req_loc_dest_01"
}
```

---

### 3.3 Nearby Attractions API (PostGIS Spatial Radial Query)
- **Endpoint**: `GET /api/v1/locations/nearby-attractions`
- **Description**: Finds all verified points of interest (beaches, forts, temples, waterfalls) within `radius_km` of a coordinate. Calculated on-the-fly using PostGIS `ST_DWithin` with geography projections.

#### Query Parameters
| Parameter | Type | Required | Description | Example |
|:---|:---|:---|:---|:---|
| `lat` | Double | Yes | Center latitude (-90.0 to 90.0) | `15.5553` |
| `lng` | Double | Yes | Center longitude (-180.0 to 180.0) | `73.7517` |
| `radius_km`| Double | No | Radius in kilometers (default: 5.0, max: 25.0) | `5.0` |
| `category` | String | No | Filter: `BEACH`, `FORT`, `HERITAGE`, `TEMPLE`, `WATERFALL` | `BEACH` |

#### Behind-the-Scenes PostgreSQL Query
```sql
SELECT 
    a.id, a.name, a.slug, a.category, a.short_description,
    a.cover_image_url, a.entry_fee_paise, a.opening_hours,
    a.latitude, a.longitude,
    ROUND(ST_Distance(
        a.location_geom, 
        ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography
    ))::INT AS distance_meters
FROM loc_attractions a
WHERE ST_DWithin(
    a.location_geom, 
    ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, 
    :radius_meters
)
AND (:category IS NULL OR a.category = :category)
ORDER BY distance_meters ASC
LIMIT 20;
```

#### Request Example
```http
GET /api/v1/locations/nearby-attractions?lat=15.5553&lng=73.7517&radius_km=5&category=BEACH HTTP/1.1
Host: api.travellgo.com
Accept: application/json
```

#### Response Example (200 OK)
```json
{
  "success": true,
  "message": "Nearby attractions found.",
  "data": {
    "center": {
      "latitude": 15.5553,
      "longitude": 73.7517
    },
    "radiusKm": 5.0,
    "totalFound": 3,
    "attractions": [
      {
        "id": "att_baga_beach_goa",
        "name": "Baga Beach",
        "slug": "baga-beach",
        "category": "BEACH",
        "shortDescription": "Famous for parasailing, beach shacks, and vibrant sunset nightlife.",
        "coverImageUrl": "https://cdn.travellgo.com/attractions/baga_beach.webp",
        "entryFeePaise": 0,
        "entryFeeFormatted": "Free",
        "openingHours": "Open 24 Hours (Lifeguards 07:30 to 18:30)",
        "distanceMeters": 45,
        "coordinates": {
          "latitude": 15.5556,
          "longitude": 73.7515
        }
      },
      {
        "id": "att_calangute_beach_goa",
        "name": "Calangute Beach",
        "slug": "calangute-beach",
        "category": "BEACH",
        "shortDescription": "Known as the 'Queen of Beaches', expansive sandy coastline with water sports.",
        "coverImageUrl": "https://cdn.travellgo.com/attractions/calangute_beach.webp",
        "entryFeePaise": 0,
        "entryFeeFormatted": "Free",
        "openingHours": "Open 24 Hours",
        "distanceMeters": 1650,
        "coordinates": {
          "latitude": 15.5441,
          "longitude": 73.7552
        }
      },
      {
        "id": "att_anjuna_beach_goa",
        "name": "Anjuna Beach & Flea Market",
        "slug": "anjuna-beach",
        "category": "BEACH",
        "shortDescription": "Iconic rocky red cliffs, curl up cafes, and weekly craft flea markets.",
        "coverImageUrl": "https://cdn.travellgo.com/attractions/anjuna_beach.webp",
        "entryFeePaise": 0,
        "entryFeeFormatted": "Free",
        "openingHours": "Open 24 Hours",
        "distanceMeters": 3200,
        "coordinates": {
          "latitude": 15.5818,
          "longitude": 73.7423
        }
      }
    ]
  },
  "timestamp": "2026-11-23T18:41:00.000Z",
  "correlationId": "req_loc_attr_01"
}
```

---

### 3.4 Nearby Commercial Vehicle Hubs API
- **Endpoint**: `GET /api/v1/locations/nearby-rentals`
- **Description**: Finds all verified physical commercial vehicle pickup hubs within radius, sorted by distance. Shows real-time available stock of yellow-plate commercial Scooties, Motorcycles, and Self-Drive cars.

#### Query Parameters
| Parameter | Type | Required | Description | Example |
|:---|:---|:---|:---|:---|
| `lat` | Double | Yes | Center latitude | `15.5553` |
| `lng` | Double | Yes | Center longitude | `73.7517` |
| `radius_km`| Double | No | Radius in km (default: 3.0, max: 15.0) | `3.0` |
| `category` | String | No | `SCOOTY`, `MOTORCYCLE`, `SELF_DRIVE_CAR` | `SCOOTY` |

#### Request Example
```http
GET /api/v1/locations/nearby-rentals?lat=15.5553&lng=73.7517&radius_km=3&category=SCOOTY HTTP/1.1
Host: api.travellgo.com
Accept: application/json
```

#### Response Example (200 OK)
```json
{
  "success": true,
  "message": "Nearby commercial vehicle rental hubs found.",
  "data": {
    "center": {
      "latitude": 15.5553,
      "longitude": 73.7517
    },
    "radiusKm": 3.0,
    "totalHubsFound": 2,
    "hubs": [
      {
        "hubId": "hub_baga_creek_01",
        "hubName": "Baga Creek Commercial Vehicle Point",
        "providerName": "Coastal Goa Rides Pvt Ltd",
        "commercialLicenseNumber": "GA-RMC-2023-018",
        "address": "Near Baga Creek Bridge, Tito's Lane Junction",
        "distanceMeters": 310,
        "coordinates": {
          "latitude": 15.5568,
          "longitude": 73.7538
        },
        "operatingHours": "07:00 - 22:00",
        "contactPhone": "+919822109876",
        "availableInventory": {
          "SCOOTY": {
            "count": 14,
            "startingRatePaise": 45000,
            "startingRateFormatted": "₹450/day",
            "models": ["Honda Activa 6G", "TVS Jupiter 125"]
          },
          "MOTORCYCLE": {
            "count": 6,
            "startingRatePaise": 90000,
            "startingRateFormatted": "₹900/day",
            "models": ["Royal Enfield Classic 350", "Yamaha FZ-S"]
          }
        }
      },
      {
        "hubId": "hub_calangute_circle_01",
        "hubName": "Calangute Circle Hub #1",
        "providerName": "Goa Beach Wheels Rentals",
        "commercialLicenseNumber": "GA-RMC-2022-841",
        "address": "Opposite St. Anthony Chapel, Calangute-Baga Road",
        "distanceMeters": 1420,
        "coordinates": {
          "latitude": 15.5432,
          "longitude": 73.7554
        },
        "operatingHours": "06:30 - 23:00",
        "contactPhone": "+919822334455",
        "availableInventory": {
          "SCOOTY": {
            "count": 22,
            "startingRatePaise": 40000,
            "startingRateFormatted": "₹400/day",
            "models": ["Honda Activa 6G Premium", "Suzuki Access 125"]
          }
        }
      }
    ]
  },
  "timestamp": "2026-11-23T18:41:30.000Z",
  "correlationId": "req_loc_rent_01"
}
```

---

## 4. Performance & Caching Benchmarks

| Operation | Query Mechanism | Target p95 Latency | Target p99 Latency | Caching Layer |
|:---|:---|:---|:---|:---|
| **Autocomplete Search** | `pg_trgm` GIST Index | 4 ms | 11 ms | Redis key `cache:loc:auto:{hash}` (1 hr) |
| **Radial Attractions** | PostGIS `GIST (location_geom)` | 6 ms | 14 ms | Redis Geo-tile cache (6 hrs) |
| **Nearby Vehicle Hubs** | PostGIS `GIST (hub_geom)` | 5 ms | 12 ms | Redis (15 mins TTL, dynamic inventory) |
| **Destination Detail** | Direct PK/Slug Index | 2 ms | 5 ms | Redis (24 hrs) |

---

## 5. Summary of Zero External Cost Guarantee
- Google Maps SDK on mobile: Tile rendering within Google's free monthly tier.
- Leaflet.js on web: OpenStreetMap tiles via self-hosted caching tile proxy.
- Places API calls: **0 calls**.
- External Location API Cost: **₹0.00 / month**.
