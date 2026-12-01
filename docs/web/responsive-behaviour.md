# TravelGo Web Application — Responsive Behaviour Specification

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Search Results](./search-results.md) · [Property Details](./property-details.md)

---

## 1. Breakpoint System & Layout Grids

TravelGo Web uses a mobile-first CSS breakpoint architecture aligned across Tailwind CSS and `@travellgo/design-tokens`:

| Tier | Viewport Width | Target Devices | Grid Columns | Horizontal Gutter / Margin | Max Content Width |
|---|---|---|---|---|---|
| **Mobile (`base`)** | `< 768px` (`360px–767px`) | Android phones (360px–412px), iPhones (375px–430px) | `4 columns` | `16px` margin / `12px` gutter | `100%` fluid |
| **Tablet (`md` / `lg`)** | `768px – 1279px` | iPads, Android tablets, small laptops | `8 columns` | `24px` margin / `20px` gutter | `100%` fluid (max `1080px` for prose/forms) |
| **Desktop (`xl` / `2xl`)** | `>= 1280px` | Laptops (1280–1440px), External monitors (1536px+) | `12 columns` | `32px`–`48px` margin / `24px` gutter | `1360px` centered (`max-w-[1360px]`) |

> **Wide Split Exception:** Full-bleed operational workspaces (`/search` Desktop split map, `/askme` Desktop split chat/map, `/partner/calendar`) expand up to `100vw` (capped comfortably at `1600px`) so maps and calendars breathe without cramped columns.

---

## 2. Typography & Spacing Scaling

Approved TravelGo palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) applies identically across all breakpoints. Typography scales smoothly between Mobile and Desktop:

| Token | Mobile (`<768px`) | Tablet (`768–1279px`) | Desktop (`>=1280px`) |
|---|---|---|---|
| **Hero / Display (`H1`)** | `26px / 32px` (`-0.02em`) | `32px / 38px` | `40px / 48px` |
| **Page Title (`H1` inner)** | `22px / 28px` | `26px / 32px` | `28px / 34px` |
| **Section Heading (`H2`)** | `18px / 24px` | `20px / 26px` | `22px / 28px` |
| **Card Title (`H3`)** | `16px / 22px` | `16px / 22px` | `17px / 23px` |
| **Body Copy** | `15px / 22px` | `15px / 22px` | `15px / 22px` |
| **Price Display (`₹`)** | `16px–18px` (`tabular-nums`) | `17px–18px` | `18px–22px` |
| **Caption / Metadata** | `12px / 16px` | `13px / 18px` | `13px / 18px` |

---

## 3. Screen-by-Screen Responsive Adaptation Matrix

