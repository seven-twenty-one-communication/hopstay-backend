# TravelGo Web Application — Navigation Architecture

**Cross-References:** [Web Overview](./web-overview.md) · [Responsive Behaviour](./responsive-behaviour.md) · [Landing Page](./landing-page.md) · [Partner Portal](./partner-portal.md) · [Vendor Portal](./vendor-portal.md)

---

## 1. Navigation Principles

1. **Role-Aware, Single-Identity Model:** A single TravelGo user account (`user_`) can hold `GUEST`, `PARTNER` (accommodation host), and `VENDOR` (local service provider) roles simultaneously. Switching modes updates the navigation shell cleanly without forcing separate logins.
2. **Exact Mobile Bottom Navigation Order (`<768px`):** On mobile web viewports, guest/traveller primary navigation MUST render the 5 primary tabs in exact left-to-right order:
   1. **Explore** (`/explore`)
   2. **Ask Me** (`/askme`)
   3. **Wishlist** (`/wishlist`)
   4. **Trips** (`/trips`)
   5. **Profile** (`/profile`)
3. **Clear Separation of Supply Portals:** Accommodation Partner actions (`List Your Stay` / `Partner Portal`) and Local Service Vendor actions (`List Local Rentals — Free` / `Vendor Portal`) are distinct navigation items and route trees (`/partner/*` vs `/vendor/*`).
4. **URL-State Fidelity:** Search filters, active destination, dates, guest counts, and map bounds persist in URL query parameters so browser Back/Forward, deep links, and shared links work predictably.

---

## 2. Breakpoint Navigation Matrix

| Viewport | Top Header | Primary Nav | Search Entry | Auth / Role Menu |
|---|---|---|---|---|
| **Desktop (`>=1280px`)** | Sticky `76px`–`84px` White (`#FFFFFF`) bar with `1px` Soft Grey (`#E5E9E8`) bottom border | Logo (left), Search Pill + Nav links (centre), Ask Me + Partner/Vendor links + Profile pill (right) | Interactive 3-segment Search Pill (`Where` · `Dates` · `Guests`) + `#F36B45` circular search button | Dropdown popover from top-right Profile pill |
| **Tablet (`768px–1279px`)** | Sticky `72px` White (`#FFFFFF`) bar | Logo (left), Compact Search Pill (centre), Ask Me icon/pill + Hamburger/Profile pill (right) | Compact Search Pill opening centered popover/modal | Slide-over drawer or dropdown popover |
| **Mobile Web (`<768px`)** | Sticky `60px` compact bar (`Where to?` search pill + optional filter icon; hidden/simplified on checkout & subpages) | **Fixed 5-tab Bottom Bar** (`64px` + `env(safe-area-inset-bottom)`): `Explore` · `Ask Me` · `Wishlist` · `Trips` · `Profile` | Tapping top search pill opens full-screen search modal | Accessible via Tab 5 (`Profile`) |

---

## 3. Desktop & Tablet Header Specification

### 3.1 Guest / Public Header (`/(guest)`)

Left-to-right layout inside `max-w-[1360px] mx-auto px-6`:

1. **Left Zone:**
   - **TravelGo Wordmark & Emblem** (Primary Orange `#F36B45` mark + Deep Navy `#172B3A` wordmark). Clicking navigates to `/` (Landing) or `/explore` if already on `/`.
2. **Centre Zone:**
   - **Landing / Explore:** Primary Search Pill (`Where in India?` | `Check-in – Check-out` | `Guests` | `#F36B45` Search icon button). Collapses smoothly on scroll (`>80px`) into a compact `48px` pill (`Search stays & places in India`).
   - **Top-level Quick Links (when pill is compact or on subpages):** `Explore` (`/explore`), `Destinations` (`/destinations/goa` / directory), `Ask Me` (`/askme` with subtle sparkle badge in `#F36B45`).
