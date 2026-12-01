# TravelGo Animation and Interactions

**Philosophy:** Inspired by Scapia's fluid polish and Airbnb's responsive clarity—**purposeful, 60fps, hardware-accelerated, zero gratuitous bloat.**  
**Rule:** Animate **only** `transform` and `opacity` (plus GPU-composited layout transitions where safe); never animate `width`, `height`, `top`, or `left` on scroll-heavy lists.

---

## 1. Timing & Easing Tokens

| Token | Duration | Easing (Web CSS / RN Reanimated) | Usage |
|---|---|---|---|
| `motion.instant` | `100ms` | `ease-out` | Button press scale (`0.98`), icon tap feedback. |
| `motion.fast` | `180ms` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Hover colour shifts, chip selection, wishlist heart pop, toast entrance. |
| `motion.standard` | `260ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Bottom sheet slide-up, modal fade+scale, map/list view toggle. |
| `motion.emphasis` | `350ms` | Spring (`damping: 22, stiffness: 240`) | Search pill expansion, Digital Trip Pass reveal, page stack push. |
| `motion.shimmer` | `1400ms` | `linear` (infinite) | Skeleton loader sweep (disabled when Reduce Motion is enabled). |

---

## 2. Core Interaction Specifications

### 2.1 Screen & Navigation Transitions
- **Mobile Stack Push:** Standard native iOS slide-from-right / Android subtle vertical fade-slide (`260ms–300ms`) so navigation feels native and responsive.
- **Tab Switches (`Explore · Ask Me · Wishlist · Trips · Profile`):** Instant `0ms`–`120ms` cross-fade (`opacity`) with preserved scroll position per tab.
- **Web Route Transitions:** Immediate shell render with skeleton cards (`0ms` blocking splash); smooth scroll restoration on back navigation.

### 2.2 Search Pill & Filter Interactions
- **Search Pill Collapse on Scroll:** Smoothly condenses expanded Web search header on scroll down (`transform` + `opacity` over `200ms`); tapping opens Search Modal / Bottom Sheet cleanly.
- **Category Filter Rail:** Tapping a category chip (`Beaches`, `Heritage`, `Hills`, `Scooters`, `Budget`) switches the active `#172B3A` underline/pill immediately (`150ms`), updates results via skeleton placeholders, and gently scrolls the selected chip into view.

### 2.3 Listing Cards & Photo Galleries
- **Tap Feedback:** Card scales softly to `0.985` on press (`100ms`) and rebounds cleanly before opening detail screen.
- **Photo Carousel Swipe:** Horizontal snap-scrolling (`pagingEnabled` / CSS `scroll-snap-type: x mandatory`) with animated pagination dot scale (`6px` inactive `#FFFFFF/60` -> `8px` active `#FFFFFF`).
- **Desktop Image Gallery Modal:** Full-screen lightbox fades in (`220ms`) with keyboard Left/Right arrow navigation.

### 2.4 Wishlist Heart Micro-Interaction
- Tapping the Heart icon triggers:
  1. Immediate optimistic UI fill `#F36B45` + gentle pop (`scale 1 -> 1.22 -> 1`, `220ms`).
  2. Light haptic tap on Mobile (`ImpactFeedbackStyle.Light`).
  3. Subtle `"Saved to Wishlist"` toast with `"Undo"` if removed.
  4. Reverts cleanly with an error toast if the backend save call fails.

### 2.5 Bottom Sheets & Modals
- **Bottom Sheet:** Slides up (`260ms` ease-out) while backdrop scrim fades from `0` to `0.52` opacity. Supports natural drag-down dismissal with velocity threshold.
- **Modals (Web):** Backdrop fades in (`180ms`) + dialog card transitions `opacity: 0 -> 1` and `scale: 0.96 -> 1`.

### 2.6 Loading & Skeleton Transitions
- Display layout-matched skeletons after `150ms` delay if network hasn't resolved (avoids flash of skeleton on cached hits).
- Cross-fade resolved listing cards over `180ms` (`opacity: 0 -> 1`) so content settles smoothly without jarring layout jumps.

### 2.7 Booking & Payment State Transitions (Strict Honesty Rule)
- **Submitting Booking / Payment Verification:**
  - Primary CTA enters `loading` state with spinner and `"Confirming your booking..."` copy; user cannot double-submit.
  - **CRITICAL:** Never play a celebratory checkmark or `"Booking Confirmed!"` animation until the **backend API explicitly returns a confirmed booking status**.
  - On backend confirmation: transition cleanly to the Deep Navy (`#172B3A`) Digital Trip Pass confirmation screen with subtle success badge (`#1E7E52`) and medium haptic notification (`NotificationFeedbackType.Success`).
  - On backend failure / timeout / conflict: transition to clear `ErrorState` / `BookingConflictBanner` with honest next steps (*"These dates were just booked"* or *"Payment verification pending — check Trips before retrying"*).

### 2.8 Ask Me AI Streaming / Structured Response
- Show calm 3-dot `#F36B45` / `#172B3A` typing indicator while awaiting Ask Me backend response.
- Render structured inventory cards (`StayCard`, `VendorCard`, `DestinationCard`) with a subtle `180ms` staggered fade-in once received.

---

## 3. Haptic Feedback Guide (`apps/mobile` Only)

| Action | Expo Haptics Feedback |
|---|---|
| Wishlist Heart toggle | `ImpactFeedbackStyle.Light` |
| Date range start/end pick, Guest stepper tap | `SelectionFeedback` |
| Filter apply / Map pin select | `ImpactFeedbackStyle.Light` |
| Backend-confirmed Booking Success | `NotificationFeedbackType.Success` |
| Validation / Booking Conflict Error | `NotificationFeedbackType.Error` |

*(No haptics on passive scrolling or repeated skeleton ticks.)*

---

## 4. Performance & Reduced-Motion Guardrails

- **FlatList / FlashList Optimization (Mobile):** Memoize card rows, keep animations off scroll listeners unless using native driver (`useNativeDriver: true` / Reanimated worklets).
- **Reduced Motion Fallback:** When `prefers-reduced-motion: reduce` (Web) or `AccessibilityInfo.isReduceMotionEnabled()` (Mobile) is active:
  - Replace slide/scale/pop animations with `120ms` `opacity` dissolves.
  - Replace animated skeleton shimmer with static `#E5E9E8` blocks.

---

## 5. Cross-References

- [Components Library](./components.md)
- [Accessibility](./accessibility.md)
- [Design Principles](./design-principles.md)
