# Screen Specification: Destination Pages (`/destinations/[slug]`)

**Cross-References:** [Web Overview](./web-overview.md) · [Explore Page](./explore-page.md) · [Search Results](./search-results.md) · [Ask Me](./ask-me.md) · [Location & Maps Architecture](../01_architecture/LOCATION-AND-MAPS.md)

---

## 1. Screen Purpose

Deliver rich, SEO-indexable, internally curated Indian destination guides (`/destinations/goa`, `/destinations/jaipur`, `/destinations/udaipur`, `/destinations/manali`, `/destinations/indore`) backed **100% by TravelGo's owned destination database** (zero paid Google Places Search), combining seasonal guidance, curated attractions/localities, verified stays, local rental hubs, and a contextual Ask Me launcher.

## 2. Target User

- Travellers researching *where* to stay and *what* to explore in a specific Indian destination before committing dates.
- Organic search visitors landing from queries like *"Best homestays in South Goa"* or *"Heritage stays in Udaipur"*.

## 3. Entry Points

- Destination tiles on `/` or `/explore`.
- Breadcrumb destination links on `/stays/[slug]`.
- Canonical destination links inside Ask Me responses (`/askme`).
- Direct SEO URLs (`/destinations/goa`).

## 4. Layout & Visual Hierarchy

1. **Breadcrumbs & Hero Banner (`#172B3A` overlay on destination cover):**
   - Breadcrumb: `Home > India > Rajasthan > Udaipur`
   - Destination Title (`H1`), state tag, editorial summary (*"The City of Lakes — heritage havelis, sunset ghats, and Aravalli views"*), Best Season badge (`Oct – Mar`), and quick CTA `Search stays in Udaipur` (`#F36B45`).
2. **Destination At-a-Glance Strip (`#F7F4EF`):**
   - 4 compact info pills: `Peak Season`, `Nearest Airport/Rail`, `Avg Stay Tariff (Illustrative)`, `Verified Stays & Hubs`.
3. **Popular Neighbourhoods / Localities Tab Grid (`#FFFFFF`):**
   - E.g. for Goa *(Illustrative)*: `Anjuna & Vagator`, `Assagao`, `Calangute & Baga`, `Palolem (South Goa)`, `Fontainhas (Panjim)` — each with vibe tag and stay count.
4. **Interactive Internal Map + Curated Attractions (`#FFFFFF` / `#F7F4EF`):**
   - Display-only Leaflet + licensed/OSM tile map plotting **TravelGo's internal PostGIS points only** (Beaches, Forts, Lakes, Curated Food Spots, Verified Stays, Local Rental Hubs).
   - Toggleable marker layers: `Stays`, `Attractions`, `Local Rental Hubs`.
5. **Top Verified Stays in [Destination]:** 4-card preview row + `View all stays in [Destination]` button linking to `/search?location=[slug]`.
6. **Local Rentals & Getting Around (`#local-rentals`):**
   - Curated list of local vendor hubs (e.g., *Anjuna Scooter & Bike Hub — From ₹399/day (Illustrative)*) with explicit note distinguishing local service vendor enquiries from accommodation bookings.
7. **Contextual "Ask Me about [Destination]" Strip (`#172B3A` Dark Card):**
   - 3 one-click destination prompts (e.g., *"3-day North vs South Goa itinerary"*, *"Family-friendly heritage stays in Udaipur under ₹6,000"*).

## 5. Components

- `DestinationHero`: Full-width `360px`–`440px` responsive banner with accessible dark gradient scrim (`rgba(23, 43, 58, 0.72)`).
- `LocalityChipGrid`: Clickable neighbourhood cards filtering the map and stay preview.
- `InternalPoiMap`: Leaflet adapter rendering backend-owned POIs (`#172B3A` pins for attractions, `#F36B45` price pills for stays, Distinct Mobility pin for rental hubs). Zero Google Places API calls.
- `SeasonalGuideAccordion`: Monsoon/Winter/Summer tips sourced from curated editorial records.
- `DestinationStayCarousel` & `LocalRentalHubList`.
- `AskMeDestinationLauncher`.

## 6. User Interactions

- Selecting a locality chip (`Assagao`, `Palolem`) smoothly pans the internal Leaflet map and filters the stay preview below.
- Toggling map layer chips (`Stays`, `Attractions`, `Rentals`) shows/hides corresponding markers.
- Clicking a map pin opens a compact card preview (`Title`, `Category`, `Starting ₹ rate` or `Curated distance`, `View Details`).
- Clicking `Search stays in [Destination]` routes to `/search?destination=[slug]` (with optional dates if selected).
- Clicking any Ask Me prompt routes to `/askme?destination=[slug]&q=...`.

