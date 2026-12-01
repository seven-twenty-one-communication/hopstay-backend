# TravelGo Responsive Guidelines

**Platforms:** Mobile Native (`apps/mobile` — iOS & Android) · Responsive Web (`apps/web` — Next.js App Router + Tailwind CSS)

---

## 1. Breakpoints Matrix

| Breakpoint Key | Viewport Width | Target Devices | Grid Columns | Outer Gutter | Navigation Chrome |
|---|---|---|---|---|---|
| `xs` (Base) | `320px – 479px` | Standard Indian Android phones (`360px` Moto/Redmi/Samsung), iPhone SE/15 | 4 cols | `16px` | Mobile Bottom Nav (5 tabs) + compact Search Pill |
| `sm` | `480px – 767px` | Large phones, phablets, small landscape phones | 4–6 cols | `16px` | Mobile Bottom Nav + 1–2 col cards |
| `md` (Tablet) | `768px – 1023px` | iPad, Android tablets | 8 cols | `24px` | Web Top Header (`72px`); 2-col Stay/Ride cards |
| `lg` (Laptop) | `1024px – 1279px` | 13" laptops, iPad Pro landscape | 12 cols | `32px` | Full Web Header + Split List/Map (`60% / 40%`) |
| `xl` (Desktop) | `1280px – 1439px` | Standard desktop monitors | 12 cols | `48px` | Full Web Header + 3–4 col grids / Split Map |
| `2xl` (Wide) | `1440px+` | Large displays (`max-width: 1360px` container) | 12 cols | Centered | Centered container prevents ultra-wide card stretching |

---

## 2. Screen-by-Screen Adaptive Patterns

### 2.1 Explore Home
- **Mobile (`< 768px`):** Sticky compact `SearchPill` + horizontal scrollable category icon rail + horizontal carousels for Destinations (*"Trending in India"*) + vertical Stay/Rental cards + 5-tab `BottomNav`.
- **Tablet (`768px–1023px`):** Top `WebHeader` with inline Search Pill + 2-column Stay/Ride grid + 3-column Destination cards.
- **Desktop (`1024px+`):** Full `WebHeader` with 3-part Search Pill + Category rail with left/right scroll chevrons + 4-column card grid (`1280px+`) + `WebFooter`.

### 2.2 Search Results (Stays & Local Rentals)
- **Mobile (`< 1024px`):** Full-width vertical card list; **floating `"Map"` pill** (`#172B3A` bg, `#FFFFFF` text) anchored centered `16px` above `BottomNav`. Tapping switches smoothly to full-screen interactive Map with a bottom horizontal swipeable `VendorCard`/`StayCard` preview carousel.
- **Desktop (`1024px+`):** **Split View** (`60%` left scrollable card grid, `40%` right sticky interactive map). Users can toggle `"Hide map"` to expand cards to a 4-column grid.

### 2.3 Stay Detail & Local Rental Detail
- **Mobile (`< 1024px`):**
  - Full-bleed swipeable `4:3` photo gallery with overlay Back & Share/Heart buttons.
  - Single-column stacked sections (Title -> Host/Vendor -> Highlights -> Amenities -> Availability/Dates -> Location Map -> Reviews -> Policies).
  - **Sticky Bottom Action Bar:** Left shows `₹4,800 / night` + selected dates; Right shows `#F36B45` `"Reserve"` / `"Check availability"` CTA.
- **Desktop (`1024px+`):**
  - 5-photo Bento Grid (`16px` radius).
  - **8/4 Split Layout:** Left 8 columns for property/vehicle details; Right 4 columns (`max-width: 380px`) hold the **Sticky Booking Card** (`position: sticky; top: 96px`) with inline date/guest selector, itemized `PriceBreakdownCard`, and `#F36B45` Reserve CTA.

### 2.4 Ask Me AI Concierge
- **Mobile (`< 768px`):** Full-height chat viewport above `BottomNav` (keyboard-aware input bar docks cleanly above OS keyboard; `BottomNav` hides while keyboard is open so input isn't cramped). Structured Stay/Rental/Destination cards render as compact horizontal carousels inside the chat stream.
- **Desktop (`1024px+`):** Centered editorial conversation rail (`max-width: 820px`) with optional collapsible right-hand `"Saved to Trip"` or `"Matched Inventory"` context panel on wide screens (`1280px+`).

### 2.5 Trips & Digital Trip Pass
- **Mobile:** Vertical stack of Digital Trip Passes (`#172B3A` Deep Navy for upcoming/active; `#FFFFFF` cards for past trips), QR/Booking ID expandable in Bottom Sheet.
- **Desktop:** 2-column grid (Active/Upcoming Pass left + Action checklist/Map/Vendor contact right).

---

## 3. Touch vs Pointer Input Rules

- **Mobile Web (`pointer: coarse`):** Apply `>= 44px` tap targets on every interactive control; avoid hover-only menus (photo carousel arrows hidden on touch since swipe is primary; wishlist & filters are single-tap).
- **Desktop (`pointer: fine`):** Reveal left/right image carousel chevron buttons on card hover; show clear `:hover` states (`#DF5731` on Primary Orange, subtle lift/border darken on cards); support keyboard navigation across grids and modals.

---

## 4. Cross-References

- [Spacing and Layout](./spacing-and-layout.md)
- [Components Library](./components.md)
- [Accessibility](./accessibility.md)
