# Screen Specification: Search Results (`/search`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Property Details](./property-details.md) · [Responsive Behaviour](./responsive-behaviour.md)

---

## 1. Screen Purpose

Enable fast, high-confidence comparison of verified Indian stays (and optional discovery filters) through synchronized list cards and an interactive map (`/search`), featuring Desktop 60/40 Split Map/List layout, seamless Tablet/Mobile Map/List toggling, comprehensive Indian-travel filters, and transparent INR (`₹`) pricing.

## 2. Target User

- High-intent travellers comparing prices, neighbourhoods, amenities, and cancellation flexibility for specific dates and guest counts.

## 3. Entry Points

- Submitting the Search Pill on `/`, `/explore`, or header.
- Clicking `Show Map` on `/explore`.
- Clicking `View all stays` from `/destinations/[slug]`.
- Direct shareable URL (`/search?location=goa&checkIn=2026-12-18&checkOut=2026-12-21&guests=2`).

## 4. Layout & Visual Hierarchy

### Desktop (`>=1280px`) — Split Map / List View
- **Top Sticky Bar (`#FFFFFF`, `1px` `#E5E9E8` border):**
  - Editable compact Search Pill (`Goa` · `18–21 Dec` · `2 guests`).
  - Horizontal quick-filter strip (`Price`, `Property Type`, `Instant Book`, `Free Cancellation`, `Couples Welcome`, `Pure Veg`, `More Filters`) + **Sort Dropdown** (`Recommended`, `Price: Low to High`, `Price: High to Low`, `Top Rated`, `Closest to Centre`).
- **Left Pane (`60%` width, independently scrollable):**
  - Result summary header: `"34 verified stays in Goa · 18–21 Dec · 3 nights"` + toggle `Display total before taxes / Display nightly rate`.
  - 2-column or 3-column Stay Card Grid (`gap-5`).
  - Numbered pagination footer (`1  2  3  Next`).
- **Right Pane (`40%` width, `sticky top-[132px] h-[calc(100vh-132px)]`):**
  - Full-height interactive Leaflet + OSM tile map displaying **backend-returned markers only**.
  - Top-left floating checkbox on map: `Search as I move the map`.
  - Price pill markers (`₹4,200`) in `#FFFFFF` with `#172B3A` bold text; hovered/selected marker turns `#172B3A` or `#F36B45` with `#FFFFFF` text and pops a compact mini-card preview.

### Tablet (`768px–1279px`) & Mobile (`<768px`) — Toggle View
- Default renders **List View** with a persistent floating pill at bottom centre (`Map` with map icon in `#172B3A`, `#FFFFFF` text).
- Tapping `Map` smoothly switches to **Full-Screen Map View** with a swipeable bottom carousel of stay cards and a floating `List` toggle pill.

## 5. Components

- `EditableSearchHeader`: Opens inline popover (Desktop) or full-screen search modal (Mobile) to edit destination, dates, guests.
- `FilterBar & FilterModal`:
  - **Price Range (INR):** Histogram slider `₹1,000` to `₹25,000+ / night`.
  - **Property Type:** Homestay, Boutique Villa, Heritage Haveli, Resort, Cottage/Cabin, Apartment.
  - **Booking & Policies:** Instant Book, Free Cancellation, Pay-at-Check-in ineligible note (online verified checkout).
  - **Indian Traveller Preferences:** Couples Welcome, Family Friendly, Pure Veg Kitchen, Wi-Fi / Workation Ready, Parking, Power Backup, Pool, AC.
  - **Proximity Filter:** Within `2 km / 5 km / 10 km` of an internal curated landmark or local rental hub.
- `SearchResultCard`: `4:3` image carousel, badges, title, locality, key highlights (`2 bedrooms · Free cancellation`), rating, nightly rate `₹4,200 / night` + total pre-tax/inclusive preview (`₹12,600 for 3 nights + taxes`).
- `SplitMapPane`: Leaflet map with custom HTML price-pin markers, zoom controls (`+`/`-`), and `Search this area` bounding-box trigger.

## 6. User Interactions

- Hovering over a stay card on Desktop highlights its corresponding price pin on the map in Primary Orange (`#F36B45`) and raises `z-index`.
- Clicking a map price pin opens an inline `MapStayPopupCard` (thumbnail, title, rating, `₹` price, heart toggle) and scrolls/highlights the matching card in the list.
- Dragging/zooming the map when `Search as I move the map` is enabled debounces (`450ms`) a bounding-box query (`north, south, east, west`) against TravelGo's PostGIS search endpoint.
- Applying filters inside the Filter Modal shows live matching count on the primary button (`Show 18 stays` in `#F36B45`).

## 7. Navigation Behaviour

