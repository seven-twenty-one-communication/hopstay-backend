# TravelGo Responsive Web Application — Architecture & Product Overview

**Platform Tagline:** Stay. Explore. Ride. Discover. All in One Place.  
**Target Stack:** Next.js (App Router) + TypeScript + Tailwind CSS (`apps/web`), sharing `@travellgo/design-tokens`  
**Status:** UX & Product Specification (Documentation Baseline)  
**Cross-References:**
- [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md)
- [Development Status & ADRs](../DEVELOPMENT-STATUS.md)
- [API Documentation](../03_api/API-DOCUMENTATION.md)
- [Navigation Architecture](./navigation.md)
- [Responsive Behaviour Matrix](./responsive-behaviour.md)

---

## 1. Executive Summary

The **TravelGo Responsive Web Application** delivers a full-featured, India-first travel discovery, accommodation booking, local rental discovery, and grounded AI trip-planning experience across desktop (`>=1280px`), tablet (`768px–1279px`), and mobile web (`<768px`) viewports.

It unifies two complementary experiences under one clean web architecture:
1. **Traveller Marketplace (`/(guest)`, `/(auth)`):** Destination guides, stay search with split list/map views, property details, server-verified booking & checkout, Ask Me AI concierge, wishlists, trip passes, and self-service profile/cancellations.
2. **Supply-Side Portals (Strictly Separated):**
   - **Accommodation Partner Portal (`/(partner)`):** Property onboarding, room/unit inventory, pricing/availability calendars, booking management, and payouts.
   - **Local Service Vendor Portal (`/(vendor)`):** Separate onboarding and management for scooters, bikes, cars, and local transport providers under TravelGo's **free initial onboarding/listing and 0% initial commission** launch policy.

---

## 2. Visual & UX Direction

TravelGo combines two proven UX paradigms while maintaining an unmistakable Indian travel identity (never copying third-party logos, assets, or financial products):

- **Marketplace Usability (Airbnb-inspired):** Content-first editorial layout, collapsing pill search bar, category strips, `4:3` rounded photo cards with heart wishlist controls, split desktop list/map discovery, sticky desktop booking rail, and clean filter drawers.
- **Visual Polish & Hierarchy (Scapia-inspired — UI/UX reference only):** Generous whitespace, crisp typography, smooth transitions, refined loading skeletons, high-contrast dark-navy digital travel passes (`#172B3A`), and transparent itemized price breakdowns. **Strictly UI/UX reference only — TravelGo does NOT include credit cards, reward coins, or co-branded financial products.**

### 2.1 Approved TravelGo Colour Palette

All web surfaces MUST adhere to the approved TravelGo palette:

| Role | Name | Hex | Primary Usage |
|---|---|---|---|
| **Primary Brand / CTA** | Primary Orange | `#F36B45` | Primary CTA buttons (`Search`, `Reserve`, `Pay`, `Ask Me`), active tab indicators, wishlist heart fill, primary badges |
| **Primary Ink / Dark Surface** | Deep Navy | `#172B3A` | Headings, primary body contrast, Scapia-style Digital Travel Pass cards, footer/hero dark accents |
| **Page Canvas** | Warm Cream | `#F7F4EF` | Primary editorial page background, subtle section bands |
| **Neutral Surface / Borders** | Soft Grey | `#E5E9E8` | Hairline borders (`1px`), skeleton loaders, subtle chip fills, input backgrounds, dividers |
| **Card & Modal Surface** | White | `#FFFFFF` | Listing cards, sticky booking card, search pill, modals, drawers, navigation bar |

> **Design Token Alignment Note:** Existing `packages/design-tokens` and legacy [UI-UX-DESIGN-SYSTEM.md](../06_ui_ux/UI-UX-DESIGN-SYSTEM.md) reference earlier hex values (`#BC654A` terracotta and `#19382F` forest ink). Migrating `@travellgo/design-tokens` to `#F36B45` (Primary Orange), `#172B3A` (Deep Navy), `#F7F4EF` (Warm Cream), `#E5E9E8` (Soft Grey), and `#FFFFFF` (White) is an approved palette alignment task prior to UI implementation.

### 2.2 Typography & Numerals

- **Display / Headings:** `Plus Jakarta Sans` (Weights `600`, `700`; tight letter-spacing `-0.02em`).
- **Body / UI / Pricing:** `Inter` with `font-variant-numeric: tabular-nums` so Indian Rupee (`₹`) amounts (e.g., `₹4,250`, `₹1,12,800`) align cleanly across price tables and calendars.
- **Currency Formatting:** Indian numbering system (`en-IN`, e.g., `₹1,25,000`) computed from backend `BIGINT` paise values (`100 paise = ₹1`).

---

## 3. Non-Negotiable Product, Legal & Technical Guardrails

Every web screen specification in `docs/web/` enforces the following rules:

