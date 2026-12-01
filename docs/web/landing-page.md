# Screen Specification: Landing Page (`/`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Explore Page](./explore-page.md) · [Search Results](./search-results.md) · [Ask Me](./ask-me.md)

---

## 1. Screen Purpose

Serve as Indian Travelgo's high-trust public front door (`/`) that introduces the platform value proposition (*"Stay. Explore. Ride. Discover. All in One Place."*), immediately allows travellers to search Indian destinations and dates, showcases curated verified stays and destinations, previews the grounded **Ask Me** planner, and provides distinct entry points for Accommodation Partners and Local Service Vendors.

## 2. Target User

- First-time Indian and inbound leisure travellers comparing stays across Goa, Rajasthan, Himachal Pradesh, and Madhya Pradesh.
- Returning guests jumping directly into search or saved trips.
- Prospective Accommodation Partners (homestays, villas, boutique hotels) and Local Service Vendors (scooter/bike/car operators) evaluating TravelGo.

## 3. Entry Points

- Direct visit to `https://travellgo.com/` or brand logo click.
- Organic search / marketing campaign / referral links.
- Switching from Partner/Vendor portal back to public storefront.

## 4. Layout & Visual Hierarchy

Warm editorial flow alternating **Warm Cream (`#F7F4EF`)** and **White (`#FFFFFF`)** bands with **Deep Navy (`#172B3A`)** typography and **Primary Orange (`#F36B45`)** focal CTAs:

1. **Sticky Header:** Brand wordmark, compact navigation links, `Partner with Us` dropdown, Sign in / Profile pill.
2. **Hero Band (`#F7F4EF` canvas):**
   - Left/Top editorial headline: *"Curated stays and local journeys across India."* + concise subtitle.
   - Centre/Prominent **Airbnb-style 3-Segment Search Pill** (`Where` · `Check-in / Check-out` · `Guests` + `#F36B45` Search CTA).
   - Quick-pick Indian destination chips below pill: `Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore`.
   - Right/Background curated Indian hospitality photography card stack (`24px` radius).
3. **Trust & Value Strip (`#FFFFFF`):** 3 concise pillars — *Verified Indian Stays*, *Instant INR (`₹`) Pricing Transparency*, *No Mandatory KYC to Browse or Register*.
4. **Featured Destinations Grid:** 5-card editorial mosaic (`Goa`, `Udaipur`, `Manali`, `Jaipur`, `Indore`) showing curated stay counts and starting `₹` rates *(Illustrative)*.
5. **Handpicked Verified Stays Row:** 4-column desktop (`1`–`2` mobile/tablet) horizontal/grid showcase of real-record stays with `4:3` image carousel, heart wishlist toggle, rating, and nightly `₹` tariff.
6. **Grounded "Ask Me" Showcase (`#172B3A` Deep Navy Scapia-inspired band):** Interactive prompt preview (`"Plan a 4-day Goa stay near Baga under ₹5,000/night"`), showing how Ask Me combines verified TravelGo stays with curated itineraries, plus `Try Ask Me` CTA (`#F36B45`).
7. **Local Rentals & Discovery Teaser:** Explains how travellers can discover nearby verified local scooter, bike, and car vendors alongside their stay.
8. **Dual Supply Callout (`#F7F4EF`):** Two side-by-side cards strictly separating:
   - **Accommodation Partners:** *"Host homestays, villas & boutique hotels"* → `/partner/onboarding` (notes commission structure is transparent and finalizing).
   - **Local Rental Vendors:** *"List scooters, bikes, cars & local transport — Free onboarding & 0% initial commission"* → `/vendor/onboarding`.
9. **Footer:** Deep Navy (`#172B3A`) 4-column footer.

## 5. Components

- `HeroSearchPill`: Interactive destination autocomplete (internal DB only), date-range calendar popover, guest counter stepper, `#F36B45` Submit button.
- `DestinationTileCard`: `16px` rounded photo tile, gradient overlay `#172B3A`, destination name, state, starting price badge (e.g., `From ₹2,400/night (Illustrative)`).
- `StayListingCard`: `4:3` image with dots, top-right `WishlistHeartButton`, trust badge (`Verified Stay`, `Couples Welcome`), property title, city/locality, star rating + review count, `₹X,XXX / night` (`tabular-nums`).
- `AskMeTeaserWidget`: Pre-populated clickable prompt chips launching `/askme?q=...`.
- `SupplySplitCards`: Distinct Accommodation Partner vs Local Service Vendor onboarding cards.

## 6. User Interactions

- Typing into `Where` triggers debounced (`250ms`) internal destination autocomplete (`Goa`, `Anjuna, Goa`, `Udaipur, Rajasthan`, etc.) — **zero Google Places API calls**.
- Selecting dates opens two-month calendar popover (Desktop) or full-height date sheet (Mobile); disables past dates.
- Clicking `Search` validates destination/filters and routes to `/search?location=...&checkIn=...&checkOut=...&guests=...`.
- Clicking a quick destination chip (`Goa`, `Jaipur`, etc.) navigates to `/destinations/[slug]` or pre-fills search.
- Clicking heart icon saves to local wishlist (guest) or synced wishlist (authenticated) with optimistic feedback and undo toast.
- Clicking an Ask Me sample prompt routes directly to `/askme?prompt=...`.

## 7. Navigation Behaviour

