# Search & Discovery Modal Specification

> **Document Scope:** Multi-step interactive search sheet (Destination Autocomplete, Date Range Calendar, Guest & Room Count Selector) launched from Explore or Search Results.  
> **Zero-Cost Location Guardrail:** Destination autocomplete and nearby suggestions MUST use HopStay's internal PostgreSQL + `pg_trgm` / PostGIS location database — **zero Google Places Search API calls**.  
> **Related Docs:** [Explore](./explore-screen.md) · [Search Results](./search-results.md) · [Location Architecture](../01_architecture/LOCATION-AND-MAPS.md)

---

## 1. Screen Purpose
Allow travellers to quickly specify **Where** (Indian destination/locality), **When** (check-in / check-out dates or flexible weekend), and **Who** (adults, children, infants, and rooms) inside a calm, Airbnb-style accordion card flow before viewing matching stays.

### Current React Native build behavior
Explore opens a bottom sheet with internal destination autocomplete, a selectable calendar, and a guest stepper. Applying a destination filters the existing stays/rides listing queries; selected dates and guest count are carried through stay details into checkout. The current listing API does not provide date-availability filtering or a quote, so search does not claim that a listing is available for those dates; checkout validates the final stay dates and guest limit with the backend reservation request.

## 2. Target User
- Travellers with a target destination and travel window (e.g., *"Jaipur, 19–22 Dec, 2 Adults"*).
- Flexible weekend planners browsing *"Nearby"* or *"Popular hubs"* across India.

## 3. Entry Points
- Tapping the Sticky Search Pill on **Explore** (`ExploreTab`).
- Tapping the Top Summary Pill on **Search Results** to modify location, dates, or guests.
- Deep link or quick-search trigger from Ask Me (`"Edit search"`).

