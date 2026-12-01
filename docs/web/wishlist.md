# Screen Specification: Wishlist (`/wishlist` & `/wishlist/[boardId]`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Explore Page](./explore-page.md) · [Property Details](./property-details.md)

---

## 1. Screen Purpose

Allow travellers to organize, compare, date-check, and share their saved Indian stays, curated destinations, and local rental hubs (`/wishlist`) across named trip boards (e.g., *"Goa New Year"*, *"Rajasthan Heritage"*), bridging inspiration into active bookings.

## 2. Target User

- Travellers shortlisting multiple stays before deciding with family, friends, or partners.
- Unauthenticated browsers saving locally before syncing via lightweight OTP sign-in.

## 3. Entry Points

- Mobile Bottom Tab 3 (`Wishlist`).
- Desktop Header `Wishlist` heart icon / User Menu `Wishlist`.
- Toast action (`"View Wishlist"`) after tapping heart on any stay card.

## 4. Layout & Visual Hierarchy

1. **Page Header (`#FFFFFF` / `#F7F4EF`):**
   - Title: `Wishlist` (`H1`) + subtitle (`"Organize stays and destinations for upcoming trips"`).
   - Right CTA: `+ New Trip Board` (`#172B3A` outline pill) + Sync status badge (`Synced to your account` or `Saved on this device — Sign in to sync`).
2. **Board Overview Grid (`/wishlist`):**
   - 2×2 photo collage cards representing each custom board (e.g., *Goa December 2026 — 4 stays*, *Udaipur Weekend — 2 stays*, *Saved Destinations — 3 places*).
   - Default board `All Saved Stays` always accessible.
3. **Board Detail View (`/wishlist/[boardId]`):**
   - Top Bar: Back to Wishlist, Board Name (`Editable`), `Check Dates for All` inline date/guest bar (`18–21 Dec · 2 guests`), `Share Board` button (read-only public share link).
   - Saved Items Grid: Standard `StayListingCard` with quick `"Add trip note"` (e.g., *"Close to Anjuna, has pool"*), live price/availability badge once dates are entered, and one-tap heart removal.
   - Optional mini-map toggle on Desktop (`Show saved stays on map`) to compare locations visually.

## 5. Components

- `WishlistBoardCard`: 4-quadrant thumbnail preview (`16px` radius), board title, item count, last updated date, overflow menu (`Rename`, `Delete`).
- `CreateBoardModal`: Simple input (`Board Name`, max 50 chars) + `#F36B45` `Create` button.
- `BoardDateAvailabilityBar`: Lets user plug in Check-in / Check-out / Guests once to highlight which saved stays are available vs sold out for those dates.
- `SavedStayComparisonCard`: `4:3` image, stay name, locality, base/quoted `₹` price, optional personal note, `Remove` heart, and `Check & Book` CTA (`/stays/[slug]`).
- `ShareBoardModal`: Generates read-only shareable URL with `Copy Link` + WhatsApp share action.

## 6. User Interactions

- Clicking heart on a saved card removes it immediately with a 5-second `Undo` snackbar so accidental taps are painless.
- Entering dates in `BoardDateAvailabilityBar` refreshes availability tags across all saved properties in the board (`Available · ₹6,400/night` in `#172B3A` vs `Booked for selected dates` in muted `#E5E9E8`).
- Moving an item between boards via `"Move to board..."` menu.
- Guest user clicking `"Sign in to save across devices"` triggers OTP modal (`POST /api/v1/auth/otp/request`) and merges local `localStorage` wishlist items into their authenticated account upon verification.

## 7. Navigation Behaviour

- Clicking a board opens `/wishlist/[boardId]`.
- Clicking a saved stay card opens `/stays/[slug]` with board dates/guests pre-filled in URL params.
- Clicking a saved destination opens `/destinations/[slug]`.

## 8. Data Required

- Boards list (`boardId`, `name`, `itemCount`, `coverImages[4]`, `shareToken`, `updatedAt`).
- Board items (`itemId`, `entityType: "PROPERTY" | "DESTINATION" | "RENTAL_HUB"`, `entitySummary`, `personalNote`, `availabilityStatus`, `quotedNightlyPaise`).
- Illustrative board example *(Illustrative)*:
  - Board: **Goa Dec Trip**
    - *Casa Sol Boutique Villa, Anjuna* — `₹6,400/night` · Note: *"Great pool for 4 of us"*
    - *Saltwater Courtyard, Assagao* — `₹4,100/night`

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/wishlist/boards` — list user boards and saved counts.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/wishlist/boards`, `PATCH /api/v1/wishlist/boards/{id}`, `DELETE /api/v1/wishlist/boards/{id}`.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/wishlist/items/batch-availability` — checks date availability & rates across saved property IDs.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/wishlist/merge-local` — merges guest local saves post-OTP login.

## 10. Loading State

- Soft Grey (`#E5E9E8`) collage skeletons for boards and `4:3` card skeletons inside board detail.
- Date availability check shows subtle `"Checking availability..."` pill on each card without hiding card details.

## 11. Empty State

- **No saved items yet:** Warm Cream illustration + `"Your Wishlist is waiting for your next Indian getaway"` + Primary CTA (`#F36B45`): `Explore Stays` (`/explore`) + Secondary CTA: `Plan with Ask Me` (`/askme`).
- **Empty custom board:** `"No stays in 'Udaipur Weekend' yet. Tap the heart icon on any stay to add it here."`

## 12. Error State

- Sync error banner: `"Couldn't sync wishlist changes. Retry"` — keeps optimistic local view intact until retry succeeds.
- Invalid/revoked share link (`/wishlist/shared/[token]`): `"This shared wishlist link is no longer active."` + CTA `Explore TravelGo` (`/explore`).

## 13. Success State

- Board created / renamed / shared confirmation toast (`"Wishlist link copied"`).
- Post-login merge banner: `"Merged 3 locally saved stays into your account."`

## 14. Validation Rules

- Board name: `1`–`50` characters, trimmed, no HTML/script tags.
- Personal note: max `200` characters.
- Maximum `25` boards per user, `100` items per board (reasonable MVP ceiling).

## 15. Accessibility

- Heart toggle announces `"Removed Casa Sol Boutique Villa from wishlist"` to screen readers via `aria-live="polite"`, with keyboard-accessible `Undo` button inside toast.
- Board card options menu supports keyboard arrow navigation and `Escape`.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 4-column board grid, 3-column stay grid inside board detail (or 2-column + right Map preview).
- **Tablet (`768px–1279px`):** 2-column board & stay grids.
- **Mobile Web (`<768px`):** 2-column compact board grid or 1-column cards inside board detail, bottom-sheet date picker, 5-tab mobile bottom nav visible (`Wishlist` highlighted at position 3).

## 17. Acceptance Criteria

- [ ] Guests can save/remove stays locally without forced sign-in, and merge saves seamlessly after OTP login.
- [ ] Users can create, rename, delete boards, add notes, and check date availability across saved stays.
- [ ] Removing an item supports quick Undo without losing board context.
- [ ] Mobile bottom navigation displays `Wishlist` accurately at position 3.