- Clicking `Explore All Stays` routes to `/explore`.
- Clicking any destination card routes to `/destinations/[slug]`.
- Clicking any stay card opens `/stays/[slug]` (new tab option on desktop via `Cmd/Ctrl+Click`, same tab on mobile).
- Clicking `List Your Property` routes to `/partner/onboarding`; `List Local Rentals (Free)` routes to `/vendor/onboarding`.

## 8. Data Required

- Curated featured destinations list (`destinationId`, `slug`, `name`, `state`, `heroImageUrl`, `startingNightlyRatePaise`, `activeStayCount`) — e.g., *(Illustrative)*:
  - Goa (`From ₹2,400/night`, `148 stays`)
  - Jaipur (`From ₹2,100/night`, `94 stays`)
  - Udaipur (`From ₹2,800/night`, `76 stays`)
  - Manali (`From ₹1,950/night`, `112 stays`)
  - Indore (`From ₹1,650/night`, `42 stays`)
- Featured approved stays (`propertyId`, `slug`, `title`, `locality`, `city`, `baseNightlyRatePaise`, `ratingAvg`, `reviewCount`, `thumbnailUrls`, `badges`) — e.g., *(Illustrative)*:
  - *Casa Sol Boutique Villa, Anjuna, Goa* — `₹6,400/night`, `4.86 (42)`
  - *Surya Garh Heritage Haveli, Udaipur* — `₹4,950/night`, `4.91 (68)`
  - *Pinecrest Cedar Cabin, Old Manali* — `₹3,400/night`, `4.79 (31)`
  - *Banjara Courtyard Homestay, Jaipur* — `₹2,650/night`, `4.83 (54)`
- Curated Ask Me sample prompts (static/editorial config).

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/public/home` — returns featured destinations, featured approved stays, and editorial highlights in a single SSR-friendly payload.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/locations/autocomplete?q={query}&limit=8` — PostGIS/`pg_trgm` internal location search only.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/wishlist/items` / `DELETE /api/v1/wishlist/items/{id}` — authenticated wishlist sync.
- **Scaffolded Auth Dependency (if user signs in from header):** `POST /api/v1/auth/otp/request`, `POST /api/v1/auth/otp/verify`.

## 10. Loading State

- SSR / Streaming skeleton placeholders in Soft Grey (`#E5E9E8`) with subtle pulse for Destination mosaic and Featured Stay cards (`4` cards on desktop, `2` on mobile).
- Search pill remains immediately interactive even while below-the-fold sections stream in.

## 11. Empty State

- If featured stays return `0` items for an unseeded environment: render curated destination overview + *"Stay listings are being onboarded for this region. Ask Me can help plan your trip or explore Goa & Rajasthan."* with CTA to `/explore` and `/partner/onboarding`.
- Autocomplete empty state: *"No matching Indian destination found in our curated catalog yet. Try Goa, Jaipur, Udaipur, Manali, or Indore."*

## 12. Error State

- Non-blocking section error banner if featured stays fail to load: `"Unable to load featured stays right now."` + `Retry` button (`#F36B45` outline) while keeping hero search and navigation functional.
- Autocomplete error falls back gracefully to static top-5 curated Indian cities without blocking search submission.

## 13. Success State

- Search submission transitions cleanly to `/search` with valid query params.
- Wishlist toggle fills heart in `#F36B45` and displays non-intrusive toast (`"Saved to Wishlist"`).

## 14. Validation Rules

- `Where` field: trimmed string, min `2` chars for autocomplete query; submitting empty `Where` highlights field in `#F36B45` with helper text `"Select an Indian city or destination"` or offers `"Explore all India"`.
- `Check-out` must be strictly after `Check-in`; minimum `1` night, maximum `30` nights per MVP search.
- `Guests`: integer `1`–`16` adults/children; infants do not exceed `5`.

## 15. Accessibility

- Single `<h1>` in hero section; sequential `<h2>`/`<h3>` hierarchy.
- All listing card images include descriptive `alt` text (`"Casa Sol Boutique Villa exterior pool in Anjuna, Goa"`).
- Search pill segments use `aria-label`, keyboard arrow navigation inside autocomplete dropdown (`role="listbox"`), and accessible date-picker grid announcements.
- Colour contrast >= `4.5:1` for `#172B3A` on `#F7F4EF` / `#FFFFFF`, and white text on `#172B3A` / `#F36B45` CTAs verified at bold/large sizes (use dark `#172B3A` text or darkened hover `#D95532` where small text sits on orange).

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** Two-column hero (copy + search pill overlapping visual card), 4-column stay grid, 5-card destination mosaic, side-by-side Partner/Vendor cards.
- **Tablet (`768px–1279px`):** Stacked hero with full-width search pill, 2–3 column destination & stay grids, stacked or 2-column Partner/Vendor cards.
- **Mobile Web (`<768px`):** Compact top search trigger (`Where in India?`), horizontal snap-scroll destination and stay carousels (`82vw` card peek), single-column Partner/Vendor cards, fixed 5-tab bottom navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).

## 17. Acceptance Criteria

- [ ] Hero search pill submits valid destination, dates, and guest count to `/search` without calling any external Google Places API.
- [ ] All 5 approved TravelGo colours (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) are applied consistently with zero Scapia financial product references.
- [ ] Partner card and Local Vendor card are visually and textually distinct, with Local Vendor explicitly noting free initial onboarding and `0%` initial commission.
- [ ] No mandatory Aadhaar/PAN/selfie prompt appears anywhere during public browsing or traveller sign-up.
- [ ] Mobile viewport (`<768px`) displays the 5 bottom tabs in exact order: `Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`.
