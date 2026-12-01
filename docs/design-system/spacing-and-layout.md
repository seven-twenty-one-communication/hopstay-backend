# TravelGo Spacing and Layout

**Grid System:** 8pt (`8px` / `8dp`) spatial rhythm with `4px` micro-step for tight icon/badge padding.  
**Platforms:** Mobile (`apps/mobile`) & Web (`apps/web`)

---

## 1. Spacing Scale

Aligned with `packages/design-tokens/src/index.ts` and extended for layout-level sections:

| Token | Value | Usage |
|---|---|---|
| `space.2xs` / `4` | `4px` | Icon-to-label gap inside compact badges, pagination dot spacing, hairline buffer. |
| `space.xs` / `8` | `8px` | Vertical gap between title and subtitle in cards, chip gaps, inline button icon gap. |
| `space.sm` / `12` | `12px` | Search pill internal padding, form label-to-input gap, stacked list item gap. |
| `space.md` / `16` | `16px` | **Standard mobile screen horizontal gutter**, card internal padding, vertical gap between sibling form fields. |
| `space.lg` / `24` | `24px` | Gap between major screen sections on mobile, tablet gutter, modal/bottom-sheet padding. |
| `space.xl` / `32` | `32px` | Desktop section vertical spacing, card grid gaps on large viewports. |
| `space.2xl` / `48` | `48px` | Hero section breathing room, empty-state vertical padding, web page top/bottom margins. |
| `space.3xl` / `64` | `64px` | Desktop section separation above footer. |

---

## 2. Corner Radii & Elevation

### Border Radii
| Token | Value | Usage |
|---|---|---|
| `radius.xs` | `4px` | Small verification tags, micro skeleton bars. |
| `radius.sm` | `8px` | Small amenity badges, square thumbnails, date calendar day cells (selected edges). |
| `radius.input` | `12px` | Text inputs, OTP digit boxes, dropdowns, filter list rows. |
| `radius.card` | `16px` | Property cards, Vendor cards, Destination cards, Ask Me structured cards, Desktop booking box. |
| `radius.sheet` | `24px` | Scapia-inspired Digital Trip Passes, Mobile Bottom Sheets (top corners), Modals. |
| `radius.pill` | `9999px` | Search Pill, Category chips, Primary CTA pill buttons, Map price markers. |

### Elevation & Hairlines
TravelGo follows Airbnb's **subtle hairline + soft ambient shadow** model—avoiding heavy Android drop shadows.
- **Resting Card (`elevation.card`):** `1px solid #E5E9E8` + `0 2px 10px rgba(23, 43, 58, 0.05)` (Web) / `shadowOpacity: 0.06, shadowRadius: 8, elevation: 2` (Mobile).
- **Floating Interactive (`elevation.floating`):** `0 8px 28px rgba(23, 43, 58, 0.12)` (Search Pill, Sticky Desktop Booking Card, Selected Map Pin).
- **Overlay / Modal (`elevation.overlay`):** `0 16px 48px rgba(23, 43, 58, 0.18)` (Modals, Popovers, Bottom Sheets).

---

## 3. Layout Grids by Viewport

### 3.1 Mobile (`360px – 430px`, 4-Column Grid)
- **Horizontal Margin:** `16px` left & right (`32px` total).
- **Column Gutter:** `12px` or `16px`.
- **Listing Feed:** Single-column full-width cards (`328px–398px` wide) for stays & rides; 2-column compact grid allowed for *Explore Destinations* or *Category Quick-Picks*.
- **Horizontal Carousels:** Peek `16px–24px` of the next card on the right edge (`width: 78%` of viewport) to afford horizontal scrolling naturally.
- **Safe Areas:** Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`. Bottom Navigation height is `64px + safe-area-bottom`. Sticky bottom booking bar sits at `72px + safe-area-bottom`.

### 3.2 Tablet (`768px – 1023px`, 8-Column Grid)
- **Horizontal Margin:** `24px` left & right.
- **Column Gutter:** `20px`.
- **Listing Feed:** 2-column grid for Stays & Local Rentals; 3-column grid for Destinations.
- **Detail Screen:** Photo gallery spans full container width (`24px` inset); booking summary remains sticky at bottom or docks into a `320px` side column on `900px+`.
- **Navigation:** Top web header (`72px` height) on Web; adaptive rail or bottom bar on Tablet app.

### 3.3 Desktop (`1024px – 1440px+`, 12-Column Grid)
- **Max Content Container:** `1360px` centered (`1440px+` screens get wider outer margins rather than stretched cards).
- **Horizontal Margin:** `32px` (`1024px–1279px`) / `48px` (`1280px+`).
- **Column Gutter:** `24px`.
- **Explore / Search Results (Airbnb Split Pattern):**
  - **List + Map Split View (`1024px+`):** `60%` scrollable listing grid (2 columns at `1024–1279px`, 3 columns inside wide list or 2 columns with generous cards) + `40%` sticky right-hand display Map (`position: sticky; top: 88px; height: calc(100vh - 88px)`).
  - **List-Only View:** 4-column card grid (`1280px+`), 3-column (`1024px–1279px`).
- **Property / Vehicle Detail Layout:**
  - 2-column main body below gallery (`8 columns` left for details/amenities/rules/map/reviews + `4 columns` right for **Sticky Booking Card**, max-width `380px`).

---

## 4. Z-Index Layering Architecture (Web & Mobile)

| Layer | Z-Index | Components |
|---|---|---|
| Base Canvas | `0` | Warm Cream `#F7F4EF` background, scrollable content. |
| Card Interactive | `10` | Carousel dots, Wishlist heart button inside cards. |
| Sticky Sub-Header / Filter Bar | `20` | Category icon rail, sort/filter chips, desktop sticky booking card. |
| Persistent Header / Bottom Nav | `30` | Web Top Header (`72px` / `80px`), Mobile 5-Tab Bottom Navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`). |
| Floating Map Toggle / Action Pill | `35` | Mobile `"Map"` / `"List"` floating pill above bottom nav. |
| Backdrop Scrim | `40` | `rgba(23, 43, 58, 0.52)` dimmer. |
| Bottom Sheet / Modal / Popover | `50` | Search modal, Date picker popover, Price breakdown sheet, Confirmation dialog. |
| Toast / Notification Banner | `60` | Transient feedback toasts (`"Saved to Wishlist"`, network offline banner). |

---

## 5. Cross-References

- [Responsive Guidelines](./responsive-guidelines.md)
- [Components Library](./components.md)
- [Accessibility](./accessibility.md)
