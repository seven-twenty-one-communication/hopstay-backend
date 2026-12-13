# Wishlist Screen Specification (Tab 3)

> **Current React Native build behavior:** The mobile wishlist requires sign-in, loads saved stay IDs from HopStay and resolves them against current stay inventory. It supports opening a saved stay and removing it through the backend. Guest wishlist drafts and saved local rental listings are not currently implemented.

> **Document Scope:** Root screen of Bottom Navigation Tab 3 (`Wishlist`), allowing travellers to save, organize, compare, and revisit Indian stays and local service vendors.  
> **Related Docs:** [Navigation](./navigation.md) · [Explore](./explore-screen.md) · [Property Details](./property-details.md) · [Local Services](./local-services.md)

---

## 1. Screen Purpose
Give travellers a focused personal shortlist of favourite stays and local rental/transport services across India so they can plan trips with friends/family, track availability, and convert saved ideas into bookings later.

## 2. Target User
- Travellers researching destinations over multiple days (e.g., comparing 4 villas in Goa or 3 havelis in Jaipur).
- Returning users checking if a saved stay is available for upcoming long weekends.

## 3. Entry Points
- Tapping **Tab 3 (`Wishlist`)** in the 5-tab bottom bar.
- Tapping `"View Wishlist"` in the snackbar after tapping a Heart icon on Explore / Search Results.
- Deep link `hopstay://wishlist`.

## 4. Layout & Visual Hierarchy
1. **Top Header (`#F7F4EF` canvas -> `#FFFFFF` scroll header):**
   - Title: *"Wishlist"* (`24sp` Bold `#172B3A`).
   - Top-right quick filter toggle (`All` | `Stays` | `Local Rides`) or `+ New Trip List` icon button.
2. **Segment / Filter Strip (when user has both stays and local services saved):**
   - Pills: `All (7)`, `Stays (5)`, `Local Services (2)` — active pill `#172B3A` fill with `#FFFFFF` text.
3. **Optional Trip Collections View ("Goa Dec Plan", "Jaipur Weekend"):**
   - Clean 2-column grid of collection folders (thumbnail collage + folder name + item count) OR flat vertical list toggle for single-tap access when user hasn't created custom folders yet (default: `"Saved Items"` unified list + optional `"Organize into trip lists"`).
4. **Saved Stay Cards (`#FFFFFF`, `16px` radius, `1px` `#E5E9E8`):**
   - Left/Top landscape thumbnail (`16:10`), filled `#F36B45` Heart icon at top-right (tap to remove with Undo toast).
   - Stay Title (*"Casa Vagator Pool Villa"*), Locality (*"Vagator, North Goa"*), Rating (`★ 4.91 (48)`), Indicative Price (`₹6,500 / night` excl. GST — Illustrative), and subtle availability pill if dates are set (*"Available 18–21 Dec"* in `#1E7E4E` or *"Sold out for selected dates"* in `#C93B3B`).
5. **Saved Local Service Cards:**
   - Vendor / Vehicle title (*"Coastal Scooters — Honda Activa 6G"*), City (*"Calangute, Goa"*), Indicative daily rate (`₹450 / day` Illustrative), `0% HopStay fee` / `Enquire` action.
6. **Guest Sign-In Sync Banner (when browsing logged out with local draft saves):**
   - Warm Cream (`#F7F4EF`) banner: *"Sign in with OTP to keep your wishlist synced across devices."* + `Sign In` button (`#F36B45`).
7. **Bottom Tab Bar:** Visible with **Wishlist** active in `#F36B45`.

## 5. Components
- `WishlistHeader`
- `WishlistTypeFilterPills` (`All`, `Stays`, `Local Services`)
- `WishlistStayCard` (with quick `Check Dates` CTA & Heart remove toggle)
- `WishlistLocalServiceCard`
- `GuestSyncPromptBanner`
- `UndoToastBar` (`"Removed from Wishlist · Undo"`)