1. **No Mandatory KYC for Ordinary Travellers:** Traveller registration and booking MUST NOT require Aadhaar, PAN, selfie, or identity-document upload. Only verified phone or email OTP (plus consent checkboxes) is required. Payout/tax/compliance verification is handled separately only for Accommodation Partners and commercial operators where legally applicable.
2. **Backend-Confirmed Bookings Only:** The web frontend MUST NEVER render a "Booking Confirmed" state from client-side payment widget callbacks alone. Checkout must transition through a verification/reconciliation state and render confirmation only after the backend confirms `CONFIRMED` booking status and reconciled payment state.
3. **Zero Paid Google Places Search in MVP:** Autocomplete, destination pages, nearby attractions, and map markers MUST come exclusively from TravelGo's internal PostgreSQL/PostGIS catalog (`loc_`, `prop_`, `veh_`). Web maps render via a display-only map adapter (Leaflet + licensed/OSM-compatible tiles) plotting backend-returned coordinates only.
4. **Grounded Ask Me AI:** Ask Me queries TravelGo's backend data only. It MUST NOT invent prices, availability, ratings, or booking confirmations, MUST visually separate **Verified TravelGo Inventory** (linking to canonical records) from **AI Suggestions**, and MUST ask clarifying questions when user intent is ambiguous.
5. **Separate Partner vs Local Vendor Flows & Commercial Terms:**
   - **Accommodation Partner (`partner-portal.md`):** Primary revenue vertical. Exact accommodation commission rate is **STILL TO BE FINALIZED** (previously proposed at `8%`, labelled as proposed/open across all partner UI copy).
   - **Local Service Vendor (`vendor-portal.md`):** Scooters, bikes, cars, and local transport. Initial onboarding and listing are **FREE with 0% initial commission** (explicitly communicated as an initial launch policy, not a permanent contractual lock-in).
6. **API Contract Honesty:** Already-scaffolded Phase 1 OTP endpoints (`POST /api/v1/auth/otp/request`, `POST /api/v1/auth/otp/verify`) are noted as scaffolded. All other REST/SSE contracts referenced in web specs are explicitly labelled **"Proposed API Contract (Not Yet Implemented)"**.

---

## 4. Web Route Architecture (`apps/web`)

| Route Group | Key Routes | Access | Specification |
|---|---|---|---|
| **Navigation Shell** | Global Header, Footer, Mobile Bottom Nav, Portals Nav | Public + Auth | [navigation.md](./navigation.md) |
| **Public Discovery** | `/` | Public | [landing-page.md](./landing-page.md) |
| **Explore Feed** | `/explore` | Public / Auth | [explore-page.md](./explore-page.md) |
| **Destinations** | `/destinations/[slug]` (e.g., `/destinations/goa`) | Public (SEO) | [destination-pages.md](./destination-pages.md) |
| **Search & Map** | `/search` | Public | [search-results.md](./search-results.md) |
| **Property Detail** | `/stays/[slug]` | Public (SEO) | [property-details.md](./property-details.md) |
| **Checkout** | `/checkout/[holdId]` | Auth Required | [booking-and-checkout.md](./booking-and-checkout.md) |
| **Ask Me AI** | `/askme` | Public (rate-limited) / Auth | [ask-me.md](./ask-me.md) |
| **Wishlist** | `/wishlist` | Public (local) / Auth (synced) | [wishlist.md](./wishlist.md) |
| **Trips & Refunds** | `/trips`, `/trips/[bookingRef]` | Auth Required | [trips.md](./trips.md) |
| **Profile & Support** | `/profile`, `/profile/notifications`, `/profile/support` | Auth Required | [profile.md](./profile.md) |
| **Partner Portal** | `/partner`, `/partner/onboarding`, `/partner/properties/*`, `/partner/bookings` | Auth + Partner Role | [partner-portal.md](./partner-portal.md) |
| **Vendor Portal** | `/vendor`, `/vendor/onboarding`, `/vendor/services/*`, `/vendor/enquiries` | Auth + Vendor Role | [vendor-portal.md](./vendor-portal.md) |
| **Responsive Rules** | Breakpoints, Grids, Component Adaptation | Cross-App | [responsive-behaviour.md](./responsive-behaviour.md) |

---

## 5. Responsive Breakpoint Summary

- **Desktop (`>=1280px`):** Max container `1360px`, 12-column grid, full header with inline search pill, 60/40 split list/map on `/search`, sticky right booking rail on `/stays/[slug]`, side-by-side chat + grounded cards/map on `/askme`.
- **Tablet (`768px–1279px`):** 8-column grid, condensed header, 2-column listing grids, toggleable or drawer map, bottom/inline booking summary.
- **Mobile Web (`<768px`):** 4-column grid, compact top search pill, **fixed 5-tab bottom navigation in exact order (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`)**, bottom sheets for filters/date pickers, sticky bottom CTA bar on property details.

For full pixel, typography, and interaction adaptation rules, see [responsive-behaviour.md](./responsive-behaviour.md).
