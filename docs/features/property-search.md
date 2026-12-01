# Feature Specification: Property Search & Marketplace Discovery

**Feature ID:** `FEAT-03`  
**Status:** Proposed / Phase 05 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** `Explore` tab (Search Pill -> Search Results List / Map Toggle -> Filter Sheet -> Property Detail)  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Phase 05 Search & Discovery](../04_phases/phase-05-search-and-discovery.md) | [Phase 02 Explore UI](../06_ui_ux/PHASE-02-EXPLORE-SEARCH-MAP-UI.md)

---

## 1. Feature Overview & Business Rules

Property Search enables travellers to discover approved Indian accommodations (homestays, boutique villas, heritage havelis, eco-cottages, hostels, serviced apartments) across curated destinations using structured filters, list/map dual views, and accurate date-aware pricing.

### Core Business Rules
1. **Approved Inventory Only:** Only properties in `PUBLISHED` / `APPROVED` state with active host status appear in search results. Draft, suspended, or rejected listings are excluded server-side.
2. **Search Never Guarantees Availability:** Cached/indexed search cards show indicative nightly base tariffs when dates are unselected, or server-computed estimated stay totals when dates are provided. Final availability and exact price lock occur only via live availability check before checkout ([Availability & Pricing](availability-and-pricing.md)).
3. **All Prices in INR (`₹`) / Paise Backend:** Backend DTOs transmit integer paise (`BIGINT`); frontend formats Indian numbering (`₹4,500`, `₹1,25,000`) with clear tax disclosure (`+ taxes` or inclusive breakdown).
4. **Zero External Places Calls:** Map bounding-box searches (`Move map to search this area`) query TravelGo's PostGIS spatial index exclusively.
5. **Sort & Ranking Transparency:** Default sort (`Recommended`) prioritizes verified availability, listing completeness, and guest rating; explicit sort options include `Price: Low to High`, `Price: High to Low`, `Top Rated`, and `Distance from Destination Center`.

---

## 2. Visual & UX Direction

- **Airbnb Marketplace Usability + Scapia Polish:**
  - **Sticky Compact Search Header:** Displays `Location · Dates · Guests` summary pill (e.g., *North Goa · 14–17 Dec · 2 Guests*) with tap-to-edit modal and Filter button with active filter badge count.
  - **Category Strip:** Horizontal scrollable icon strip (`All Stays`, `Heritage Havelis`, `Beach Villas`, `Hill Cottages`, `Homestays`, `Hostels`, `Workations`).
  - **Listing Cards:** 4:3 rounded image carousel (`#E5E9E8` placeholder), top-right Wishlist Heart toggle, Property Type & Locality label (*Boutique Villa in Assagao, Goa — Illustrative*), Star Rating (only shown if verified reviews exist, else *"New"* badge), Nightly/Total Price in `#172B3A` bold, and subtle cancellation badge (*Free cancellation available*).
  - **Floating `Map` / `List` Toggle Pill:** `#172B3A` pill button centered above the 5-tab Bottom Navigation Bar.
  - **Map View:** Interactive price-tag pins (`₹4,800`) in `#FFFFFF` with `#172B3A` text; selected pin turns `#F36B45` with `#FFFFFF` text and slides up a compact preview card.

---

## 3. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Traveller taps Search Pill on Explore Tab"] --> B["Search Composer Sheet: Choose Destination, Check-in/Check-out Dates, Guests (Adults/Children/Infants)"]
    B --> C{"Input Valid?"}
    C -- "Check-out <= Check-in or Guests > Max Limit" --> C1["Disable Search CTA & show inline date/guest validation error"]
    C1 --> B
    C -- "Valid" --> D["Tap 'Search Stays' -> GET /api/v1/properties/search"]
    D --> E{"Backend PostGIS + Filter Query Result"}
    E -- "API / Network Timeout" --> E1["Show Non-Blocking Error Banner with 'Retry Search' CTA"]
    E -- "0 Matching Properties" --> E2["Show Empty State: Suggest removing filters, shifting dates (+/- 3 days), or exploring nearby cities"]
    E2 --> F["Adjust Filters or Dates"]
    F --> D
    E -- "Results Returned (Paginated)" --> G["Render Property Cards List + Map Toggle Pill"]

    G --> H{"Traveller Interaction"}
    H -- "Open Filters Modal (Price Range ₹, Stay Type, Amenities, Instant Book, Free Cancellation)" --> I["Apply Filters -> Re-query GET /api/v1/properties/search"]
    I --> E
    H -- "Switch to Map View & Pan/Zoom" --> J["Show 'Search this area' Pill -> Query by Bounding Box (neLat, neLng, swLat, swLng)"]
    J --> E
    H -- "Tap Wishlist Heart on Card" --> K["Auth Check -> Optimistic Toggle -> Sync Wishlist"]
    H -- "Tap Property Card" --> L["Navigate to Property Detail Screen (GET /api/v1/properties/{propertyId})"]
