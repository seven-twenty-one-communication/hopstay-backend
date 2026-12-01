# Indian Travelgo — Accessibility Testing Specification

**Document Status:** Testing & QA Specification  
**Standard Target:** WCAG 2.1 Level AA (Web) & Android TalkBack / iOS VoiceOver Parity (Mobile)

---

## 1. Colour Contrast Verification (TravelGo Palette)

Because TravelGo's Primary Orange (`#F36B45`) is vibrant and energetic, strict contrast rules apply to text usage:

| Combination | Contrast Ratio (Approx.) | WCAG AA Result | Mandatory Usage Rule |
|---|---|---|---|
| `#172B3A` (Deep Navy) on `#FFFFFF` (White) | `~14.1:1` | **PASS (AAA)** | Primary headings, body copy, prices, nav labels |
| `#172B3A` (Deep Navy) on `#F7F4EF` (Warm Cream) | `~12.9:1` | **PASS (AAA)** | Section headings, destination taglines, empty states |
| `#FFFFFF` (White) on `#172B3A` (Deep Navy) | `~14.1:1` | **PASS (AAA)** | Selected dark chips, trust badges, footer links |
| `#FFFFFF` (White) on `#F36B45` (Primary Orange) | `~2.95:1` | **Large Text / UI Only** | Use **Bold >= 18px / >= 14pt bold** for CTA button text, OR use `#172B3A` text on `#F36B45` / high-contrast darkened orange `#C84321` (`4.6:1`) for small text links |
| `#172B3A` (Deep Navy) on `#F36B45` (Primary Orange) | `~4.75:1` | **PASS (AA)** | Recommended for small badges/pills on `#F36B45` background |

> **Actionable Rule:** Never place small `12px–14px` normal-weight `#F36B45` text on `#FFFFFF` or `#F7F4EF` for critical body information; pair orange accents with `#172B3A` text or use `#C84321` for small inline orange text links.

---

## 2. Screen Reader & Keyboard Navigation Rules

### Web (`apps/web`)
1. **Keyboard-Only Flows:** Users must be able to complete Explore -> Search Pill -> Filter -> Property Detail -> Checkout -> Trips using only `Tab`, `Shift+Tab`, `Enter`, `Space`, and `Escape`.
2. **Focus Trap & Restoration:** Opening Filter Modal, Photo Gallery Lightbox, or OTP Auth Modal traps keyboard focus inside the dialog and restores focus to the triggering button on `Escape` or close.
3. **Skip Link:** `"Skip to main content"` visible on focus at top of every web page.
4. **Live Regions:**
   - Search result count updates announce politely (`aria-live="polite"`): `"18 stays found in North Goa"`.
   - Form validation errors and OTP failures use `role="alert"` (`aria-live="assertive"`).
   - Redlock checkout timer announces only at key milestones (e.g., 2 minutes remaining, 30 seconds remaining) — never every second!
5. **Calendar & Map Accessibility:** Date picker supports arrow-key navigation; every interactive map view provides a keyboard-accessible list view and accessible button controls to pan/zoom or select listings.

### Mobile (`apps/mobile`)
1. **Touch Targets:** Minimum `48x48 dp` (Android) / `44x44 pt` (iOS) on all icon buttons (Wishlist heart, close modal, map toggle, bottom tab items, steppers `+` / `-`).
2. **Meaningful Accessibility Labels:**
   - Listing Card announces as a single cohesive element or clear sequence: `"Casa Anjuna Laterite Villa, Villa in North Goa, ₹4,500 per night, rated 4.82 out of 5 from 34 reviews"`.
   - Wishlist Heart announces state: `"Save Casa Anjuna Laterite Villa to wishlist, not saved"` / `"Saved, double tap to remove"`.
   - Stepper announces: `"Adults, 2, Increase adults"` / `"Decrease adults"`.
3. **Reduced Motion:** Respect `prefers-reduced-motion` (Web) and `AccessibilityInfo.isReduceMotionEnabled` (Mobile) by replacing slide/bounce transitions with instant or subtle opacity fades.

---

## 3. Automated & Manual Accessibility Gates

- **Automated (CI):** `@axe-core/playwright` runs on `/`, `/destinations/baga-beach-goa`, `/stays`, `/stays/[id]`, `/ask-me`, `/wishlist`, `/trips`, and `/checkout/[id]` — **0 critical or serious violations allowed**.
- **Manual Pre-Release Audit:** Full booking journey tested with VoiceOver (iOS), TalkBack (Android), and NVDA/VoiceOver (Desktop Chrome/Safari).
