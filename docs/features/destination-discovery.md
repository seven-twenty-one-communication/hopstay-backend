# Feature Specification: Destination Discovery (Zero-Cost Internal Location Engine)

**Feature ID:** `FEAT-02`  
**Status:** Proposed / Phase 04 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** `Explore` tab (Search Pill, Curated Destinations Carousel, Map View), `Ask Me` tab (Destination Context)  
**Related Docs:** [Location & Maps Architecture](../01_architecture/LOCATION-AND-MAPS.md) | [Location API Contracts](../03_api/LOCATION-API-CONTRACTS.md) | [Phase 04 Internal Location DB](../04_phases/phase-04-internal-location-db.md)

---

## 1. Feature Overview & Strict Location Rules

Indian Travelgo powers destination, locality, landmark, and attraction discovery exclusively from its **own PostgreSQL 16 + PostGIS curated destination database**, delivering sub-20ms autocomplete and rich Indian travel guides at zero external search API cost.

### Mandatory Location & Map Rules (Zero Google Places Policy)
1. **Zero Paid Google Places Search in MVP:** Google Places Autocomplete, Places Details, Places Photos, Nearby Search, and external Geocoding/Directions APIs are **strictly prohibited** in MVP.
2. **Internal Curated Destination Database (`loc_`):** Countries, States/UTs, Cities, Micro-localities (e.g., *Assagao, North Goa*; *Old Manali*; *Badi Chaupar, Jaipur*), Beaches, Forts, Hill Stations, and Rental Hubs are stored internally with `pg_trgm` fuzzy matching and PostGIS `GEOMETRY(Point, 4326)` spatial coordinates.
3. **Map Rendering Only:**
   - **Web (Next.js 15):** Configurable Leaflet renderer with properly licensed, attributed OpenStreetMap-compatible tiles.
   - **Mobile (React Native):** Native Google Maps SDK rendering **only** visual map tiles and backend-supplied coordinate pins — zero hidden Places/Geocoding/Directions calls.
4. **Provenance & Honesty:** Every destination, attraction, and straight-line proximity indicator (`~2.4 km from Baga Beach`) includes provenance timestamps and explicitly represents straight-line distance from stored internal coordinates, not live driving-route guarantees.
5. **Permission-Gated GPS:** "Near Me" discovery requests OS location permission explicitly only when the user taps `Use my current location`. Declining permission gracefully falls back to popular curated Indian destinations.

---

## 2. Visual & UX Direction

- **Explore Landing (`#F7F4EF` Warm Cream background):**
  - Floating Search Pill (`#FFFFFF`, soft shadow, `#E5E9E8` border): *"Where in India?"*
  - Horizontal Destination Mood Chips (`Beaches`, `Heritage`, `Hills`, `Spiritual`, `Weekend Getaways` — active state `#172B3A` fill with `#FFFFFF` text or `#F36B45` accent indicator).
  - Curated Destination Cards (e.g., *North Goa*, *Udaipur*, *Manali*, *Jaipur*, *Indore* *(Illustrative)*) showing verified TravelGo photography, best season badge, and count of approved stays & local rental hubs.
- **Destination Guide Detail Screen:** Hero photo, quick facts (Best time to visit, nearest airport/railhead), interactive map pins for curated highlights & approved stays, and direct CTAs: `Explore Stays in Udaipur` and `Ask Me to plan this trip`.

---

## 3. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Traveller opens Explore Tab"] --> B["Load Curated Indian Destinations & Mood Categories from Internal DB"]
    B --> C{"User Discovery Action"}

    C -- "Tap Search Pill & Type >= 2 chars (e.g., 'Udaip' or 'Goa')" --> D["Debounced (250ms) Query -> GET /api/v1/locations/autocomplete?q=..."]
    D --> E{"PostgreSQL pg_trgm + PostGIS Lookup"}
    E -- "Matches found (City, Locality, Landmark)" --> F["Render Grouped Suggestions (Cities, Neighbourhoods, Landmarks) with Stay Counts"]
    E -- "Zero Matches (e.g., typo or uncurated village)" --> F1["Show 'No matching TravelGo destination yet' + Popular Destinations (Goa, Jaipur, Manali) + Ask Me fallback"]
    E -- "Network / API Error" --> F2["Show Retry chip + Cached Recent Searches"]

    C -- "Tap 'Near Me' Chip" --> G{"OS Location Permission Granted?"}
    G -- "Denied / Restricted" --> G1["Explain permission is optional; offer manual city selector"]
    G -- "Granted (lat, lng)" --> H["GET /api/v1/locations/nearby?lat=...&lng=...&radiusKm=50"]
    H --> I{"Curated Locations Within Radius?"}
    I -- "Found" --> J["Display nearby destinations & straight-line distances from internal PostGIS coordinates"]
    I -- "None within 50km" --> I1["Show 'No curated hubs within 50 km' & offer closest major state hub or Browse All"]

    F --> K["Select Destination (e.g., Udaipur, Rajasthan)"]
    J --> K
    K --> L["GET /api/v1/locations/{slug} -> Open Destination Guide or Pre-fill Property Search"]
    L --> M["View Curated Highlights, Map Pins (Leaflet/Native SDK), Approved Stays & Local Rental Hubs"]