## 7. Navigation Behaviour

- Clicking a stay card opens `/stays/[slug]`.
- Clicking `View all X stays` opens `/search?destination=[slug]`.
- Clicking a local rental hub card opens the vendor/service enquiry sheet or `/search?type=rentals&destination=[slug]`.

## 8. Data Required

- Destination record (`destinationId`, `slug`, `name`, `state`, `heroImage`, `editorialSummary`, `bestSeason`, `transitSummary`, `centerLat`, `centerLng`, `provenanceLabel`, `lastVerifiedAt`).
- Internal localities (`localityId`, `name`, `vibeTags[]`, `stayCount`, `centerLat`, `centerLng`).
- Internal curated POIs (`poiId`, `name`, `category`, `shortNote`, `lat`, `lng`, `sourceAttribution`).
- Top approved stays in destination (`4`–`8` items) & local vendor hubs.
- Illustrative example data for `/destinations/goa` *(Illustrative)*:
  - *Baga & Anjuna* (`46 stays`), *Palolem & Agonda* (`38 stays`), *Panjim Heritage* (`19 stays`).
  - Curated POIs: *Chapora Fort*, *Fontainhas Latin Quarter*, *Dudhsagar Excursion Point* (TravelGo Curated DB).
  - Rental Hub: *Calangute Two-Wheeler Point — Scooters from ₹399/day*.

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/destinations/{slug}` — SSR destination bundle (metadata, localities, curated POIs, top stays, local rental hubs).
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/destinations/{slug}/stays?locality={slug}&limit=8` — filtered stays for locality switching.

## 10. Loading State

- Hero skeleton (`#E5E9E8`) preserving aspect ratio to prevent Cumulative Layout Shift (CLS `< 0.1`).
- Map container displays Soft Grey (`#E5E9E8`) placeholder with centered `"Loading curated destination map..."` label until Leaflet initializes client-side.

## 11. Empty State

- If destination slug exists in catalog but currently has `0` approved stays: display editorial destination guide + POIs cleanly alongside notice `"We are currently onboarding verified stays in [Destination]. Ask Me can still help plan your trip or suggest nearby regions."`
- Unknown slug (`404`): custom TravelGo 404 page recommending `Goa`, `Jaipur`, `Udaipur`, `Manali`, and `Indore`.

## 12. Error State

- Map tile load failure displays fallback card list of localities & POIs with `"Interactive map tiles temporarily unavailable — browse curated places below."`
- Stay preview error renders localized retry button without breaking editorial content.

## 13. Success State

- Active locality chip highlighted in `#172B3A` fill with `#FFFFFF` text; map centers on selected locality with smooth fly-to animation (`prefers-reduced-motion` respected).

## 14. Validation Rules

- Slug normalized lowercase alphanumeric + hyphens (`^[a-z0-9-]+$`).
- All map coordinates validated within India bounding box before plotting.
- Displayed rates and distances explicitly labelled as from TravelGo's internal records (no unverified opening hours or live traffic claims).

## 15. Accessibility

- Map container includes keyboard-accessible alternative list of POIs and stays directly alongside/below (`"Browse list of curated places"` skip link).
- Map pins have descriptive `aria-label` (`"Casa Sol Boutique Villa, ₹6,400 per night"`).
- Hero text meets `>= 4.5:1` contrast over `#172B3A` gradient overlay.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** `1360px` container, 60/40 split for Internal Map + Curated POI List, 4-column stay preview row.
- **Tablet (`768px–1279px`):** Full-width map (`360px` height) above 2-column POI cards, 2-column stay grid.
- **Mobile Web (`<768px`):** Compact hero (`240px`), horizontal swipe locality pills, collapsible map accordion (`Show on Map` button to avoid scroll-trapping), horizontal stay carousel, 5-tab mobile bottom nav visible.

## 17. Acceptance Criteria

- [ ] Page renders server-side SEO metadata (`title`, `description`, canonical URL, OpenGraph tags) for indexed destinations.
- [ ] Zero Google Places API calls; all POIs, localities, and markers originate exclusively from TravelGo's internal API/DB.
- [ ] Tapping a locality chip filters stays and centers the Leaflet map cleanly.
- [ ] Contextual Ask Me prompts pre-fill `/askme` with destination context.
