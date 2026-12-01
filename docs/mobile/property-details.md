# Property Details Screen Specification

> **Document Scope:** Complete accommodation detail screen including photo gallery, host profile, room/unit selection, amenities, house rules, cancellation policy, verified guest reviews, and sticky INR booking footer.  
> **Related Docs:** [Search Results](./search-results.md) · [Booking Flow](./booking-flow.md) · [Wishlist](./wishlist.md) · [Local Services](./local-services.md)

---

## 1. Screen Purpose
Give travellers complete visual, factual, and pricing confidence about a verified Indian stay — showcasing real photos, room options, exact INR nightly rates, GST applicability note, host details, house rules, and cancellation terms — so they can tap `Reserve` with zero surprises.

## 2. Target User
- Travellers evaluating a shortlisted property before initiating booking.
- Travellers checking room configurations, check-in timings, or cancellation rules.

## 3. Entry Points
- Tapping a stay card in **Explore**, **Search Results** (List or Map), **Wishlist**, or **Ask Me** verified inventory cards.
- Deep link `travellgo://stays/{propertySlugOrId}`.

## 4. Layout & Visual Hierarchy
1. **Top Hero Photo Carousel (`320px` height):**
   - Full-bleed swipeable gallery with transparent overlay top controls: Back circular button (`#FFFFFF` circle, `#172B3A` icon), Share button, Wishlist Heart button.
   - Bottom-right pill counter: `1 / 14` (`#172B3A` at `75%` opacity, `#FFFFFF` text).
   - Tapping any photo opens **Full-Screen Lightbox Gallery** with photo captions (`"Courtyard Pool"`, `"Deluxe Heritage Room"`).
2. **Primary Identity Block (`#FFFFFF` surface, `20px` padding):**
   - Badges row: `TravelGo Verified` (`#172B3A` pill) + Property Type (`"Heritage Haveli"` in `#F7F4EF`).
   - Property Title (`22sp` Bold `#172B3A`): e.g., *"Mewar Courtyard Haveli — Lake Pichola View"* (Illustrative).
   - Location & Capacity line: *"Old City, Udaipur · Up to 4 guests · 2 bedrooms · 2 baths"*.
   - Rating Bar: `★ 4.86 · 94 verified reviews` (tappable anchor jumping to Reviews section) + `"Superhost / Top-Rated Host"` pill if applicable.
3. **Dates & Room Selection Strip (`#F7F4EF` Warm Cream card, `16px` radius):**
   - Interactive summary: `Check-in: 18 Dec` | `Check-out: 21 Dec` | `2 Guests` with `Edit` action.
   - **Room / Unit Selector** (for multi-unit properties like boutique hotels/havelis; hidden for single whole-villa listings):
     - Selectable room cards showing room name (*"Jharokha Deluxe Room"*, *"Royal Suite"*), bed type, max occupancy, meal plan (*"Breakfast Included"*), availability badge (*"Only 2 rooms left"* in `#C87A19`), and nightly INR rate (`₹4,800 / night` vs `₹6,900 / night` Illustrative).
4. **About This Stay & Highlights:**
   - 3 concise icon highlight rows (`Self check-in / 24h front desk`, `High-speed Wi-Fi (50+ Mbps)`, `Free cancellation before 15 Dec`).
   - Expandable description (`4` lines initially + `Read more` sheet).
5. **Amenities Grid:**
   - Top 6–8 key amenities with clean icons (`Wi-Fi`, `AC`, `Geyser / Hot Water`, `Power Backup`, `Free Parking`, `Home-cooked Breakfast`), plus `Show all 22 amenities` button opening a categorized modal sheet.
6. **Location & Neighbourhood Card:**
   - Static/interactive TravelGo map preview centered on approximate pin (exact street address shared post-booking for private homestays; property pin for commercial hotels/resorts).
   - Curated TravelGo DB nearby highlights (zero Google Places API): e.g., *"City Palace — 650 m"*, *"Bagore Ki Haveli — 400 m"*.
   - Contextual Cross-Sell Strip: *"Need a scooter or car in Udaipur?"* -> links to [`local-services.md`](./local-services.md) filtered by property city/coordinates.
7. **House Rules, Safety & Cancellation Policy:**
   - Check-in (`2:00 PM`) / Check-out (`11:00 AM`), couple-friendly / local ID note if host-specified, quiet hours, smoking/pet policy.
   - Clear **Cancellation Policy** summary (`Moderate: Full refund up to 5 days before check-in`) with `View full policy` sheet.
8. **Host Profile Card:**
   - Host photo/avatar, name (*"Hosted by Suryaveer Singh"* Illustrative), hosting since year, response rate (`"Responds within 1 hour"`), verified badge.
9. **Verified Guest Reviews Section:**
   - Overall score + 4 sub-ratings (`Cleanliness`, `Accuracy`, `Location`, `Value`).
   - Horizontal scroll of 3–4 recent verified guest review cards + `Show all 94 reviews` button.
10. **Sticky Bottom Booking Footer (`#FFFFFF`, `1px` top border `#E5E9E8`):**
    - Left: `₹4,800` Bold (`18sp` `#172B3A`) `/ night` + `"₹14,400 total (excl. GST) · 18–21 Dec"` underlined link opening quick price breakdown preview.
    - Right: Primary Orange (`#F36B45`) `Reserve` button (`48px` height, `12px` radius).

