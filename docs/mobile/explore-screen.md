# Explore Screen Specification (Tab 1)

> **Document Scope:** Root screen of Bottom Navigation Tab 1 (`Explore`). Inspired by Airbnb's marketplace discoverability and Scapia's warm editorial card polish, tailored 100% to Indian travel.  
> **Related Docs:** [Mobile Overview](./mobile-overview.md) · [Search & Discovery](./search-and-discovery.md) · [Search Results](./search-results.md) · [Local Services](./local-services.md) · [Ask Me](./ask-me.md)

---

## 1. Screen Purpose
Serve as the primary discovery storefront of TravelGo — enabling travellers to immediately search Indian destinations, browse stay categories, explore curated destination collections, discover nearby local rental/transport services, or jump into Ask Me AI planning with a single tap.

## 2. Target User
- **Dreaming / Browsing Travellers:** Exploring weekend getaways or holiday ideas without fixed dates yet.
- **Intent-Ready Travellers:** Tapping the search pill immediately to enter a city, dates, and guest count.
- **In-Destination Travellers:** Already in Goa, Jaipur, or Manali looking for stays or nearby scooter/car rentals.

## 3. Entry Points
- Default landing tab after Splash / Onboarding / Login.
- Tapping **Tab 1 (`Explore`)** from anywhere in the 5-tab bar.
- Deep link `travellgo://explore` or `https://travellgo.com/explore`.

## 4. Layout & Visual Hierarchy
1. **Top Canvas (`#F7F4EF` Warm Cream fading into `#FFFFFF`):**
   - Greeting row (compact): *"Namaste, Aarav"* (or *"Discover India, your way"* for guests) on left + Notification Bell icon (`44×44pt`, unread `#F36B45` dot) on right.
2. **Sticky Search Pill (Airbnb-inspired, elevated `#FFFFFF` card, `28px` radius, `1px` `#E5E9E8` border, soft shadow):**
   - Left magnifying glass (`#F36B45`), primary line `"Where to in India?"` (`15sp` SemiBold `#172B3A`), secondary subtext `"Anywhere · Any dates · Add guests"` (`12sp` `#172B3A` at `65%`).
   - Right circular filter/map quick-trigger icon (`#F7F4EF` pill).
3. **Horizontal Category Rail (`#FFFFFF` sticky strip below search pill):**
   - `All Stays`, `Beaches`, `Heritage Havelis`, `Hill Retreats`, `Villas`, `Homestays`, `Workations`, `Eco-Stays`.
   - Active category has `#172B3A` icon/text + `2px` `#F36B45` underline indicator.
4. **Curated Destination Chips / Cards ("Trending Indian Escapes"):**
   - Horizontal snap carousel: *Goa*, *Jaipur*, *Udaipur*, *Manali*, *Indore*, *Coorg* (Illustrative) with stay counts (e.g., *"140+ stays · From ₹1,850/night"*).
5. **Ask Me Contextual Banner Card (Warm Editorial Card):**
   - Subtle `#172B3A` Deep Navy card with `#F36B45` sparkle accent: *"Not sure where to stay? Ask TravelGo AI for a 3-day Goa or Jaipur plan."* -> Tapping opens **Tab 2 (`Ask Me`)** with a starter prompt.
6. **Featured Verified Stays Feed (Vertical + 1-col Full-Width Editorial Cards):**
   - Large `16:10` rounded photo carousel (`16px` radius) with swipeable dots, top-left `"TravelGo Verified"` pill (`#FFFFFF` / `#172B3A`) or `"Guest Favourite"`, top-right Wishlist Heart toggle.
   - Below photo: Stay Title (`Mewar Courtyard Haveli`), Location (`Old City, Udaipur`), Rating (`★ 4.86 (94)`), Key Highlight (`Heritage · Breakfast included`), Price (`₹4,800 / night` excl. GST in `#172B3A` Bold).
7. **Local Services Discovery Strip ("Ride & Explore Nearby"):**
   - Horizontal strip promoting verified local vendors (Scooters, Bikes, Cars, Local Transport) in popular hubs — e.g., *"Rent a Scooty in North Goa · From ₹400/day (Illustrative)"* -> `Explore Local Services`.
8. **Bottom Tab Bar:** Persistent 5-tab bar with **Explore** highlighted in `#F36B45`.

## 5. Components
- `ExploreHeaderBar` — Dynamic greeting + notification bell with badge count.
- `StickySearchPill` — Tappable pill triggering full-screen Search & Discovery modal.
- `CategoryFilterRail` — Horizontal scrollable icon + label strip with active `#F36B45` underline.
- `DestinationHighlightCard` — Square/portrait editorial tile (`Goa`, `Jaipur`, `Manali`, etc.).
- `AskMePromptBanner` — Deep Navy CTA banner deep-linking to Tab 2 (`AskMeTab`).
- `StayListingCard` — Swipeable image carousel (max 5 preview images), wishlist heart button, verified badge, rating, INR formatted price.
- `LocalServiceTeaserCard` — Compact card for scooters/bikes/cars/local transport linking to `LocalServices`.
- `ExploreSkeletonLoader` — Warm Cream/Soft Grey animated shimmer cards.

## 6. User Interactions
- **Tap Search Pill:** Opens [`search-and-discovery.md`](./search-and-discovery.md) modal with shared-element transition feel.
- **Tap Category Item:** Filters the Explore feed below in-place (with skeleton shimmer during fetch) without leaving Tab 1.
- **Tap Destination Tile (e.g., Jaipur):** Navigates directly to `SearchResults` pre-filtered for `Jaipur`.
- **Swipe Stay Card Photos:** Swipes horizontally across 3–5 cover photos without opening Property Details; tapping photo/title opens `PropertyDetails`.
- **Tap Wishlist Heart:** Optimistically toggles heart fill (`#F36B45`) with subtle spring animation and haptic tap; persists to backend if signed in or local guest wishlist + gentle sign-in toast.
- **Pull-to-Refresh:** Refreshes curated stays and personalised recommendations.

