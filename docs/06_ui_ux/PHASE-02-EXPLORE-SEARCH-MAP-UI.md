# Phase 2 (Dec 6–11): Explore, Search, Category Rail & Zero-Cost Map UI/UX

**Goal:** Deliver the Airbnb-style Explore & Split Map/List discovery experience paired with Scapia-style editorial destination guides — powered 100% by our internal PostGIS catalog (zero Google Places API).  
**Backend Modules:** `loc_`, `search`

---

## 1. Scapia × Airbnb UX Reference

- **Airbnb Pattern:**
  - **Top Tri-Pillar Switcher:** `Stays` · `Rides` · `Explore` with tactile icons.
  - **Collapsing Search Pill:** Tapping expands a clean 3-step overlay (*Where in India?* → *When?* → *Who / Riders?*).
  - **Horizontal Category Rail:** Scrollable icon strip (*Heritage Havelis*, *Beachfront*, *Hill Retreats*, *Houseboats*, *Farmstays*, *Hostels*, *Budget*, *Couples Welcome*).
  - **Split Map/List View (Web)** & **Draggable Bottom Sheet over Map (Mobile):** Floating price pills (`₹3,499`) on map markers; tapping highlights the card without triggering any external Places API.
- **Scapia Pattern:**
  - **Editorial Destination Cards:** Full-bleed photography for Goa, Udaipur, Jaipur, Manali with "Best Season", "Starting at ₹...", and "Curated Spots Nearby" chips.

---

## 2. Screen & Route Inventory

### Mobile (`apps/mobile`)
1. **Explore Home (`ExploreTab`)** — Collapsing `SearchPill`, `PillarSwitcher`, horizontal category rail, vertical feed of `4:3` `ListingCard`s + "Explore Destinations" Scapia-style story cards.
2. **Search Modal Sheet** — Internal `pg_trgm` instant destination autocomplete (`GET /api/v1/locations/autocomplete`), date range calendar, guest counter.
3. **Map / List Toggle Screen** — Native Google Maps SDK (display-only) with custom price-pill markers from our backend + swipeable bottom sheet listing deck.
4. **Destination Guide Screen** — Hero photo, weather/season summary, tabbed *Attractions*, *Beaches/Forts*, *Stays*, and *Scooty Hubs* within `ST_DWithin` radius.

### Web (`apps/web`)
1. `/` (Home) — Sticky collapsing Airbnb header, category icon rail, 4-column responsive stay grid, Scapia-style curated Indian destination strip.
2. `/search` — 60% scrollable 2–3 column listing grid + 40% sticky Leaflet OSM map (`MapAdapter`) with hover-sync between cards and price pins + Filter Drawer (price range, property type, amenities, rules).
3. `/destinations/[slug]` — SEO-friendly SSR page (e.g., `/destinations/baga-beach-goa`) with internal nearby attractions, stays, and rental hubs.

---

## 3. Backend Alignment (`loc_`, `search`)

- Flyway `V5__create_location_tables.sql` (`loc_states`, `loc_cities`, `loc_destinations`, `loc_attractions`) with PostGIS `GIST` & `pg_trgm` `GIN` indexes.
- `LocationProvider` interface with active `InternalLocationProvider` (and `GooglePlacesLocationProvider` disabled/stubbed).
- Seed verified data for Goa (Baga, Calangute, Anjuna, Palolem), Udaipur, Jaipur, Manali, and Rishikesh.
- Search endpoint `GET /api/v1/search/stays` with PostGIS radial filter, date availability anti-join, and Redis 5-min query caching.

---

## 4. Acceptance Criteria

- [ ] Autocomplete responds in `< 20ms` from PostgreSQL `pg_trgm` with **zero** network calls to `maps.googleapis.com/maps/api/place/*`.
- [ ] Web `/search` renders synchronized Leaflet map markers and listing cards smoothly at `1280px` and `375px`.
- [ ] Mobile renders native map markers from internal coordinates and supports seamless Map ↔ List sheet dragging.