```

---

## 4. Search Filters & Parameters

| Filter Group | Parameters | Notes |
|---|---|---|
| **Location** | `locationSlug` OR `bbox` (`neLat, neLng, swLat, swLng`) | Internal PostGIS only |
| **Dates & Occupancy** | `checkIn` (`YYYY-MM-DD`), `checkOut`, `adults`, `children`, `infants` | Filters properties supporting `adults + children <= maxGuests` and without full-block calendar exclusions |
| **Price Range** | `minPricePaise`, `maxPricePaise` | Slider in INR (`₹1,000` to `₹50,000+`) |
| **Stay Type** | `HOMESTAY`, `VILLA`, `HERITAGE_HAVELI`, `COTTAGE`, `BOUTIQUE_HOTEL`, `HOSTEL`, `APARTMENT` | Multi-select |
| **Amenities** | `WIFI`, `AC`, `POOL`, `PARKING`, `KITCHEN`, `POWER_BACKUP`, `PET_FRIENDLY`, `WORKSPACE` | Important Indian market filters (e.g., `POWER_BACKUP`) |
| **Booking & Policy** | `instantBookOnly`, `freeCancellationOnly` | Boolean toggles |
| **Pagination & Sort** | `page`, `size` (default 20, max 50), `sort` (`RECOMMENDED`, `PRICE_ASC`, `PRICE_DESC`, `RATING_DESC`) | Cursor or deterministic page + tie-breaker |

---

## 5. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/properties/search`** — *Proposed API Contract (Not Yet Implemented)*
   - Accepts location/bbox, dates, guest counts, price bounds, stay types, amenities, booking rules, sort, and pagination.
   - Returns `{ items: PropertyCardSummary[], totalCount, page, size, mapClusterHints }` where every item includes `propertyId`, `title`, `propertyType`, `localityName`, `cityName`, `lat`, `lng`, `coverImageUrls`, `nightlyRatePaise`, `estimatedTotalPaise` (if dates supplied), `averageRating` (nullable), `reviewCount`, `instantBook`, `cancellationTier`.
2. **`GET /api/v1/properties/{propertyId}`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns full canonical property detail: gallery, host summary, verified amenities, house rules, check-in/out times, exact locality & straight-line landmark distances, cancellation policy text, and recent verified reviews.

---

## 6. States & Responsive Behaviour

- **Loading State:** Skeleton cards (`4:3` image box + 3 text lines in `#E5E9E8`) and disabled filter pill shimmer; map view renders skeleton pill markers.
- **Empty State:** Friendly illustration + *"No stays match all your filters in Manali (Illustrative)"* + one-tap `Clear all filters` and `Expand search radius` buttons.
- **Responsive Web Behaviour:**
  - Desktop (`>= 1024px`): Split-screen layout (left 58% scrollable 2-column grid of property cards; right 42% sticky Leaflet map).
  - Tablet (`768px–1023px`): 2-column list with floating `Map` toggle.
  - Mobile (`< 768px`): Single-column card list with floating `Map` toggle above the 5-tab Bottom Navigation Bar.

---

## 7. Acceptance Criteria

1. Searching with location, dates, and guest count filters out unapproved properties and properties whose `maxGuests` is below requested occupancy.
2. Applying or clearing filters updates URL query parameters (web) and triggers paginated backend refresh without losing scroll context unexpectedly.
3. Toggling between List and Map views preserves active filters and highlights the selected property pin in `#F36B45`.
4. All prices display in INR (`₹`) using Indian comma grouping, and properties without reviews display `"New"` instead of `0.0 ★`.
5. No Google Places API calls are made during search, filtering, or map panning.
