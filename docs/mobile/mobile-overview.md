# Hopstay Mobile Application — Architecture & Design Overview

> **Document Scope:** Master overview for the Hopstay consumer mobile application (`apps/mobile`, React Native / Expo). Existing HopStay package names, API paths, and backend identifiers remain unchanged.
> **UI/UX Direction:** Implement the supplied Hopstay Stitch designs, using marketplace discovery clarity (search, listing cards, price transparency, wishlist, trips) and mobile-first visual polish. Do not copy third-party assets or add unrelated financial products. Hopstay is the approved mobile brand; web and backend branding are out of scope.
> **Related Docs:** [Navigation Architecture](./navigation.md) · [Design System](../06_ui_ux/UI-UX-DESIGN-SYSTEM.md) · [Development Status](../DEVELOPMENT-STATUS.md) · [Product & MVP](../00_PRODUCT_AND_MVP.md)

---

## 1. Product Vision & Core Capabilities

HopStay ("Stay. Explore. Ride. Discover. All in One Place.") is an India-first travel discovery and accommodation booking marketplace built for domestic and inbound travellers exploring cities, beaches, hills, and heritage circuits (such as Goa, Jaipur, Udaipur, Manali, and Indore).

### Core Consumer Pillars
1. **Verified Indian Stays (Primary Revenue Pillar):** Homestays, boutique villas, heritage havelis, eco-cottages, houseboats, and hotels across India with transparent INR (`₹`) pricing and clear GST breakdown. *(Exact platform commission rate is still to be finalized; earlier drafts proposed 8% as an open working figure.)*
2. **Ask Me AI Travel Concierge (Dedicated Tab 2):** Conversational trip planning grounded exclusively in existing verified marketplace inventory and curated destination records — never hallucinating prices, availability, ratings, or booking confirmations.
3. **Curated Destination & Local Services Discovery:** Destination guides and nearby local service vendors (scooters, bikes, cars, and local transport) listed at **0% initial commission and free initial onboarding** *(initial launch policy, subject to future commercial review)* — powered by existing internal PostGIS/curated data with **zero paid Google Places Search API calls** in MVP.
4. **Frictionless Indian Onboarding:** Passwordless phone OTP (`+91`) and email OTP authentication with **no mandatory Aadhaar, PAN, selfie, or identity-document KYC** for ordinary travellers.

---

## 2. Approved Brand Colour Palette & Visual Tokens

All mobile screens follow the approved Hopstay Stitch palette:

| Token Name | Hex | Role in Mobile UI |
|---|---|---|
| **Primary Terracotta** | `#A6331B` | Primary CTAs, active tab icon/label, and brand presence |
| **Secondary Pine** | `#2C694E` | Rental and verified-state accents |
| **Tertiary Teal** | `#00647D` | Ask Me and route callouts |
| **Warm Alabaster** | `#FBF9F6` | App canvas and warm surface hierarchy |
| **Outline Variant** | `#E0BFB9` | Hairline borders and input outlines |
| **White** | `#FFFFFF` | Elevated cards, bottom tab bar surface, search pill, modal sheets, sticky booking footer |

### Semantic Supporting States
- **Success Green:** `#2C694E` (verified badges and backend-confirmed states)
- **Warning Amber:** `#C87A19` (pending confirmation, low inventory "Only 1 room left", OTP timer warning)
- **Error Crimson:** `#BA1A1A` (validation errors and booking conflicts)

> **Design Token Alignment Note:** The mobile app maps Hopstay Stitch tokens in `apps/mobile/src/theme/stitch.ts`. Shared `packages/design-tokens` remain unchanged for other applications.

---

## 3. Mobile Information Architecture & 16-Doc Map

The mobile application uses a **5-tab bottom navigation bar** plus focused modal/stack flows:

| Tab # | Tab Name | Primary Screen Spec | Purpose |
|---|---|---|---|
| **1** | **Explore** | [`explore-screen.md`](./explore-screen.md) | Curated stays, categories, destination guides, search trigger |
| **2** | **Ask Me** | [`ask-me.md`](./ask-me.md) | Grounded AI travel concierge, itineraries, verified inventory cards |
| **3** | **Wishlist** | [`wishlist.md`](./wishlist.md) | Saved stays and local rental/transport bookmarks |
| **4** | **Trips** | [`trips.md`](./trips.md) | Upcoming, completed, and cancelled bookings + check-in details |
| **5** | **Profile** | [`profile-and-settings.md`](./profile-and-settings.md) | Traveller profile, settings, notifications, support, legal, partner entry |

