# Search Results Screen Specification

> **Document Scope:** Filtered stay search results with Sorting, Filter Sheet, Map/List Toggle, Infinite Scroll Pagination, and No-Results Recovery.  
> **Zero-Cost Map Rule:** Map view renders pins from TravelGo's internal PostGIS search response using visual map tiles only — **zero Google Places Search API calls**.  
> **Related Docs:** [Search & Discovery](./search-and-discovery.md) · [Property Details](./property-details.md) · [Location Architecture](../01_architecture/LOCATION-AND-MAPS.md)

---

## 1. Screen Purpose
Help travellers compare verified Indian accommodations matching their destination, dates, and guest count through fast filtering, sorting, transparent INR pricing, and an effortless Map/List toggle.

## 2. Target User
- Active travellers comparing 5–50 stays in a chosen city/area (e.g., *North Goa* or *Old City Jaipur*) by price, rating, neighbourhood, and amenities.

## 3. Entry Points
- Submitting search from **Search & Discovery Modal**.
- Tapping a Destination tile on **Explore** (e.g., *Udaipur*).
- Deep link `travellgo://search?city=Goa&checkIn=2026-12-18&checkOut=2026-12-21&guests=2`.

## 4. Layout & Visual Hierarchy
1. **Top Search Summary Bar (`#FFFFFF`, `1px` `#E5E9E8` bottom border):**
   - Back arrow (`44×44pt`) on left.
   - Tappable summary pill (`#F7F4EF`, `24px` radius): Line 1 `"Goa"` (`14sp` SemiBold `#172B3A`), Line 2 `"18–21 Dec · 2 guests"` (`12sp` `#172B3A` at `65%`).
   - Right Filter button (`Sliders` icon) with active filter count badge (`#F36B45` dot/number, e.g., `3`).
2. **Quick Filter & Sort Strip (`48px` horizontal scroll):**
   - `Sort: Recommended v` chip + quick toggles: `Price: ₹1.5k–₹5k`, `Free Cancellation`, `Breakfast Included`, `Pool`, `4.5★ & above`.
   - Active chips turn Deep Navy (`#172B3A`) fill with White (`#FFFFFF`) text.
3. **Result Count Header (List Mode):**
   - `"84 verified stays in Goa"` (`13sp` Medium `#172B3A`) + subtle `"Prices exclude GST"` or toggle `"Show total incl. taxes"` switch.
4. **List Mode (`FlatList` / Vertical Feed):**
   - Full-width `StayListingCard` items (`16px` radius, `#FFFFFF` card on `#F7F4EF` canvas):
     - Multi-photo swipe carousel, Wishlist heart, `"Verified Stay"` badge.
     - Title, locality (`"Anjuna, North Goa"`), rating (`★ 4.79 (62)`), key tags (`Wi-Fi · Pool · AC`), per-night INR (`₹4,200 / night`) + total stay estimate (`₹12,600 for 3 nights + ₹1,512 GST` Illustrative).
5. **Map Mode (Toggled View):**
   - Full-screen map canvas showing `#FFFFFF` / `#172B3A` price pills (`₹4,200`, `₹6,800` Illustrative; selected pin turns `#F36B45` with `#FFFFFF` text).
   - `"Search this area"` floating pill appears when user pans/zooms map (`#FFFFFF`, `#172B3A` text).
   - Bottom anchored preview card (horizontal swipeable `StayListingCard` mini-carousel) synced to selected map pin.
6. **Floating Map / List Toggle Pill (`#172B3A` Deep Navy, `#FFFFFF` text, `24px` radius):**
   - Centered `24px` above bottom safe area: `"Map"` (when in List) / `"List"` (when in Map).
7. **Bottom Tab Bar:** Hidden on Search Results to maximize map & card viewport (or optional consistent stack behaviour with Back returning to Explore).

## 5. Components
- `CompactSearchSummaryHeader` — Back + editable search pill + filter badge button.
- `QuickFilterChipBar` — Horizontal quick filters + Sort bottom-sheet trigger.
- `FilterBottomSheet` — Full modal sheet with:
  - Price Range Slider (`₹500` to `₹35,000+` per night, histogram optional).
  - Property Type chips (`Homestay`, `Villa`, `Heritage Haveli`, `Boutique Hotel`, `Eco-Cottage`, `Resort`).
  - Amenities (`Wi-Fi`, `Air Conditioning`, `Swimming Pool`, `Parking`, `Kitchen`, `Power Backup`, `Workspace`).
  - Booking Flexibility (`Free Cancellation`, `Instant Book`).
  - Minimum Rating (`4.0+`, `4.5+`).
  - Sticky Footer: `Clear filters` + `Show 34 stays` (`#F36B45`).
- `SortBottomSheet` — Radio options: `Recommended`, `Price: Low to High`, `Price: High to Low`, `Top Rated`, `Closest to Centre`.
- `InteractivePriceMap` — Visual map SDK rendering PostGIS pin coordinates returned by TravelGo backend.
- `MapPreviewCardPager` — Bottom horizontal card synced to map pins.
- `FloatingMapListToggle` — High-contrast `#172B3A` floating pill.

