# Indian Travelgo — Scapia + Airbnb UI/UX Design System

**Scope:** Mobile App (`apps/mobile` — React Native / Expo) & Web App (`apps/web` — Next.js 16 + Tailwind CSS 4)  
**Shared Tokens:** `packages/design-tokens/src/index.ts` (`@travellgo/design-tokens`)  
**Target Timeline:** December 2026  

---

## 1. Design Philosophy: Scapia × Airbnb Synthesis

Indian Travelgo blends the two strongest modern travel UX paradigms into one cohesive Indian marketplace (**"Stay. Explore. Ride. Discover. All in One Place."**):

| Inspiration Source | What We Adopt | How Indian Travelgo Adapts It |
|---|---|---|
| **Airbnb (Homes, Experiences, Services)** | Content-first white/warm-paper canvas, `14px–20px` rounded photo cards, collapsing search pill, tri-pillar top switcher, sticky desktop booking rail, mobile bottom action bar, 5-tab mobile bottom nav, heart wishlist micro-interaction. | Tri-pillar switcher becomes **Stays · Rides · Explore**. Cards surface Indian trust signals (*Verified Commercial Plate*, *Couples Welcome*, *Pure Veg*, *Guest Favourite*). |
| **Scapia (Fintech + Travel Lifestyle)** | Aspirational minimalism, matte dark-charcoal/forest hero & trip-pass cards, quick-action grid, AI-curated itinerary cards, clean itemized ledger/price breakdown, bottom-sheet progressive disclosure. | Trip confirmation & vehicle handover rendered as sleek **Scapia-style Digital Travel Passes**. Price/tax (GST 9(5), deposit escrow) & AskMe AI use clean Scapia-style card drawers instead of cluttered forms. |

---

## 2. Design Tokens (`@travellgo/design-tokens`)

We preserve the existing warm editorial brand palette in `packages/design-tokens/src/index.ts` and extend it with Scapia-inspired dark-surface tokens and Airbnb-inspired elevation/radius tokens:

### 2.1 Color System

| Token | Hex | Usage |
|---|---|---|
| `paper` | `#F7F5F0` | Primary warm-editorial background canvas (Web & Mobile) |
| `surface` | `#FFFFFF` | Listing cards, search pill, sticky booking card, modals |
| `ink` | `#19382F` | Primary headings, Scapia-style matte Travel Pass / Hero dark cards |
| `inkSoft` | `#40574F` | Secondary body copy, subheaders |
| `muted` | `#EBE8DF` | Skeleton loaders, subtle pill backgrounds, dividers |
| `mutedText` | `#68746E` | Metadata captions (distances, dates, taxes) |
| `terracotta` | `#BC654A` | Primary CTA buttons, active tab indicator, wishlist heart (our Rausch equivalent) |
| `terracottaSoft` | `#F1DED5` | Active filter chips, promo badges, soft highlights |
| `line` | `#DDDCD3` | 1px hairline borders on cards, inputs, tables |
| `success` | `#52765B` | Verified host/commercial vehicle badges, confirmed status |
| `warning` | `#C78A28` | Pending KYC, expiring Redlock countdown |
| `danger` | `#B83A3A` | Validation errors, cancellation, dispute flags |

### 2.2 Typography Scale

- **Display / Headings:** `Plus Jakarta Sans` (Web) / System Sans Semibold-Bold (Mobile), tight tracking (`-0.02em`).
- **Body / UI:** `Inter` (Web) / `System` (Mobile) for crisp INR (`₹`) numeral alignment (`tabular-nums`).
- **Scale:** `H1 28/34` · `H2 22/28` · `H3 18/24` · `Body 15/22` · `Caption 13/18` · `Micro 11/14`.

### 2.3 Spacing, Radii & Elevation (8pt Grid)

- **Spacing:** `xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 48` (already in `packages/design-tokens`).
- **Corner Radii:**
  - `pill`: `9999px` (Airbnb search pill, filter chips, primary CTAs)
  - `card`: `16px` (Property & vehicle listing cards)
  - `pass`: `24px` (Scapia-style digital boarding/trip pass, bottom sheets, modals)
  - `input`: `12px` (OTP boxes, form fields)