```

---

## 4. Functional Requirements & Data Model Summary

### 4.1 Location Hierarchy & Metadata
- **Hierarchy:** `COUNTRY` (`India`) -> `STATE` (`Goa`, `Rajasthan`, `Himachal Pradesh`, `Madhya Pradesh`) -> `CITY` (`Jaipur`, `Udaipur`, `Indore`) -> `LOCALITY` (`Assagao`, `Old Manali`, `C-Scheme`) -> `LANDMARK` (`Hawa Mahal`, `Baga Beach`, `Rajwada Palace`).
- **Required Attributes per Record:** `id`, `slug`, `displayName`, `type`, `parentLocationId`, `centroid (lat, lng)`, `boundingBox`, `description`, `bestMonths`, `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `imageAssetUrl`, `imageAttribution`, `provenanceSource`, `updatedAt`.
- **No Unapproved Third-Party Ingestion:** All destination text and photos are internally curated or explicitly licensed with stored attribution.

---

## 5. Proposed API Contracts (Not Yet Implemented)

> **Status Note:** All endpoints below are **Proposed API Contract (Not Yet Implemented)** aligned with [Location API Contracts](../03_api/LOCATION-API-CONTRACTS.md).

1. **`GET /api/v1/locations/autocomplete?q={query}&limit=10`** — *Proposed API Contract (Not Yet Implemented)*
   - Queries internal PostgreSQL `pg_trgm` trigram + prefix index; strictly zero external Places calls.
   - Returns grouped suggestions (`CITY`, `LOCALITY`, `LANDMARK`), parent display label (e.g., *"Assagao, North Goa, Goa"*), and `approvedStayCount`.
2. **`GET /api/v1/locations/featured?mood={category}`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns curated Indian destinations for `Explore` landing carousels.
3. **`GET /api/v1/locations/nearby?lat={lat}&lng={lng}&radiusKm=50`** — *Proposed API Contract (Not Yet Implemented)*
   - PostGIS `ST_DWithin` query returning nearby curated destinations and straight-line distance in `km`.
4. **`GET /api/v1/locations/{slug}`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns destination guide, seasonal tips, curated POIs/attractions, approved stay count, local rental hub count, and map bounding box.

---

## 6. States & Edge Cases

- **Loading State:** Warm Cream (`#F7F4EF`) background with Soft Grey (`#E5E9E8`) animated shimmer skeletons matching destination cards and search chips.
- **Empty State:** If a search returns zero internal locations (e.g., remote hamlet not yet curated), clearly state *"We haven't curated this location yet"* and display top Indian destinations plus an `Ask Me for nearby options` CTA — never silently call Google Places.
- **Error State:** Offline or `5xx` error displays non-blocking retry banner and preserves cached recent destination chips.
- **Accessibility:** Minimum `44x44pt` touch targets on mood chips and map pins; screen-reader labels announce destination name, state, and approved stay count.

---

## 7. Acceptance Criteria

1. Typing 2+ characters in the `Explore` search pill returns results solely from TravelGo's internal PostgreSQL/PostGIS catalog with zero network calls to Google Places APIs.
2. Web maps render using Leaflet with configured tile attribution; native mobile maps render pins supplied solely by TravelGo backend endpoints.
3. Denying GPS permission on `Near Me` never crashes or blocks browsing; the traveller can immediately pick a city manually.
4. Distance indicators explicitly communicate approximate straight-line distance (`~X.X km away`) derived from stored internal coordinates.
