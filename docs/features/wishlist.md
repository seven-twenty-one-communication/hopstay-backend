# Feature Specification: Wishlist & Saved Collections

**Feature ID:** `FEAT-10`  
**Status:** Proposed / Phase 05 Cross-Platform Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android — Tab #3 `Wishlist`), Web (Next.js 15)  
**Primary Navigation Touchpoints:** Bottom Nav Tab #3 `Wishlist`, Heart Icon on Property Cards / Destination Cards / Local Service Cards / Ask Me Verified Cards  
**Related Docs:** [Authentication](authentication.md) | [Property Search](property-search.md) | [Destination Discovery](destination-discovery.md)

---

## 1. Feature Overview & Business Rules

Wishlist lets travellers save, organize, revisit, and share their favourite Indian stays, curated destinations, and local service vendors across mobile and web devices.

### Core Business Rules
1. **Multi-Entity Support:** Travellers can save three canonical entity types: `PROPERTY` (stays), `DESTINATION` (cities/localities/attractions), and `LOCAL_VENDOR` (scooters/bikes/cars/local transport).
2. **Named Trip Boards (Collections):** Users can save directly to *"All Saved"* or organize into custom boards (e.g., *"Goa New Year Group Trip"*, *"Udaipur Family Heritage"* *(Illustrative)*).
3. **Guest-Mode Local Buffer + Post-Login Sync:**
   - Unauthenticated guests tapping the Heart icon can either be prompted to sign in via OTP **or** (optional configurable UX) hold up to 10 local device saves that automatically merge (`POST /api/v1/wishlist/sync`) upon OTP login. Once authenticated, server storage is the single source of truth across iOS, Android, and Web.
4. **Live Status Reflection:** Wishlist cards display live approval/availability hints — if a saved stay is later paused by a host or suspended, the card gracefully displays `"Currently Unavailable"` with a `Find similar stays` CTA rather than crashing or silently vanishing.
5. **Optimistic Toggle with Rollback:** Tapping the Heart icon toggles fill (`#F36B45`) immediately with subtle haptic/micro-animation, rolling back cleanly with an error toast if the backend call fails.

---

## 2. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Traveller taps Heart Icon on Property / Destination / Local Vendor Card"] --> B{"Is User Authenticated?"}
    B -- "No (Guest)" --> C["Save locally to Guest Buffer OR Prompt OTP Sign-In Sheet"]
    C -- "User Signs In via OTP" --> D["Auto-Sync Local Saves -> POST /api/v1/wishlist/sync (deduplicated)"]
    C -- "User Dismisses Sign-In" --> E["Keep local temporary state with 'Sign in to sync across devices' banner in Wishlist Tab"]

    B -- "Yes (Authenticated)" --> F{"Already Saved?"}
    F -- "No (Add)" --> G["Optimistic UI: Fill Heart in #F36B45 + Optional 'Save to Collection' Toast"]
    G --> H["POST /api/v1/wishlist/items"]
    H --> I{"Backend Response"}
    I -- "200/201 Saved" --> J["Persist Synced State across Devices"]
    I -- "404 Listing Removed / 5xx Network Error" --> K["Rollback Heart State + Show Non-Blocking Error Toast ('Could not save, tap to retry')"]

    F -- "Yes (Remove)" --> L["Optimistic UI: Outline Heart"]
    L --> M["DELETE /api/v1/wishlist/items/{entityType}/{entityId}"]
    M --> N{"Backend Response"}
    N -- "200 Removed" --> O["Update Wishlist Tab Count & Collection"]
    N -- "Network / Server Error" --> K

    D --> P["Open Wishlist Tab (#3) -> GET /api/v1/wishlist"]
    J --> P
    O --> P
    P --> Q["Filter by All / Stays / Destinations / Local Services or Custom Trip Boards -> Tap Card to Open Detail & Check Live Dates"]
```

---

## 3. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/wishlist`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns grouped collections (`collections[]`) and hydrated saved items (`PROPERTY`, `DESTINATION`, `LOCAL_VENDOR`) with current status (`ACTIVE`, `PAUSED`, `UNAVAILABLE`) and indicative INR rate.
2. **`POST /api/v1/wishlist/collections`** — *Proposed API Contract (Not Yet Implemented)*
   - Creates a named trip board (e.g., `"Manali Winter Trip"`, max 60 chars).
3. **`POST /api/v1/wishlist/items`** — *Proposed API Contract (Not Yet Implemented)*
   - Idempotently adds `{ entityType, entityId, collectionId? }` to the user's wishlist.
4. **`DELETE /api/v1/wishlist/items/{entityType}/{entityId}`** — *Proposed API Contract (Not Yet Implemented)*
   - Removes item from user wishlist (or specific collection).
5. **`POST /api/v1/wishlist/sync`** — *Proposed API Contract (Not Yet Implemented)*
   - Merges locally buffered guest saves after OTP authentication without creating duplicates.

---

## 4. UI States & Edge Cases

- **Loading State:** Warm Cream (`#F7F4EF`) screen with `#E5E9E8` 2-column (web/tablet) or 1-column (mobile) skeleton cards.
- **Empty State:** Clean heart illustration + *"Save stays, Indian destinations & local rides you love"* + `#F36B45` `Start Exploring` CTA routing straight to Tab #1 (`Explore`).
- **Date-Aware Wishlist Price Check:** Users can optionally apply dates (`14–16 Dec · 2 Guests`) at the top of the `Wishlist` tab to batch-check which saved properties are open for those dates.
- **Accessibility:** Heart toggle button announces `"Save [Title] to wishlist"` / `"Remove [Title] from wishlist"` with `aria-pressed` / native accessibility state.

---

## 5. Acceptance Criteria

1. Tapping Heart toggles visual state immediately (`< 100ms`) and persists to backend, rolling back cleanly with user feedback on network failure.
2. Signing in on a second device (e.g., Web after Mobile) displays the exact same saved stays, destinations, and local vendors.
3. Guest-buffered items merge without duplication when the user completes OTP login.
4. Paused or delisted saved properties remain visible with an `"Unavailable"` badge and a `"Find similar stays"` fallback action rather than causing errors.
