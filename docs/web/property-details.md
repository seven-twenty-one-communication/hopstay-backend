# Screen Specification: Property Details (`/stays/[slug]`)

**Cross-References:** [Web Overview](./web-overview.md) · [Search Results](./search-results.md) · [Booking & Checkout](./booking-and-checkout.md) · [Wishlist](./wishlist.md)

---

## 1. Screen Purpose

Present complete, trustworthy, verified information for a single TravelGo accommodation listing (`/stays/[slug]`)—including high-resolution photo gallery, host profile, amenities, house rules, cancellation policy, approximate neighbourhood map, verified guest reviews, and a live server-quoted sticky booking rail—converting browsing travellers into checkout holds.

## 2. Target User

- High-intent travellers evaluating a specific stay before initiating a reservation hold.

## 3. Entry Points

- Clicking a stay card on `/`, `/explore`, `/destinations/[slug]`, `/search`, `/wishlist`, or `/askme`.
- Direct share link (`/stays/casa-sol-boutique-villa-anjuna`).

## 4. Layout & Visual Hierarchy

1. **Top Breadcrumb & Action Bar:**
   - Breadcrumb (`Home > Goa > Anjuna > Casa Sol Boutique Villa`).
   - Right actions: `Share` (copy link / native Web Share) and `Save` (`WishlistHeartButton`).
2. **Airbnb-Style 5-Photo Bento Gallery (`16px` outer radius):**
   - Desktop/Tablet: 1 large hero image (`50%` width) + 2×2 grid (`50%` width) with bottom-right `Show all 14 photos` button.
   - Mobile: Full-bleed `4:3` swipeable carousel with `1 / 14` counter pill.
3. **2-Column Main Content (`65%` Left Detail Column + `35%` Right Sticky Booking Rail on Desktop):**
   - **Left Column:**
     - **Title & Key Badges:** Property `H1`, locality/city, trust badges (`Verified Property`, `Couples Welcome`, `Instant Book`), capacity strip (`4 guests · 2 bedrooms · 2 beds · 2 baths`), rating pill (`★ 4.86 · 42 verified reviews`).
     - **Host Summary Card:** Host avatar, name (e.g., *Hosted by Rohan & Meera Nair*), `Hosting since 2024`, response badge, `Verified Partner` tag.
     - **Property Description & Highlights:** Clean readable narrative + `Read more` drawer/expansion.
     - **Room / Unit Selection (if multi-room property):** Selectable room types (`Garden Suite — ₹4,800/night`, `Poolside Deluxe — ₹6,400/night (Illustrative)`) with occupancy and inclusions.
     - **Amenities Grid:** Top 8 amenities visible (Wi-Fi, AC, Pool, Power Backup, Caretaker, Parking, Breakfast Available, Pure Veg Kitchen Option) + `Show all 22 amenities` modal.
     - **Availability Inline Calendar:** Synchronized with the right booking rail.
     - **House Rules & Safety:** Check-in `2:00 PM`, Check-out `11:00 AM`, Govt ID required at physical hotel/homestay check-in (standard hospitality check-in rule, *not* mandatory online KYC at registration), Quiet hours, Pet/Smoking rules.
     - **Cancellation Policy Summary:** Clear plain-language tiers (e.g., *Free cancellation up to 48 hours before check-in; 50% refund up to 24 hours*).
     - **Verified Guest Reviews:** Overall star rating, 6 sub-score bars (`Cleanliness`, `Accuracy`, `Check-in`, `Communication`, `Location`, `Value`), and paginated verified-stay review cards with host replies.
     - **Neighbourhood & Location Map:** Leaflet + OSM display-only map showing **approximate circle radius** (`500m` privacy radius before booking; exact pin unlocked in `/trips` after booking confirmation) + straight-line distances to curated TravelGo POIs (e.g., *Anjuna Beach — ~1.2 km*, *Nearest Local Scooter Hub — ~600 m*).
   - **Right Column (Desktop `>=1280px` Sticky Booking Rail, `#FFFFFF`, `16px` radius, `shadow-floating`):**
     - Price header: `₹6,400` `/ night` (`tabular-nums`) + rating summary.
     - Check-in / Check-out date selector + Guest stepper (`Adults`, `Children`, `Infants`).
     - **Server-Quoted Price Breakdown Preview:**
       - `₹6,400 × 3 nights` = `₹19,200`
       - `GST (12% — Section 9(5) slab ≤ ₹7,500/night)` = `₹2,304` *(Illustrative)*
       - `Platform Fee` = `TBD / Transparently itemized if applicable`
       - **Total (INR)** = **`₹21,504`**
     - Primary CTA (`#F36B45`, full-width pill/rounded): `Reserve` (or `Request to Book` if host approval required).
     - Reassurance microcopy: `"You won't be charged yet. Availability locked for 10 mins at next step."`

## 5. Components

- `BentoPhotoGallery` + `FullscreenLightboxModal` (keyboard `←`/`→`/`Esc`, zoom, photo captions).
- `StickyBookingRail` (Desktop) & `MobileStickyBookingBar` (`<768px` fixed bottom bar showing `₹6,400 / night · 18–21 Dec` + `Reserve` CTA `#F36B45`).
- `RoomSelectorCards` (for properties with multiple bookable room categories).
- `AmenitiesModal` (grouped by Essentials, Outdoors, Kitchen, Safety).
- `ReviewsSection` + `ReviewDetailModal`.
- `ApproximateLocationMap` (Leaflet circle marker + nearby curated TravelGo POIs).