3. **Right Zone:**
   - **Supply Entry Dropdown (`Partner with Us`):** Hover/click menu containing two clearly separated items:
     - `List a Property (Accommodation Partner)` → `/partner/onboarding`
     - `List Local Rentals (0% Initial Commission)` → `/vendor/onboarding`
   - **Wishlist Icon Button** (Desktop `>=1280px` quick access with saved count badge in `#F36B45`; navigates to `/wishlist`).
   - **Trips Link** (visible when authenticated; navigates to `/trips`).
   - **User / Account Menu Pill** (`#FFFFFF` pill with `#E5E9E8` border, hamburger icon + avatar/initials in `#172B3A`).

### 3.2 Authenticated User Menu Popover

Clicking the User Menu Pill opens a `260px` card (`#FFFFFF`, `16px` radius, subtle shadow):

- **Header Summary:** User display name + verified contact chip (e.g., `+91 98••••3210`).
- **Traveller Section:**
  - `Explore Stays & Destinations` (`/explore`)
  - `Ask Me AI Assistant` (`/askme`)
  - `Wishlist` (`/wishlist`)
  - `Trips & Bookings` (`/trips`)
  - `Profile & Preferences` (`/profile`)
- **Divider (`#E5E9E8`)**
- **Portal Switcher Section (role-dependent):**
  - If user has `PARTNER` role: `Switch to Accommodation Partner Portal` (`/partner`)
  - Else: `Become an Accommodation Partner` (`/partner/onboarding`)
  - If user has `VENDOR` role: `Switch to Local Vendor Portal` (`/vendor`)
  - Else: `List Local Rental Services (Free)` (`/vendor/onboarding`)
- **Divider (`#E5E9E8`)**
- **Utility & Auth:**
  - `Help & Support` (`/profile/support`)
  - `Log out` (clears session, stays on current public route or redirects to `/`)

### 3.3 Unauthenticated User Menu Popover

- `Sign up or Log in` (Primary `#F36B45` button or bold item → opens OTP Auth Modal using `POST /api/v1/auth/otp/request`)
- `Wishlist (Saved locally)` (`/wishlist`)
- `Ask Me AI` (`/askme`)
- `Become an Accommodation Partner` (`/partner/onboarding`)
- `List Local Rentals (Free · 0% Commission)` (`/vendor/onboarding`)
- `Help & Support` (`/profile/support`)

---

## 4. Mobile Web Bottom Navigation (`<768px`)

Fixed to bottom (`z-40`), `#FFFFFF` background, `1px` top border `#E5E9E8`, height `64px` + safe area bottom padding:

| Position | Label | Route | Icon | Active State (`#F36B45`) | Inactive State (`#172B3A` @ 65%) |
|---|---|---|---|---|---|
| **1** | **Explore** | `/explore` (also highlights on `/` and `/search`) | Compass / Search-Spark | Filled orange icon + `600` `#F36B45` label + `3px` top indicator bar | Outline icon + `500` label |
| **2** | **Ask Me** | `/askme` | Sparkles / Chat-Compass | Filled `#F36B45` icon + label | Outline icon + label |
| **3** | **Wishlist** | `/wishlist` | Heart | Filled `#F36B45` heart + label (+ count dot if items saved) | Outline heart + label |
| **4** | **Trips** | `/trips` | Suitcase / Ticket Pass | Filled `#F36B45` icon + label | Outline icon + label |
| **5** | **Profile** | `/profile` | User Circle | Filled `#F36B45` icon + label | Outline icon + label |

**Suppression Rules (Mobile Bottom Nav hidden to protect conversion & task focus):**
- Hidden on `/checkout/[holdId]` (replaced by sticky price + `Proceed to Pay` bar).
- Hidden on `/stays/[slug]` (replaced by sticky `₹X,XXX / night` + `Reserve` bar; user uses top-left Back arrow).
- Hidden inside multi-step onboarding wizards (`/partner/onboarding`, `/vendor/onboarding`).

---

## 5. Supply Portal Navigation (Partner vs Vendor)