## 4. Layout & Visual Hierarchy
- **Background Canvas:** Warm Cream (`#F7F4EF`).
- **Top Bar:** Close `X` button (`44×44pt`) on left, mode switcher pill (`Stays` | `Local Rides` shortcut) in center, `Clear all` link on right.
- **Accordion Cards (`#FFFFFF`, `20px` radius, `1px` `#E5E9E8` border, soft elevation on active card):**
  1. **Card 1 — Where? (Expanded by default):**
     - Heading: *"Where in India?"* (`20sp` Bold `#172B3A`).
     - Search input (`48px` height, `#F7F4EF` fill, `#172B3A` text): `"Search city, beach, or hill town"`.
     - Below input while empty: **Recent Searches** chips (e.g., *"North Goa · 14–17 Dec"*) + **Popular Destinations** horizontal tiles (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore` — Illustrative).
     - While typing: Real-time HopStay internal DB autocomplete rows with type icon (`City`, `Locality`, `Region`, `Landmark`), e.g., `Candolim, North Goa` · `42 stays`.
  2. **Card 2 — When? (Collapsed summary pill `"Add dates"` until tapped or destination selected):**
     - Vertical scrollable month calendar (`December 2026`, `January 2027`, etc.) with Indian weekend & holiday hints.
     - Active check-in / check-out circles in `#F36B45` (White text), in-between range band in `#F36B45` at `12%` opacity.
     - Quick flexible chips below calendar: `Exact dates`, `± 1 day`, `± 3 days`, `This Weekend`.
  3. **Card 3 — Who? (Collapsed `"Add guests"` until tapped):**
     - Stepper rows separated by `#E5E9E8` hairlines:
       - **Adults** (`Ages 13+`): `-` `2` `+`
       - **Children** (`Ages 2–12`): `-` `0` `+`
       - **Infants** (`Under 2`): `-` `0` `+`
       - **Pets** (toggle or stepper, *"Filter pet-friendly stays"*).
- **Sticky Bottom Action Bar (`#FFFFFF`, `1px` top border `#E5E9E8`):**
  - Left: `Clear all` underlined text (`#172B3A`).
  - Right: Primary Orange (`#F36B45`) `Search` button with magnifying glass (`48px` height, `12px` radius).

## 5. Components
- `AccordionSearchCard` — Smooth layout-animated expandable/collapsible card.
- `InternalLocationAutocompleteInput` — Debounced (`250ms`) text input hitting HopStay PostGIS/`pg_trgm` endpoint.
- `SuggestionRow` — Pin icon (`#172B3A` on `#F7F4EF` tile), location title, state/region subtitle, active stay count.
- `IndianRangeCalendar` — Single/range date picker blocking past dates and marking Indian long weekends subtly.
- `GuestCounterStepper` — Circular `-` / `+` buttons (`36×36px` visual inside `48×48dp` hit target, disabled at min/max).
- `SearchActionFooter` — Sticky `Clear all` + `Search` CTA.

## 6. User Interactions
- **Typing >= 2 characters** in `Where?` fetches matching HopStay destinations/localities within `250ms` debounce.
- **Selecting a destination row** auto-collapses `Where?` to summary (`"Goa"`) and expands `When?`.
- **Selecting check-in and check-out dates** highlights range; tapping `Next` or `Who?` expands guest counters.
- **Tapping `Search`** closes modal and navigates to `SearchResults` with structured filter params.
- **Tapping `Local Rides` in top switcher** jumps cleanly to [`local-services.md`](./local-services.md) if user only wants a scooter/bike/car.

## 7. Navigation Behaviour
- Presented as a full-screen modal (`presentation: "fullScreenModal"` / fade-up transition).
- `X` or Android hardware back dismisses modal back to `Explore` (or `SearchResults`) without mutating previous active search unless `Search` is tapped.
- `Search` navigates to `SearchResults` with `{ locationId, locationName, checkIn, checkOut, adults, children, infants, flexDays }`.

## 8. Data Required
- `recentSearches[]` (stored locally in MMKV/AsyncStorage, max 5 items).
- `popularDestinations[]` (cached from HopStay Location DB).
- `autocompleteResults[]` (`locationId`, `displayName`, `parentRegion`, `locationType`, `latitude`, `longitude`, `stayCount`).
- `searchDraft`: `{ selectedLocation, checkInDate, checkOutDate, flexibility, guests: { adults, children, infants, pets } }`.

## 9. Proposed API Dependencies
1. `GET /api/v1/locations/autocomplete?q={query}&limit=8` *(Proposed API Contract — Not Yet Implemented; backed strictly by internal PostgreSQL `pg_trgm` + PostGIS DB — ZERO Google Places API)*
2. `GET /api/v1/locations/destinations/popular?limit=6` *(Proposed API Contract — Not Yet Implemented)*

## 10. Loading State
- **Autocomplete Typing:** Shows 3 slim inline shimmer rows (`48px` height, `#E5E9E8`) inside the `Where?` card while waiting for internal location API (`< 150ms` target).

## 11. Empty State
- **No Matching Location Query (e.g., typo `"Jiapurrr"`):**
  - Show `"No Indian destinations found for 'Jiapurrr'"` + suggestion `"Try searching Goa, Jaipur, Udaipur, Manali, or Indore"` + quick-tap chips.
- **No Recent Searches:** Section hidden cleanly; Popular Destinations move up.

## 12. Error State
- **Autocomplete Network Failure:** Fall back smoothly to local cached popular Indian cities (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore`, `Rishikesh`, `Coorg`, `Varkala`) and show subtle note *"Offline suggestions shown"*.

## 13. Success State
- Complete summary visible before tapping `Search`: e.g., `Jaipur` · `19–22 Dec (3 nights)` · `2 Adults` -> transitions seamlessly to populated `SearchResults`.

## 14. Validation Rules
- **Minimum Query Length:** Trigger autocomplete only when `query.trim().length >= 2`.
- **Date Rules:** `checkInDate >= today (IST)`, `checkOutDate > checkInDate`, max stay window `30 nights` for standard instant checkout (longer stays prompt inquiry or cap at 30 with clear helper text).
- **Guest Rules:** `adults >= 1` (minimum 1 adult required whenever guests are added; max `16` adults + children combined per standard stay search; `infants <= 5`).
- **Search Submission:** Destination may be `"Anywhere in India"` (open discovery) or a chosen `locationId`; if only `checkIn` is picked without `checkOut`, highlight `"Select a check-out date"` before submitting.

## 15. Accessibility
- Accordion headers announce expanded/collapsed state (`"Where in India, expanded"`, `"When, 19 December to 22 December, collapsed"`).
- Calendar dates announce full date, availability, and selection role (`"19 December 2026, Check-in date selected"`).
- Stepper buttons announce current count (`"Adults, 2, Decrease adults button"`, `"Increase adults button"`).

## 16. Responsive Behaviour
- **Small Phones (`320–360px`):** Calendar day cells scale fluidly (`width / 7`), guest labels wrap cleanly without truncating stepper controls.
- **Tablets (`>= 600px`):** Accordion stack centers inside `580px` modal container; calendar displays 2 months side-by-side in landscape.

## 17. Acceptance Criteria
- [ ] Autocomplete queries HopStay's internal location endpoint and never calls Google Places Search APIs.
- [ ] Recent searches persist locally and can be cleared or tapped in 1 click.
- [ ] Date range picker supports check-in/check-out selection, prevents past IST dates, and highlights range in `#F36B45`.
- [ ] Guest stepper enforces `adults >= 1` and disables `-` at lower bounds.
- [ ] `Clear all` resets location, dates, and guest counts back to defaults cleanly.
- [ ] Submitting `Search` passes exact parameters to `SearchResults`.