## 6. User Interactions

- Changing Check-in, Check-out, Room Type, or Guest Count inside the Sticky Rail immediately calls the server quote endpoint to recompute exact tariff and applicable GST slab (e.g. `12%` if nightly tariff `<= ₹7,500`, `18%` if `> ₹7,500`).
- Clicking `Reserve` validates dates/guests, triggers an availability + Redlock hold request:
  - If unauthenticated: opens inline OTP Auth Modal (`POST /api/v1/auth/otp/request` -> `/verify`) without losing selected dates/room, then automatically proceeds to create hold and route to `/checkout/[holdId]`.
  - If authenticated: creates time-bounded hold and routes to `/checkout/[holdId]`.
- Clicking `Share` copies canonical URL and shows `"Link copied"` toast.

## 7. Navigation Behaviour

- Clicking `Reserve` transitions to `/checkout/[holdId]`.
- Clicking a nearby curated POI or destination breadcrumb routes to `/destinations/[slug]`.
- Mobile Back arrow returns cleanly to `/search` or `/explore` preserving scroll state.

## 8. Data Required

- Full property record (`propertyId`, `slug`, `title`, `description`, `propertyType`, `roomTypes[]`, `maxGuests`, `bedrooms`, `beds`, `baths`, `photos[]`, `amenities[]`, `houseRules`, `cancellationPolicy`, `hostSummary`, `approxLat`, `approxLng`, `nearbyCuratedPois[]`, `reviewsSummary`).
- Live quote response (`available`, `nightlyBreakdown[]`, `subtotalPaise`, `gstSlabPercent`, `gstPaise`, `totalPayablePaise`, `holdTtlSeconds`).

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/properties/{slug}` — public approved stay details.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/properties/{propertyId}/quote` — server-side availability & exact paise price/tax calculation for selected dates/room/guests.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/bookings/holds` — creates time-bounded checkout hold (`10-min` TTL) using database transaction + Redis contention lock.
- **Scaffolded Auth Dependency (if guest signs in at Reserve):** `POST /api/v1/auth/otp/request`, `POST /api/v1/auth/otp/verify`.

## 10. Loading State

- Initial page load shows Soft Grey (`#E5E9E8`) bento gallery skeleton, title lines, and sticky rail card skeleton.
- Changing dates inside Sticky Rail shows inline shimmer on price breakdown rows and disables `Reserve` with `"Checking availability..."` until server quote returns.

## 11. Empty State

- **0 Reviews yet:** Displays `"New on TravelGo — No verified guest reviews yet"` badge cleanly without hiding property details.
- **Selected dates unavailable:** Sticky Rail displays `#F36B45` notice `"Selected dates are unavailable. Try shifting dates or choosing another room type."` + quick button `Show next available dates`.

## 12. Error State

- **404 / Unapproved Property:** `"This stay is currently unavailable or unlisted."` + CTA `Explore similar stays in Goa` (`/search`).
- **Quote / Hold creation conflict (`409`):** `"Someone just reserved these dates. Please choose different dates or view similar stays."`

## 13. Success State

- Valid quote displays crisp itemized INR breakdown and active `#F36B45` `Reserve` button.
- Successful hold creation transitions smoothly to `/checkout/[holdId]`.

## 14. Validation Rules

- `guests <= property.maxGuests` (or selected room type `maxOccupancy`); stepper disables `+` at max with tooltip `"Maximum 4 guests allowed for this stay"`.
- Dates already booked or blocked by partner are visually struck-through and unselectable in the calendar.
- All price calculations MUST come from server quote response (never trusted from client JS arithmetic).

## 15. Accessibility

- Photo lightbox traps keyboard focus, announces `"Image 3 of 14"`, and supports `Escape` to close.
- Booking date picker uses full ARIA grid semantics.
- Sticky rail maintains `>= 4.5:1` contrast and clear focus rings on date inputs and guest steppers.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 5-photo bento grid, 65/35 two-column split with sticky right booking rail (`top: 96px`).
- **Tablet (`768px–1279px`):** 5-photo bento grid (shorter `340px` height), single-column details with prominent inline Booking Card above House Rules + sticky bottom bar when booking card scrolls out of view.
- **Mobile Web (`<768px`):** Full-bleed swipe gallery (`16:11` / `4:3`), stacked single-column content, 5-tab mobile bottom nav **hidden** and replaced by fixed `#FFFFFF` bottom Booking Bar (`₹6,400 / night` + `18–21 Dec` + `#F36B45` `Reserve` button). Tapping dates/Reserve opens a smooth Bottom Sheet selector before checkout.

## 17. Acceptance Criteria

- [ ] Price breakdown updates from server quote API whenever dates, room type, or guests change.
- [ ] Unauthenticated user clicking `Reserve` completes OTP login inline without losing selected stay/dates and advances to checkout hold.
- [ ] Pre-booking map shows approximate area only; exact address is withheld until confirmed booking.
- [ ] Mobile viewport hides the 5-tab bottom nav and displays the fixed bottom `Reserve` action bar.
- [ ] No Aadhaar/PAN/selfie KYC is requested at any step of viewing or reserving a stay.