| Screen | Desktop (`>=1280px`) | Tablet (`768px–1279px`) | Mobile Web (`<768px`) |
|---|---|---|---|
| **Global Shell** | Sticky top header (`80px`), full search pill, right user/partner menus, 4-col `#172B3A` footer | Sticky condensed header (`72px`), 2-col footer | Compact top bar (`60px`) + **Fixed 5-Tab Bottom Nav** (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`) + Accordion footer |
| **Landing (`/`)** | 2-col Hero + Search Pill, 5-card destination mosaic, 4-col stays, side-by-side Partner/Vendor cards | Stacked Hero, 2–3 col grids, 2-col Partner/Vendor cards | Compact search trigger, horizontal snap-scroll carousels (`82vw` peek), stacked Partner/Vendor cards |
| **Explore (`/explore`)** | Sticky category rail + 4-col stay grid + centered floating `Show Map` pill | Category rail + 2–3 col stay grid + floating `Show Map` pill | Compact top search + scrollable category rail + 1-col cards + `Show Map` pill docked above 5-tab Bottom Nav |
| **Destinations (`/destinations/[slug]`)** | 60/40 Internal Map + POI List, 4-col stays, contextual Ask Me banner | Full-width `360px` Map above 2-col POIs, 2-col stays | `240px` hero, swipeable locality pills, collapsible `Show Map` drawer (prevents scroll-trap), horizontal stay carousel |
| **Search Results (`/search`)** | **60% List / 40% Sticky Map** side-by-side; hover-synced pins; Filter Modal (`680px`) | 2-col List default + floating `Map / List` toggle pill (`1024–1279px` optional split) | 1-col List default + floating `Map / List` toggle pill; full-height Map + swipeable bottom card deck; Full-screen Filter Bottom Sheet |
| **Property Details (`/stays/[slug]`)** | 5-photo Bento gallery + **65/35 split with Sticky Right Booking Rail** | 5-photo Bento (`340px`) + inline Booking Card + sticky bar when scrolled past | Full-bleed swipe carousel + single-col details + **5-tab nav hidden**, replaced by fixed Bottom Booking Bar (`₹/night` + `Reserve`) |
| **Booking & Checkout (`/checkout/[holdId]`)** | 58/42 split (Steps left, Sticky Price Snapshot right), no footer | Collapsible top Price Summary + full-width steps | Collapsible `Total ₹X (Breakdown)` bar + single-col form + sticky bottom `Proceed to Pay` bar (no bottom nav) |
| **Ask Me (`/askme`)** | **45/55 Split View** (Chat left, Grounded Cards + Map right) | Top segmented toggle (`Chat` \| `Picks & Map`) or 50/50 at `>=1024px` | Full-height Chat with top toggle (`Chat` \| `Picks & Map`), composer docked cleanly above 5-tab Bottom Nav |
| **Wishlist (`/wishlist`)** | 4-col boards, 3-col saved stays (+ optional map) | 2-col boards & saved stays | 2-col compact boards, 1-col saved stays, Bottom Sheet date availability bar, 5-tab Bottom Nav visible |
| **Trips (`/trips`, `/trips/[ref]`)** | 2-col `#172B3A` Digital Travel Passes; 60/40 booking detail + tax invoice | 1-col wide Travel Passes; stacked detail + invoice | Full-width Travel Passes (`16px` margin), thumb-friendly actions, 5-tab Bottom Nav visible |
| **Profile (`/profile`)** | Left `280px` sub-nav + right forms (`max-w-[760px]`) | Top horizontal sub-tabs + centered forms | Summary header + vertical menu drilling into sub-screens with `← Back`, 5-tab Bottom Nav visible |
| **Partner Portal (`/partner/*`)** | Horizontal portal nav, 4-col KPIs, side-by-side Calendar + Bulk Drawer, Data Tables | 2-col KPIs, slide-over Calendar Drawer, compact cards/tables | Slide-out drawer nav, 2-col KPIs, mobile calendar tapping into Bottom Sheet editor, stacked Booking Cards |
| **Vendor Portal (`/vendor/*`)** | Horizontal vendor nav, 3-col KPIs, 3-col fleet cards, Split Enquiry Inbox | 2-col fleet cards, Enquiry list + reply drawer | Mobile-first thumb-friendly dashboard, 1-col fleet cards with large Active/Paused toggle, full-screen Enquiry Reply Sheet |

---

## 4. Component Adaptation Rules

### 4.1 Modals vs Bottom Sheets
- **Desktop & Tablet (`>=768px`):** Filters, OTP Sign-in, Date Pickers, Amenities, Cancellation Previews, and Share dialogs render as centered overlays (`max-width: 480px–720px`, `24px` radius, backdrop `rgba(23, 43, 58, 0.45)`).
- **Mobile Web (`<768px`):** Automatically transform into **Bottom Sheets** (`rounded-t-[24px]`, max-height `90dvh`, drag handle in `#E5E9E8`, sticky header/footer CTAs) or full-screen sheets (`100dvh`) for multi-field search and filters.

### 4.2 Interactive Maps (Leaflet + OSM Tiles)
- **Touch Scroll-Trap Prevention (Mobile & Tablet):** Embedded inline maps (on `/destinations/[slug]` and `/stays/[slug]`) set `dragging: false` until tapped (`"Tap to interact with map"`) or expand into a dedicated full-screen map modal, preventing users from getting stuck unable to scroll down the page.
- **Full-Viewport Map (`/search` & `/askme`):** Occupies `calc(100dvh - header - bottomNav)` with `touch-action: none` inside the map canvas only.

### 4.3 Data Tables vs Stacked Cards
- Partner/Vendor Booking tables and Active Session tables render semantic `<table>` at `>=1024px` and automatically convert into stacked `#FFFFFF` cards (`16px` radius, `1px` `#E5E9E8` border) below `1024px`—zero horizontal page overflow allowed.

---

## 5. Touch Targets, Safe Areas & Ergonomics

1. **Minimum Touch Target (`<1280px`):** Every clickable icon, wishlist heart, pagination dot trigger, filter chip, switch, and bottom nav tab MUST have a minimum interactive hit area of `44px × 44px` (even if the visual icon is `20px–24px`).
2. **Mobile Safe Areas & Dynamic Viewport:**
   - Use `100dvh` (not `100vh`) on full-height shells (`/askme`, `/search` mobile map, bottom sheets) so iOS Safari / Android Chrome URL bars never clip sticky bottom composers or CTAs.
   - Apply `padding-bottom: env(safe-area-inset-bottom)` on the 5-tab Mobile Bottom Navigation and sticky checkout/booking bars.
3. **Prevent iOS Auto-Zoom on Inputs:** All `<input>`, `<select>`, and `<textarea>` font sizes MUST be `>= 16px` on mobile `<768px`.

---

## 6. Motion, Performance & Graceful Degradation

- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)`—disable map fly-to animations, skeleton shimmer sweeps, and spring drawer transitions (use instant or `150ms` opacity fades).
- **Responsive Images:** Serve `<picture>` / Next.js `<Image>` responsive `srcset` widths (`400w`, `800w`, `1200w`, `1600w`) in `WebP`/`AVIF` with explicit `aspect-[4/3]` or `aspect-[16/10]` containers to maintain `CLS < 0.1`.
- **Zero Horizontal Scroll:** Enforce `overflow-x: clip` (preferred over `hidden` so `position: sticky` continues working for Desktop Booking Rail and Split Map!) on page containers and verify zero unintended horizontal scrollbars at `360px`, `768px`, `1280px`, and `1440px`.