## 7. Navigation Behaviour
- `Search Pill` -> pushes `SearchAndDiscoveryModal` (tab bar hidden).
- `Destination Tile` / `View All Stays` -> pushes `SearchResults` (within Explore stack).
- `Stay Card` -> pushes `PropertyDetails` (tab bar hidden).
- `Ask Me Banner` -> switches to **Tab 2 (`AskMeTab`)** with optional pre-populated query.
- `Local Services Strip` -> pushes `LocalServicesHub` screen.
- `Notification Bell` -> pushes `NotificationsInbox`.

## 8. Data Required
- Authenticated user display name (optional; fallback for guests).
- Unread notification count (`integer`).
- Curated categories list (`id`, `label`, `iconKey`, `slug`).
- Curated Indian destinations (`destinationId`, `name`, `state`, `coverImageUrl`, `stayCount`, `startingPricePaise`).
- Featured stays feed (`propertyId`, `title`, `locality`, `city`, `rating`, `reviewCount`, `baseNightlyRatePaise`, `imageUrls[]`, `isWishlisted`, `propertyType`, `badges[]`).
- Local services summary teaser (`city`, `categoryCount`, `startingDailyPricePaise`).

## 9. Proposed API Dependencies
All Explore endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/explore/home?category={slug}&city={optional}&cursor={token}&limit=10` *(Proposed API Contract — Not Yet Implemented)*
   - Returns curated destinations, category metadata, and paginated verified stays.
2. `GET /api/v1/locations/destinations/featured` *(Proposed API Contract — Not Yet Implemented; backed by internal TravelGo PostGIS DB, zero Google Places API)*
   - Returns popular Indian hubs (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore`).
3. `POST /api/v1/wishlist/items` & `DELETE /api/v1/wishlist/items/{propertyId}` *(Proposed API Contract — Not Yet Implemented)*
   - Toggles saved status for authenticated users.
4. `GET /api/v1/notifications/unread-count` *(Proposed API Contract — Not Yet Implemented)*

## 10. Loading State
- **Initial Load:** Renders immediate static Search Pill + Category Rail skeleton + 3 `StayListingCard` shimmer blocks (`#E5E9E8` pulse over `#FFFFFF` cards on `#F7F4EF` background).
- **Category Switch:** Keeps Search Pill & Category Rail interactive; replaces feed below with card skeletons.
- **Pagination (Scroll End):** Subtle `#F36B45` spinner footer at bottom of feed.

## 11. Empty State
- **Selected Category Has No Featured Stays (e.g., rare filter combination):**
  - Warm illustration + *"No curated stays in this category right now"* + Primary Orange button `Show All Stays` (resets category to `All Stays`).

## 12. Error State
- **Feed Fetch Failure:** Show cached Explore snapshot if available with a compact `#172B3A` snackbar *"Showing saved listings. Pull down to refresh."*
- **No Cache + Network Error:** Centered error card: *"Unable to load stays right now"* + `Retry` button (`#F36B45`).
- **Wishlist Toggle Failure:** Revert optimistic heart state after 300ms and show subtle toast: *"Couldn't update wishlist. Please try again."*

## 13. Success State
- Smooth rendered feed with crisp photography, `en-IN` INR pricing (e.g., `₹3,450 / night`, `₹11,200 / night` Illustrative), accurate wishlist heart states, and responsive category filtering.

## 14. Validation Rules
- Prices displayed must come from integer paise divided by 100 and formatted cleanly (`₹X,XX,XXX`, rounding rule explicitly consistent with Checkout).
- Never display `0` rating as `0.0 ★`; instead show `"New"` badge until at least 1 verified review exists.
- Category slug must be validated against server-returned category allowlist before querying.

## 15. Accessibility
- Search Pill announced as single button: `"Search stays in India, Anywhere, Any dates, Add guests"`.
- Stay Cards announce summary concisely: `"Mewar Courtyard Haveli, Old City Udaipur, rated 4.86 from 94 reviews, 4,800 rupees per night"`.
- Wishlist heart has distinct label: `"Save Mewar Courtyard Haveli to wishlist"` / `"Remove from wishlist"`.
- Category rail supports horizontal swipe and screen-reader selection announcements.

## 16. Responsive Behaviour
- **Standard Phones (`360–430px`):** 1-column full-bleed cards (`16px` horizontal padding), 2.3 destination cards visible horizontally.
- **Tablets / Landscape (`>= 600px`):** 2-column grid for Stay Cards, 4+ destination cards visible, Search Pill capped at `600px` centered width.

## 17. Acceptance Criteria
- [ ] Explore renders as Tab 1 with the 5-tab bar in exact order (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).
- [ ] Approved colour palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) is applied consistently across header, search pill, category rail, and cards.
- [ ] Tapping the Search Pill opens Search & Discovery; tapping a category filters feed without full-page reload.
- [ ] Stay cards display INR (`₹`) pricing, verified status, rating/New badge, and interactive photo swipe + wishlist toggle.
- [ ] Destination data and local service teasers load without any Google Places Search API calls.
- [ ] Illustrative Indian destinations (Goa, Jaipur, Udaipur, Manali, Indore) and realistic INR tariffs display properly across loading, empty, error, and populated states.
