# Screen Specification: Explore Page (`/explore`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Destination Pages](./destination-pages.md) · [Search Results](./search-results.md)

---

## 1. Screen Purpose

Provide an Airbnb-inspired, browse-first marketplace discovery feed (`/explore`) where travellers can explore Indian stays by vibe/category, browse curated destination collections, discover verified local rental hubs, and jump seamlessly into filtered search or property details.

## 2. Target User

- Inspiration-driven travellers who know *when* or *how* they want to travel (e.g., *"Beach villas in Goa"*, *"Heritage stays in Rajasthan"*, *"Mountain cabins"*) before picking a single property.
- Mobile-first web users landing directly on Tab 1 (`Explore`).

## 3. Entry Points

- Mobile Bottom Tab 1 (`Explore`).
- Header `Explore` navigation link.
- `Explore all stays` CTA from Landing Page (`/`).

## 4. Layout & Visual Hierarchy

1. **Sticky Search & Category Header (`#FFFFFF`):**
   - Collapsing Search Pill (`Where` · `Dates` · `Guests`).
   - Horizontal scrollable **Category Icon Rail** (`Beach Stays`, `Heritage Havelis`, `Mountain Cabins`, `Homestays`, `Boutique Villas`, `Couples Welcome`, `Pure Veg`, `Workations`, `Near Rental Hubs`).
   - Right-pinned `Filters` pill button (`#E5E9E8` border) + `Show Map` toggle chip.
2. **Curated Discovery Collections (`#F7F4EF`):** Horizontal collection cards (e.g., *"Winter Sun in South Goa"*, *"Royal Courtyards of Udaipur & Jaipur"*, *"Quiet Himalayan Workations in Manali"*).
3. **Primary Stay Grid (`#FFFFFF` / `#F7F4EF` alternating cards):** Responsive multi-column grid of verified stays matching the active category pill.
4. **Local Mobility & Discovery Banner:** Clean horizontal strip showcasing available **Local Rental Hubs** in popular cities (scooters, motorcycles, chauffeur/self-drive cars listed by local vendors) with link to filtered local rental search or destination pages.
5. **Load More / Infinite Pagination Footer:** Explicit `Show more stays` button (accessibility-friendly over uncontrolled infinite scroll) showing count (`Showing 12 of 48 verified stays`).

## 5. Components

- `CategoryTabRail`: Scrollable horizontal chips with `24px` line icons, `2px` `#F36B45` underline on active category, left/right chevron scroll buttons on desktop.
- `EditorialCollectionCard`: `16:10` image card with `#172B3A` bottom gradient, collection title, stay count, and starting INR tariff.
- `ExploreStayCard`: `4:3` rounded (`16px`) photo carousel (max 5 photos), swipeable on touch / arrows on hover desktop, top-left trust pill (`Guest Favourite` or `Verified Host`), top-right `WishlistHeartButton`, title, locality/state, distance to nearest internal landmark (if location filter active), rating (`★ 4.88`), and `₹X,XXX / night` (`tabular-nums`, `excl. taxes` caption).
- `LocalHubHighlightCard`: Displays hub city (e.g., `Anjuna Scooter Hub`, `Jaipur Old City Rentals`), starting daily rate (e.g., `From ₹399/day (Illustrative)`), and `Commercial Plate Verified` / `Local Vendor` badge.
- `FloatingMapPill`: Centered bottom pill (`Show Map` in `#172B3A` with `#FFFFFF` text) on desktop/mobile to jump to `/search?view=map` with active category preserved.

## 6. User Interactions

- Clicking any category chip updates URL (`/explore?category=heritage-havelis`) and fetches matching stays without full page reload.
- Clicking `Show Map` transitions to `/search` with map view enabled and current category/city filters carried over.
- Swiping or clicking arrows on a card's photo carousel previews up to 5 property images inline without opening the detail page.
- Clicking heart toggles saved state immediately (optimistic update; prompts lightweight OTP sign-in banner if guest wants cross-device sync).
- Clicking `Filters` opens the shared Filter Modal (Desktop/Tablet) or Bottom Sheet (Mobile).

## 7. Navigation Behaviour