## 6. User Interactions
- **Tap Saved Stay Card:** Opens **Property Details** (pre-filling active search dates if any).
- **Tap Saved Local Service Card:** Opens **Local Service Vendor Detail**.
- **Tap Filled Heart:** Removes item immediately from list with `4s` `"Removed · Undo"` snackbar at bottom above tab bar; Undo restores item without data loss.
- **Pull-to-Refresh:** Syncs latest nightly rates and availability status.
- **Tap `Create Collection` / `Move to list` (optional menu `...`):** Allows grouping stays by trip (e.g., *"Udaipur Anniversary"*).

## 7. Navigation Behaviour
- Tab 3 root keeps 5-tab bar visible.
- Opening any saved item pushes `PropertyDetails` or `LocalServiceDetail` (hiding tab bar).
- Empty-state CTA `Explore Stays` switches to **Tab 1 (`ExploreTab`)**.

## 8. Data Required
- Authenticated user wishlist items (`wishlistItemId`, `itemType: "STAY" | "LOCAL_SERVICE"`, `entityId`, `title`, `locality`, `city`, `coverImageUrl`, `rating`, `reviewCount`, `indicativePricePaise`, `priceUnit: "NIGHT" | "DAY"`, `collectionName`, `savedAt`, `isCurrentlyActive`).
- Local guest draft wishlist IDs (AsyncStorage/MMKV) merged on login.

## 9. Proposed API Dependencies
All Wishlist endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/wishlist?type={ALL|STAY|LOCAL_SERVICE}&cursor={token}` *(Proposed API Contract — Not Yet Implemented)*
2. `POST /api/v1/wishlist/items` *(Proposed API Contract — Not Yet Implemented)* — Add stay or local service (supports batch sync on login).
3. `DELETE /api/v1/wishlist/items/{entityId}` *(Proposed API Contract — Not Yet Implemented)*

## 10. Loading State
- 3 `WishlistStayCard` skeleton cards (`#E5E9E8` shimmer) on `#F7F4EF` canvas.

## 11. Empty State
- **Zero Saved Items (Logged-In or Guest):**
  - Warm editorial illustration (heart + Indian arch motif in `#F36B45` / `#172B3A`).
  - Headline: *"Save stays & rides you love"*
  - Subtext: *"Tap the heart icon on any stay or local rental to shortlist ideas for your next trip."*
  - Primary CTA (`#F36B45`): `Start Exploring` (switches to Tab 1 `Explore`).
- **Empty Filtered Tab (e.g., `Local Services` = 0 while `Stays` = 5):**
  - *"No saved local services yet"* + `Browse Local Rentals` button.

## 12. Error State
- **Sync / Fetch Error:** Show cached local wishlist items with banner *"Couldn't refresh latest prices. Pull down to retry."*
- **Remove Item Failure:** Restore item smoothly and show `"Couldn't remove item. Please check your connection."`

## 13. Success State
- Crisp list of saved stays & local services with current INR prices, one-tap removal + undo, and seamless entry into property/service detail pages.

## 14. Validation Rules
- Deduplicate items by `(itemType, entityId)` when merging guest draft wishlist into authenticated account upon OTP login.
- If a saved property has been deactivated/delisted by host, retain card greyed out with `"No longer listed"` badge and easy `Remove` button so user isn't confused by silent disappearance.

## 15. Accessibility
- Heart button explicitly labelled `"Remove Casa Vagator Pool Villa from Wishlist"`.
- Undo snackbar announced immediately via live region and stays active long enough (`5s`) for assistive users.

## 16. Responsive Behaviour
- **Phones (`< 600px`):** Single-column full-width cards.
- **Tablets (`>= 600px`):** 2-column grid of saved cards (`16px` gutter).

## 17. Acceptance Criteria
- [ ] Wishlist is accessible as Tab 3 in the 5-tab bottom bar.
- [ ] Displays saved stays and saved local services with clear INR rates and filter pills.
- [ ] Removing an item supports immediate 4–5 second `Undo` recovery.
- [ ] Guest users who save items locally see a non-intrusive OTP Sign-In banner to sync across devices; signing in merges local items cleanly.
- [ ] Empty state guides users back to Explore or Local Services cleanly.