- **Shadows (Subtle, Airbnb-style):**
  - `shadow-card`: `0 2px 12px rgba(25, 56, 47, 0.06)`
  - `shadow-floating`: `0 8px 28px rgba(25, 56, 47, 0.12)` (search pill, sticky booking card)

---

## 3. Cross-Platform Navigation Architecture

### 3.1 Mobile App (`apps/mobile` — Expo Router / React Navigation)

- **Guest Bottom Tab Bar (5 Tabs, Thumb-Zone Optimized):**
  1. **Explore** (Compass) — Tri-pillar home (`Stays` | `Rides` | `Explore`), collapsing search pill, category rail, destination carousels.
  2. **Saved** (Heart) — Wishlisted stays, rides, and curated spots.
  3. **Trips** (Suitcase/Ticket) — Scapia-style upcoming/past Digital Travel Passes + active vehicle handover QR/OTP.
  4. **AskMe** (Sparkles) — Grounded AI travel concierge with prompt chips & live internal cards.
  5. **Profile** (User) — KYC status, saved traveller docs (DL), **Switch to Host / Ride Partner Mode**.
- **Partner Mode Bottom Tabs (when toggled):**
  - *Host:* `Today` · `Calendar` · `Listings` · `Earnings` · `Menu`
  - *Vehicle Provider:* `Handovers` · `Fleet` · `Bookings` · `Earnings` · `Menu`

### 3.2 Web App (`apps/web` — Next.js 16 App Router)

- **Route Groups:**
  - `/(guest)` — Public home, `/search`, `/stays/[slug]`, `/rides/[id]`, `/destinations/[slug]`, `/trips`, `/askme`
  - `/(auth)` — `/login`, `/verify-otp`, `/onboarding`
  - `/(host)` — `/host/dashboard`, `/host/listings/new`, `/host/calendar`, `/host/payouts`
  - `/(provider)` — `/provider/fleet`, `/provider/handovers`, `/provider/earnings`
  - `/(admin)` — `/admin/kyc`, `/admin/moderation`, `/admin/commissions`, `/admin/disputes`
- **Desktop Header (Airbnb Pattern):**
  - Left: Indian Travelgo wordmark.
  - Center: Tri-pillar switcher (`Stays` · `Rides` · `Explore`) above the expandable Search Pill (`Where` | `Check-in / Out` | `Guests / Riders` + Search CTA). Collapses to a compact pill on scroll.
  - Right: `Become a Host / Partner` link + `AskMe AI` pill + User Menu pill.
- **Responsive Breakpoints:** Mobile-first `375px`, Tablet `768px`, Desktop `1280px` (split 60/40 list+map), Wide `1440px` (max-width `1360px` container).

---

## 4. Core Shared UI Primitives

Build once as matching APIs in `apps/web/src/components/ui/` and `apps/mobile/src/components/ui/` consuming `@travellgo/design-tokens`:

1. `SearchPill` — Collapsing 3-segment search bar (triggers Bottom Sheet on Mobile, Popover on Web).
2. `PillarSwitcher` — Animated 3-tab switcher (`Stays`, `Rides`, `Explore`) with tactile icons.
3. `ListingCard` — `4:3` rounded photo carousel + pagination dots + top-right heart + rating star + price in `₹` (`tabular-nums`) + trust badge.
4. `TravelPassCard` — Scapia-inspired matte `#19382F` card with perforated ticket edge, booking ref (`TG-STAY-XXXX`), dates, and quick-action bar.
5. `PriceBreakdownSheet` — Transparent itemized tariff, GST 9(5), platform fee, or refundable deposit escrow.
6. `MapAdapter` — Display-only map component (Leaflet + OSM tiles on Web; Native Google Maps SDK on Mobile) rendering **internal DB markers only** (no Places API).
7. `BottomSheet` — Gesture-driven drawer on Mobile; clean modal/drawer on Web.