### 5.1 Accommodation Partner Portal (`/partner/*`)

- **Top Bar (`#172B3A` Deep Navy accent strip or clean `#FFFFFF` bar with `Accommodation Partner` badge in `#F36B45`):**
  - Left: TravelGo logo + `Partner Portal` pill.
  - Centre/Left Tabs (Desktop) / Collapsible Drawer (Mobile/Tablet):
    1. `Overview` (`/partner`)
    2. `Properties & Rooms` (`/partner/properties`)
    3. `Calendar & Pricing` (`/partner/calendar`)
    4. `Bookings` (`/partner/bookings`)
    5. `Payouts & Settings` (`/partner/payouts`)
  - Right: `+ Add Property` CTA (`#F36B45`) + `Switch to Traveller View` link (`/explore`) + Profile menu.

### 5.2 Local Service Vendor Portal (`/vendor/*`)

- **Top Bar (clearly marked `Local Vendor Portal` + subtle `0% Initial Commission` launch pill):**
  - Left: TravelGo logo + `Local Vendor` badge.
  - Primary Tabs:
    1. `Overview` (`/vendor`)
    2. `My Services & Fleet` (`/vendor/services`)
    3. `Enquiries & Requests` (`/vendor/enquiries`)
    4. `Profile & Hubs` (`/vendor/profile`)
  - Right: `+ Add Service (Free)` CTA (`#F36B45`) + `Switch to Traveller View` link (`/explore`) + Profile menu.

---

## 6. Breadcrumbs & Subpage Navigation

- Shown on SEO/detail routes (`/destinations/[slug]`, `/stays/[slug]`, `/trips/[bookingRef]`, `/partner/properties/[id]`):
  - Example (Illustrative): `Home > Goa > North Goa > Anjuna > Casa Sol Boutique Villa`
  - Mobile `<768px`: Replaced by a compact `← Back` button preserving scroll position on `/search` or `/explore` when returning.

---

## 7. Footer Architecture

Rendered on public discovery pages (`/`, `/explore`, `/destinations/[slug]`, `/stays/[slug]`). Omitted on full-viewport split apps (`/search` desktop map view, `/askme` split workspace, `/checkout/*`).

- **Background:** Deep Navy `#172B3A` with `#FFFFFF` headings and `#E5E9E8` links, or Warm Cream `#F7F4EF` with `#172B3A` text (selected: **Deep Navy `#172B3A`** footer for strong Scapia-inspired editorial contrast at page end).
- **4-Column Desktop Grid (`>=1024px`) / 2-Column Tablet / Accordion Mobile (`<768px`):**
  1. **Explore India:** Goa, Jaipur, Udaipur, Manali, Indore, Curated Weekend Getaways, Ask Me AI Planner.
  2. **Stays & Local Rentals:** Verified Homestays, Heritage Havelis, Boutique Villas, Scooter & Bike Rentals (Local Vendors), Car Rentals.
  3. **Partner & Vendor:** List Your Property (Accommodation Partner), List Local Rental Services (Free · 0% Initial Commission), Host & Partner Guidelines, Commercial Vehicle Compliance.
  4. **Support & Legal:** Help Centre, Cancellation & Refund Policy, Privacy Policy, Terms of Service, Grievance Officer (India).
- **Bottom Bar:** `© 2026 Indian Travelgo. Stay. Explore. Ride. Discover.` · `Currency: INR (₹)` · `Language: English (IN)`.

---

## 8. Keyboard & Screen Reader Accessibility

- `Skip to main content` link as first focusable DOM element (`sr-only focus:not-sr-only`).
- Landmark regions: `<header role="banner">`, `<nav aria-label="Primary navigation">`, `<main id="main-content">`, `<footer role="contentinfo">`, and `<nav aria-label="Mobile bottom navigation">`.
- Popovers/drawers trap focus while open, close on `Escape`, and restore focus to the triggering button.
- Active route indicated with `aria-current="page"`.