### Complete Mobile Specification Index
1. `mobile-overview.md` *(this document)* — Architecture, palette, offline/performance budgets, cross-cutting rules
2. [`navigation.md`](./navigation.md) — Tab bar, stack hierarchy, deep linking, auth gating
3. [`authentication.md`](./authentication.md) — Splash, Welcome, Onboarding, Phone/Email OTP, session & logout
4. [`explore-screen.md`](./explore-screen.md) — Home feed, search pill, categories, curated collections
5. [`search-and-discovery.md`](./search-and-discovery.md) — Destination autocomplete (internal DB), date range & guest picker
6. [`search-results.md`](./search-results.md) — Filter sheet, sorting, map/list toggle, pagination, empty states
7. [`property-details.md`](./property-details.md) — Gallery, host info, room selection, amenities, policies, reviews
8. [`booking-flow.md`](./booking-flow.md) — Dates/guests/rooms, guest contact, INR price & GST breakdown, pre-checkout lock
9. [`payment-flow.md`](./payment-flow.md) — Payment methods (UPI/Cards/Netbanking), processing, confirmation, failure, refunds
10. [`wishlist.md`](./wishlist.md) — Saved properties & local services, collections, availability status
11. [`trips.md`](./trips.md) — Trips tabs, booking detail view, check-in pass, cancellation flow
12. [`ask-me.md`](./ask-me.md) — Conversational AI concierge, prompt chips, grounded cards, itineraries
13. [`local-services.md`](./local-services.md) — Nearby scooters, bikes, cars & local transport vendors (0% initial commission)
14. [`profile-and-settings.md`](./profile-and-settings.md) — Account details, currency/language display, legal, partner CTA
15. [`notifications.md`](./notifications.md) — In-app notification inbox, push preferences, transactional alerts
16. [`support.md`](./support.md) — Help centre, booking-linked issue reporting, escalation & grievance officer

---

## 4. Non-Negotiable Product, Legal & UX Guardrails

1. **No Mandatory Traveller KYC:** Travellers register and book using verified phone/email OTP and basic contact details (`Full Name`, `Phone`, `Email`). Never require Aadhaar, PAN, passport upload, or selfie verification for ordinary travellers. *(If a commercial vehicle vendor later requires driving-licence verification at physical vehicle handover or legal checkout, that is scoped strictly to the vehicle handover policy, never general app signup.)*
2. **Backend-Confirmed Booking Truth:** Never render a "Booking Confirmed" screen optimistically. The mobile UI must show a pending/verifying state until the backend booking and payment ledger return `CONFIRMED`.
3. **Zero Google Places Search APIs in MVP:** Autocomplete, city guides, landmarks, and nearby local services come strictly from HopStay's own curated PostgreSQL + PostGIS database. Visual map SDK tiles (display only) may render pins returned by HopStay APIs.
4. **Monetary Precision & INR Formatting:** Backend APIs transmit amounts in **paise** (`BIGINT`). Mobile formatters convert paise to Indian numbering (`₹1,24,500`, `₹4,200`) using `en-IN` locale formatting.
5. **Grounded Ask Me Responses:** Every price, rating, and availability status shown inside Ask Me must come from a live HopStay inventory reference or be clearly labelled as an **"AI Travel Suggestion (Unverified / Estimated)"** distinct from **"Verified HopStay Stay"**.
6. **Accurate API Status Labelling:** The current mobile build uses the implemented authentication, destination, stay, ride, wishlist, booking-summary/reservation, and Ask Me endpoints. Payment processing and several advanced flows described in the specifications remain unimplemented; do not treat proposed contracts as live APIs.

---

## 5. Cross-Cutting Mobile Technical & UX Standards

- **Target Platforms:** iOS 15+ and Android 10+ (API 29+) via React Native / Expo, plus responsive tablet support.
- **Typography Scale:**
  - Display / Hero: `24–28sp`, Bold (`700`), Deep Navy `#172B3A`
  - Screen Title: `20sp`, SemiBold (`600`), Deep Navy `#172B3A`
  - Section Heading: `17sp`, SemiBold (`600`), Deep Navy `#172B3A`
  - Card Title: `15–16sp`, SemiBold (`600`), Deep Navy `#172B3A`
  - Body / Metadata: `14sp` / `12–13sp`, Regular (`400`) / Medium (`500`)
- **Spacing & Radii:** `4px` grid (`8, 12, 16, 20, 24px`); cards `16px` radius, search pill `28px` radius, primary buttons `12px` radius (`48px` minimum height).
- **Touch Targets:** Minimum `44 × 44 pt` (`48 × 48 dp` Android) for all interactive controls.
- **Offline & Low-Bandwidth Resilience (Tier-2/3 India):**
  - Cache last-viewed Trips & active booking passes locally (encrypted secure storage / SQLite) so travellers can open check-in codes and host contact numbers in low-network zones (e.g., Manali, North Goa beaches).
  - Progressive image loading (`blurhash` placeholders on `#E5E9E8` cards) with adaptive WebP sizing.
- **Performance Budgets:**
  - Cold start to Explore interactive shell: `< 2.0s` on mid-range Android devices.
  - Skeleton shimmer displayed within `100ms` of navigation; never block screen transitions on full payload arrival.
