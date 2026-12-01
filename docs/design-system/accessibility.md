# TravelGo Accessibility Guidelines (WCAG 2.1 AA)

**Standard:** WCAG 2.1 Level AA across `apps/web` (Next.js) and `apps/mobile` (React Native / Expo).

---

## 1. Colour Contrast & Non-Colour Signalling

1. **Contrast Ratios:**
   - Normal text (`< 18px` / `< 14px` bold): Minimum **`4.5:1`**.
   - Large text (`>= 18px` regular or `>= 14px` bold) & UI borders/icons: Minimum **`3.0:1`**.
   - **Mandatory Check on Primary Orange (`#F36B45`):** White (`#FFFFFF`) on `#F36B45` is ~`3.02:1`—use it **only** for large bold button labels (`16px` SemiBold/Bold `font-weight: 600/700`) and icons, never small `12px–14px` body copy. Use `#C74723` for small orange text links on `#FFFFFF` / `#F7F4EF`.
2. **Never Rely on Colour Alone:**
   - Form validation errors must pair `#C93434` borders with an error icon and descriptive inline text (`"Enter a valid 10-digit Indian mobile number"`).
   - Booking statuses (`Confirmed`, `Pending`, `Cancelled`) must show explicit text labels + icons alongside green/amber/red tints.
   - Calendar unavailable dates must use strikethrough / pattern / `aria-disabled="true"` in addition to muted grey colour.

---

## 2. Touch Targets & Pointer Ergonomics

- **Minimum Interactive Target Size:** **`44px × 44px`** on Web & iOS, **`48dp × 48dp`** recommended on Android / React Native.
- **Visual vs Hit Area:** Compact visual controls (e.g., `24px` Wishlist heart, `32px` stepper `-`/`+`, `24px` close `X`) MUST include transparent padding or React Native `hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}` so the clickable area reaches `>= 44px × 44px`.
- **Spacing Between Adjacent Targets:** Minimum `8px` separation between neighbouring interactive pills, chips, or modal buttons to prevent mis-taps.

---

## 3. Keyboard Navigation & Focus Order (Web)

- **Logical Tab Order:** Left-to-right, top-to-bottom matching visual reading order (`Skip to main content` link as first focusable element on Web).
- **Visible Focus Ring:** Never set `outline: none` without a replacement. Use a crisp `2px solid #172B3A` outline with `2px` `#FFFFFF` offset (`focus-visible`) so keyboard users always see where focus sits.
- **Modals, Drawers & Bottom Sheets:**
  - Trap focus inside open modals/dialogs (`role="dialog"`, `aria-modal="true"`).
  - Pressing `Escape` closes the topmost modal/popover and restores focus to the trigger button.
- **Custom Widgets:**
  - `DateRangePicker` supports arrow-key navigation across calendar days.
  - `BottomNav` / `Tabs` use semantic `<nav>` / `role="tablist"` + `aria-selected`.
  - Listing card click target must NOT nest clickable `<button>` inside `<a>` (use stretched card link pattern or separate accessible buttons for the card title link and the Wishlist heart button).

---

## 4. Screen Readers & Semantic Markup

### 4.1 Web (`apps/web`)
- Use semantic HTML5 landmarks: `<header>`, `<nav aria-label="Main navigation">`, `<main>`, `<footer>`.
- Maintain strict heading hierarchy (`<h1>` once per page -> `<h2>` sections -> `<h3>` cards).
- **Images:** Meaningful `alt` text for listing/destination photos (e.g., `"Courtyard pool at Heritage Haveli in Jaipur"`); `alt=""` for decorative icons.
- **Live Regions:**
  - Search result counts & filter updates: `aria-live="polite"`.
  - Form errors, OTP failures, payment errors: `role="alert"` / `aria-live="assertive"`.
  - Ask Me AI incoming responses: `aria-live="polite"` summary announcement when generation finishes.

### 4.2 Mobile (`apps/mobile`)
- Set `accessibilityRole` (`"button"`, `"link"`, `"header"`, `"tab"`, `"adjustable"`) on all custom Pressables and headings.
- Provide descriptive `accessibilityLabel` and `accessibilityState={{ selected, disabled, busy }}`:
  - Wishlist heart: `accessibilityLabel="Save Villa Azul Goa to Wishlist"` + `accessibilityState={{ selected: isWishlisted }}`.
  - Price text: Read naturally (e.g., `"Rupees 4,500 per night"` via formatted `accessibilityLabel` so screen readers don't stumble over `₹4,500/nt`).
- Group card summary lines logically or allow clean swipe traversal without trapping VoiceOver/TalkBack inside infinite horizontal carousels.

---

## 5. Motion & Font Scaling

- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` (Web) and `AccessibilityInfo.isReduceMotionEnabled()` (React Native) by disabling shimmer animations, parallax, and spring bounces in favour of instant or `150ms` opacity fades.
- **Font Scaling:** Support browser zoom up to `200%` (Web) and system font scaling up to `1.3×` (Mobile) without horizontal overflow or clipped CTA text.

---

## 6. Cross-References

- [Colour System](./colour-system.md)
- [Typography](./typography.md)
- [Components Library](./components.md)
- [Animation and Interactions](./animation-and-interactions.md)