## 5. Components
- `HeroGalleryCarousel` + `FullScreenLightbox`
- `PropertyHeaderSummary`
- `RoomTierSelectorCard` (radio-selectable room/meal plan cards)
- `AmenityPreviewGrid` + `AllAmenitiesSheet`
- `TravelGoLocationCard` (PostGIS curated nearby landmarks + map display)
- `PolicyAndRulesAccordion`
- `HostTrustCard`
- `VerifiedReviewsSummary` + `AllReviewsSheet`
- `StickyReserveFooter`

## 6. User Interactions
- **Swipe / Tap Gallery:** Browse photos inline or open full-screen zoomable gallery.
- **Tap Wishlist Heart:** Saves/unsaves property immediately.
- **Tap Share:** Invokes native OS Share Sheet with `https://travellgo.com/stays/{slug}` and property title.
- **Tap `Edit` on Dates/Guests:** Opens inline compact Date & Guest picker sheet without leaving Property Details; recalculates room availability and INR total live.
- **Select Room Card:** Updates sticky footer nightly rate and total live.
- **Tap `Reserve`:**
  - If dates/guests not yet chosen -> opens Date & Guest picker first.
  - If unauthenticated -> triggers Auth Modal preserving selected `{ propertyId, roomId, checkIn, checkOut, guests }`.
  - If authenticated -> navigates to [`booking-flow.md`](./booking-flow.md).

## 7. Navigation Behaviour
- Tab bar is **hidden** to maximize photo and Sticky Reserve Footer space.
- Back button pops back to Search Results / Explore / Wishlist / Ask Me.
- `Reserve` pushes `BookingFlow` stack.
- `Explore Local Rentals nearby` pushes `LocalServices` pre-filtered to property's city & lat/lng.

## 8. Data Required
- Full property payload: `propertyId`, `title`, `description`, `propertyType`, `locality`, `city`, `state`, `lat`, `lng`, `maxGuests`, `bedrooms`, `beds`, `bathrooms`, `photos[]`, `amenities[]`, `houseRules`, `cancellationPolicy`, `hostSummary`, `ratingSummary`, `nearbyHighlights[]`.
- Live availability & room options for `(checkIn, checkOut, guests)`: `rooms[]` with `roomId`, `name`, `availableUnits`, `nightlyRatePaise`, `mealPlan`, `totalBasePaise`, `estimatedGstPaise`.
- Reviews preview (`reviews[]`).

## 9. Proposed API Dependencies
All Property Details endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/properties/{propertyId}?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0` *(Proposed API Contract — Not Yet Implemented)*
2. `GET /api/v1/properties/{propertyId}/availability?checkIn=...&checkOut=...&guests=...` *(Proposed API Contract — Not Yet Implemented)*
3. `GET /api/v1/properties/{propertyId}/reviews?cursor=...&limit=10` *(Proposed API Contract — Not Yet Implemented)*

## 10. Loading State
- Hero image placeholder block (`#E5E9E8`) + title/price/room skeletons immediately on navigation; sticky footer shows `"Checking availability..."` with disabled `Reserve` button until rates resolve.

## 11. Empty State
- **Dates Not Selected Yet:** Room/dates strip shows `"Select dates for exact availability & INR total"`; footer CTA reads `Check Availability` instead of `Reserve`.
- **No Reviews Yet:** Reviews section displays `"New on TravelGo — Be the first verified guest to review this stay."`

## 12. Error State
- **Sold Out for Chosen Dates:** Inline Warning Amber (`#C87A19`) banner above Room Selector: *"Not available for 18–21 Dec. Try nearby dates or view similar stays in Udaipur."* + `Change Dates` button.
- **Property Unavailable / Archived (`404` / `410`):** Full-screen friendly fallback with `Explore Similar Stays in {City}` CTA.
- **Network Error Loading Details:** Retry screen with back navigation preserved.

## 13. Success State
- Full media, verified host & rules, live room availability, accurate INR total (`₹4,800/night`, `₹14,400 + GST` Illustrative), and active `Reserve` CTA.

## 14. Validation Rules
- Selected `adults + children` cannot exceed chosen room's `maxGuests` (or whole-property `maxGuests`); if exceeded, disable that room card with label `"Max 2 guests — choose Royal Suite or adjust guests"`.
- `Reserve` button stays disabled while availability re-fetches after a date edit.
- Price values computed exclusively in integer paise from server response; client never invents GST percentages independently without server breakdown.

## 15. Accessibility
- Gallery announces `"Photo 1 of 14, Courtyard Pool, double-tap to open full gallery"`.
- Sticky footer groups price & `Reserve` CTA cleanly for screen readers.
- All amenity icons include text labels (never icon-only).

## 16. Responsive Behaviour
- **Small Phones (`320–360px`):** Action icons in hero overlay maintain `44×44pt` spacing; room cards stack vertically.
- **Tablets / Foldables (`>= 768px`):** Photo mosaic grid (`1 large + 4 side tiles`) at top, 2-column detail layout (info on left `60%`, sticky booking summary card on right `40%`).

## 17. Acceptance Criteria
- [ ] Gallery supports horizontal swipe and full-screen zoomable lightbox with photo count indicator.
- [ ] Editing dates or guest count recalculates room availability and nightly/total INR rates live.
- [ ] Nearby landmarks and local rental cross-links derive strictly from TravelGo DB (zero Google Places API).
- [ ] Cancellation policy, house rules, and GST note are clearly visible before tapping `Reserve`.
- [ ] Unauthenticated users tapping `Reserve` go through Phone/Email OTP Auth and return directly to `BookingFlow` with selected dates/room intact.