- Clicking a stay card opens `/stays/[slug]`.
- Clicking a collection card opens `/destinations/[slug]` or `/search?collection=...`.
- Clicking a local hub card navigates to `/destinations/[citySlug]#local-rentals` or `/search?type=rentals&city=...`.

## 8. Data Required

- Category taxonomy (`categoryId`, `slug`, `label`, `iconKey`).
- Curated editorial collections (`collectionId`, `title`, `subtitle`, `slug`, `coverImage`, `stayCount`, `minRatePaise`).
- Paginated approved stays (`propertyId`, `slug`, `title`, `city`, `state`, `nightlyRatePaise`, `ratingAvg`, `reviewCount`, `images[]`, `badges[]`, `wishlisted`).
- Sample illustrative stay cards *(Illustrative)*:
  - *Baga Palms Homestay, North Goa* — `₹2,950 / night` · `★ 4.82 (37)`
  - *Aagman Heritage Haveli, Jaipur* — `₹5,400 / night` · `★ 4.90 (51)`
  - *Lakeview Terrace Villa, Udaipur* — `₹7,200 / night` · `★ 4.94 (29)`
  - *Deodar Ridge Cottage, Manali* — `₹3,100 / night` · `★ 4.76 (24)`
  - *Malwa Courtyard Boutique Stay, Indore* — `₹2,250 / night` · `★ 4.81 (19)`

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/explore?category={slug}&page={n}&size=20` — returns categories, collections, and paginated verified stays.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/properties/search` — when filter drawer criteria are applied.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/wishlist/items` — persist wishlist toggle for authenticated users.

## 10. Loading State

- Category rail renders `8` pill skeletons (`#E5E9E8`).
- Stay grid renders `8` (`desktop`) / `4` (`tablet`) / `2` (`mobile`) card skeletons with `4:3` image block and 3 text lines.
- Switching category keeps category rail interactive and dims/replaces only the stay grid with skeletons.

## 11. Empty State

- When a category + filter combination returns zero stays:
  - Clean illustration + heading: `"No verified stays match these filters right now."`
  - Subtext: `"Try clearing one or more filters or explore all stays across Goa, Jaipur, Udaipur, Manali, and Indore."`
  - Primary CTA (`#F36B45`): `Reset all filters` + Secondary CTA: `Ask Me for suggestions` (`/askme`).

## 12. Error State

- Inline alert banner (`#FFFFFF` card with `#F36B45` left accent): `"Couldn't refresh Explore listings. Please check your connection and try again."` + `Retry` button.
- Previously loaded cards remain visible if pagination fails on page 2+.

## 13. Success State

- Active category pill visually highlighted (`#172B3A` text + `#F36B45` bottom bar).
- Applied filter count badge displayed on `Filters` button (e.g., `Filters (3)`).

## 14. Validation Rules

- Query parameters (`category`, `page`, `minPrice`, `maxPrice`) sanitized client-side and validated server-side; unknown `category` falls back gracefully to `all` with a mild notice.
- Prices strictly rendered in integer `₹` formatted via `en-IN`.

## 15. Accessibility

- Category rail implemented as `role="tablist"` or `<nav>` with arrow-key horizontal navigation and visible scroll controls for pointer/keyboard users.
- Card action links do not nest interactive `<button>` inside `<a>` (heart button positioned as sibling overlay with `aria-label="Save Baga Palms Homestay to wishlist"` and `aria-pressed="true|false"`).
- `Show more stays` announces new item count via `aria-live="polite"`.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 4-column stay grid (`gap-6`), 3-column editorial collection row, floating `Show Map` pill centered near bottom.
- **Tablet (`768px–1279px`):** 2-column or 3-column stay grid (`gap-5`), horizontal snap collections, sticky condensed search header.
- **Mobile Web (`<768px`):** 1-column full-width cards (`16px` horizontal padding), compact top search pill + filter icon, `Show Map` pill docked just above the 5-tab Bottom Navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).

## 17. Acceptance Criteria

- [ ] Selecting any category updates URL state and refreshes stay results without full reload.
- [ ] Card image carousels support touch swipe on mobile and button navigation on desktop.
- [ ] Wishlist heart updates optimistically and rolls back with error toast if API fails.
- [ ] Floating `Show Map` pill carries active category/filters directly to `/search?view=map`.
- [ ] Local rental hubs clearly distinguish local vendor services from accommodation stays.