## 6. User Interactions
- **Tap Summary Pill:** Opens `SearchAndDiscoveryModal` pre-filled with current search parameters.
- **Tap `Filter` Button:** Opens `FilterBottomSheet`; live count (`Show X stays`) updates as filters change (debounced count preview call).
- **Tap `Map` Pill:** Cross-fades from List view to Map view preserving filters and scroll/selected item.
- **Tap Map Price Pin:** Highlights pin in `#F36B45` and smoothly scrolls bottom preview pager to that stay.
- **Pan Map:** Reveals `"Search this area"` button; tapping re-queries TravelGo PostGIS bounding box (`neLat, neLng, swLat, swLng`).
- **Scroll to Bottom (List Mode):** Automatically loads next page (`cursor` pagination) via infinite scroll.

## 7. Navigation Behaviour
- Tapping any `StayListingCard` or Map preview card pushes [`property-details.md`](./property-details.md) with `{ propertyId, checkIn, checkOut, guests }`.
- Back arrow returns to `Explore` (or previous screen).

## 8. Data Required
- Query state: `locationId`, `bbox` (in Map area search), `checkIn`, `checkOut`, `guests`, `sort`, `filters` (`minPricePaise`, `maxPricePaise`, `propertyTypes[]`, `amenities[]`, `freeCancellation`, `minRating`).
- Paginated results: `items[]`, `totalCount`, `nextCursor`, `hasMore`.
- Map pin lightweight payload: `propertyId`, `lat`, `lng`, `nightlyPricePaise`, `isSelected`.

## 9. Proposed API Dependencies
All Search endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/properties/search` *(Proposed API Contract — Not Yet Implemented)*
   - Query params: `locationId` (or `neLat,neLng,swLat,swLng`), `checkIn`, `checkOut`, `adults`, `children`, `propertyTypes`, `amenities`, `minPricePaise`, `maxPricePaise`, `minRating`, `freeCancellation`, `sort`, `cursor`, `limit=15`.
2. `GET /api/v1/properties/search/count` *(Proposed API Contract — Not Yet Implemented)*
   - Lightweight live count for Filter Sheet CTA (`"Show 34 stays"`).

## 10. Loading State
- **Initial / Filter Change Load:** Top header stays visible; 4 `StayListingCard` skeletons shimmer cleanly in `#E5E9E8`.
- **Infinite Scroll Next Page:** Bottom loading indicator (`#F36B45` spinner) + `"Loading more stays..."`; never freezes scroll.
- **Map Area Refresh:** Subtle top progress bar under summary pill while new pins load.

## 11. Empty State
- **No Results for Strict Filters (e.g., `Manali` + `Pool` + `< ₹1,500/night`):**
  - Illustration + *"No stays match all these filters"*
  - Helpful context: *"Try removing 1–2 filters or widening your price range."*
  - Two clear buttons: `Reset Filters` (`#F36B45` primary) + `Expand Dates ±3 Days` (secondary outline).
- **No Results in Destination / Sold Out Dates:**
  - Suggest nearby curated Indian destinations from TravelGo DB (e.g., *"Sold out in Old Manali for these dates — explore Vashisht or Naggar stays nearby"*).

## 12. Error State
- **Search API Timeout / 5xx:** Show friendly retry card (`"Couldn't load search results"` + `Retry` button) without erasing user's selected filters.
- **Map Tile Failure:** Show fallback message *"Map tiles unavailable right now"* with one-tap `Switch to List View` button.

## 13. Success State
- Crisp list or interactive pin map showing accurate INR tariffs, real availability for selected dates, active filter count badge, and instant pagination.

## 14. Validation Rules
- `minPricePaise <= maxPricePaise`; slider snaps in `₹500` increments.
- Bounding-box coordinates validated (`-90 <= lat <= 90`, `-180 <= lng <= 180`) before firing `"Search this area"`.
- Filter state URL/navigation params sanitized so invalid enums fall back to defaults silently.

## 15. Accessibility
- Floating toggle clearly labelled `"Switch to Map view"` / `"Switch to List view"`.
- Filter button announces active count: `"Filters, 3 active"`.
- In Map mode, provide an accessible list of visible pins or encourage screen-reader users via `"List view recommended for screen readers"` announcement on map focus.

## 16. Responsive Behaviour
- **Standard Phones:** 1-column cards in List mode; bottom preview card takes `~28%` viewport height in Map mode.
- **Tablets / Landscape (`>= 768px`):** Split-screen layout (air-gapped 50% scrollable List on left + 50% interactive Map on right), hiding the floating toggle when both are side-by-side.

## 17. Acceptance Criteria
- [ ] Summary bar displays destination, dates, and guest count and opens Search modal on tap.
- [ ] Filter Sheet updates live match count and applies filters (`price`, `property type`, `amenities`, `free cancellation`, `rating`) accurately.
- [ ] Sorting supports Recommended, Price Low-High, Price High-Low, and Top Rated.
- [ ] Map/List toggle switches smoothly without losing query or filter state; map renders pins strictly from TravelGo search API (zero Google Places API).
- [ ] Infinite scroll loads subsequent pages smoothly until `hasMore === false` (`"You've seen all 84 stays"` footer).
- [ ] Empty state offers one-tap `Reset Filters` recovery.