- Every filter, sort, page, and map-bounds change updates URL search params (`router.replace` for map pan, `router.push` for page/filter submit).
- Clicking a stay card opens `/stays/[slug]?checkIn=...&checkOut=...&guests=...` (preserving dates and guests!). On desktop `>=1280px`, opens in new tab or clean route transition with preserved back-scroll state.

## 8. Data Required

- Query criteria (`locationSlug` or `bbox`, `checkIn`, `checkOut`, `guests`, `filters`, `sort`, `page`).
- Search response payload: `totalCount`, `facets` (price bounds, type counts), `items[]` (`propertyId`, `slug`, `title`, `locality`, `city`, `lat`, `lng`, `nightlyRatePaise`, `stayTotalBeforeTaxPaise`, `ratingAvg`, `reviewCount`, `instantBook`, `freeCancellation`, `images[]`, `badges[]`).
- Illustrative Goa search sample *(Illustrative)*:
  - *Casa Sol Boutique Villa, Anjuna* — `₹6,400/night` (`₹19,200` for 3 nights excl. GST) · `★ 4.86`
  - *Saltwater Courtyard, Assagao* — `₹4,100/night` (`₹12,300` for 3 nights excl. GST) · `★ 4.78`
  - *Palolem Bamboo Retreat, South Goa* — `₹2,750/night` (`₹8,250` for 3 nights excl. GST) · `★ 4.84`

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/properties/search` — supports `location`, `bbox`, `checkIn`, `checkOut`, `guests`, `minPricePaise`, `maxPricePaise`, `propertyTypes`, `amenities`, `instantBook`, `freeCancellation`, `couplesWelcome`, `pureVeg`, `sort`, `page`, `size`.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/locations/autocomplete?q={query}` — internal destination/locality lookup when editing location pill.

## 10. Loading State

- Initial or filter-change load displays Soft Grey (`#E5E9E8`) card skeletons in the list pane while map markers show subtle dimming overlay + top-center `"Updating map..."` pill (`#FFFFFF`).
- Filter modal count button displays spinner (`Updating count...`) during facet fetch.

## 11. Empty State

- **Zero exact matches:** Displays `"No stays match all your selected filters in Goa for 18–21 Dec."`
  - Suggests actionable relaxations: `Remove "Pool" filter (+6 stays)` or `Shift dates by ±1 day` + `Clear all filters` CTA (`#F36B45`).
  - Never fabricates fake listings or unverified external properties.

## 12. Error State

- Search API error renders full-width retry card in list pane (`"Unable to load search results. Please try again."` + `Retry`).
- Map tile error keeps list pane 100% usable and shows non-blocking badge in map pane (`"Map tiles couldn't load"`).

## 13. Success State

- Accurate result count header, synchronized map price pins, and instant filter chips (`Couples Welcome ×`, `₹2,000–₹6,000 ×`) displayed for one-tap removal.

## 14. Validation Rules

- `checkOut > checkIn`; if invalid dates arrive in URL, strip invalid dates, fall back to flexible undated browse, and display info banner `"Dates were cleared because check-out must be after check-in."`
- `minPrice <= maxPrice`; `guests` clamped `1`–`16`.
- Bounding box coordinates clamped within valid lat/lng range.

## 15. Accessibility

- Split view maintains logical keyboard focus order: Search Bar → Filter Strip → Sort → Stay List → Map Container.
- Map markers are keyboard focusable buttons (`aria-label="Casa Sol Boutique Villa, ₹6,400 per night"`), and screen-reader users can accomplish 100% of discovery in the List pane without needing the canvas map.
- Filter modal traps focus, announces live count changes, and closes on `Escape`.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 60% List (2-column grid at `1280px`, 3-column grid at `>=1536px`) / 40% Sticky Map side-by-side.
- **Tablet (`768px–1279px`):** Full-width 2-column list by default with floating `Map` toggle pill (`768–1023px`) or optional 50/50 toggle (`1024–1279px`). Filter modal renders as centered `640px` modal.
- **Mobile Web (`<768px`):** 1-column list cards, horizontally scrollable quick-filter chips, full-screen Filter Bottom Sheet, floating `Map` pill docked above the 5-tab Bottom Navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`). Tapping `Map` hides list and shows full-height map + horizontal bottom card carousel.

## 17. Acceptance Criteria

- [ ] Desktop (`>=1280px`) renders 60/40 split List/Map view; Mobile/Tablet switches cleanly via Map/List toggle.
- [ ] Hovering or selecting a card/pin synchronizes highlight state across List and Map.
- [ ] All filters, sort order, dates, and guests serialize cleanly to URL query params and survive page refresh.
- [ ] Zero Google Places API calls; map markers strictly match backend search results.
- [ ] Unbooked search results explicitly note availability is confirmed for selected dates only at detail/hold check.
