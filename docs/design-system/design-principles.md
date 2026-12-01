# TravelGo Design Principles

**Scope:** Mobile App (`apps/mobile` — React Native / Expo) & Web App (`apps/web` — Next.js App Router + Tailwind CSS)  
**Shared Tokens Target:** `packages/design-tokens/src/index.ts` (`@travellgo/design-tokens`)  
**Status:** Authoritative Design System Specification (Documentation Only — token alignment in `packages/design-tokens` tracked separately)

---

## 1. Core Philosophy: Airbnb Usability × Scapia Visual Polish × Indian Soul

TravelGo (**Indian Travelgo**) is an India-focused travel discovery, accommodation booking, and local mobility marketplace. Our design system synthesizes two proven UX benchmarks while establishing a distinct Indian hospitality identity:

| Benchmark | What We Adopt | What We Explicitly Exclude |
|---|---|---|
| **Airbnb** | Marketplace clarity, collapsing Search Pill, horizontal category icon rail, `4:3` photo listing cards, split list + map discovery, clear itemized INR (`₹`) price breakdown, intuitive Wishlist & Trips management, 5-tab mobile bottom navigation. | Copying Airbnb branding, logos, illustrations, or Rausch coral (`#FF385C`). |
| **Scapia** | Premium mobile-first editorial polish, confident typographic hierarchy, generous breathing room, crisp Deep Navy (`#172B3A`) dark contrast cards (e.g., Digital Trip Passes), smooth bottom-sheet progressive disclosure, refined loading skeletons, tactile micro-interactions. | **Strictly UI/UX polish only.** Zero credit cards, zero reward coins, zero BNPL/fintech/banking products, and zero copied Scapia assets. |
| **TravelGo Indian Identity** | Warm Cream (`#F7F4EF`) canvas evoking Indian sandstone and linen, vibrant Primary Orange (`#F36B45`) CTAs evoking marigold and terracotta warmth, Deep Navy (`#172B3A`) anchors, Indian currency formatting (`₹1,24,500` with `tabular-nums`), and local travel realities (Goa, Jaipur, Udaipur, Manali, Indore; commercial yellow-plate vehicle trust signals; transparent taxes). | Cluttered OTA banners, flashing countdown timers, dark-pattern urgency badges ("Only 1 room left!"), or unverified claims. |

---

## 2. The Seven Design Principles

### 1. Warmth Without Clutter
Indian OTAs often overwhelm travellers with popups, coupon wheels, and dense tables. TravelGo uses Warm Cream (`#F7F4EF`) and crisp White (`#FFFFFF`) surfaces with deliberate negative space (8pt grid) so photography and verified listing details breathe. Every element on a screen must justify its presence.

### 2. Trust Through Radical Honesty
Travellers in India frequently encounter hidden taxes, surprise cleaning fees, or illegal private-plate rentals. TravelGo surfaces **all-inclusive price clarity** early, distinguishes **verified TravelGo inventory** from **AI Ask Me suggestions**, and **never displays booking success until the backend confirms the reservation**.
- **Rule:** Never fabricate prices, availability, ratings, or confirmation states on the client.
- **Rule:** Ordinary traveller registration requires **no mandatory Aadhaar, PAN, selfie, or government-ID KYC**; friction stays low until legally required by a specific regulated step (e.g., driving-licence verification at vehicle handover or host payout compliance).

### 3. Thumb-First & Cross-Platform Parity
Over 80% of Indian travel discovery happens on mobile devices, often on patchy 4G/5G connections while commuting.
- Primary mobile actions live inside the lower thumb zone (5-tab Bottom Navigation: **Explore · Ask Me · Wishlist · Trips · Profile**, plus bottom-sheet filters and sticky bottom booking bars).
- Desktop and tablet experiences (`apps/web`) preserve complete functional parity using responsive multi-column grids, sticky booking rails, and split-screen list/map layouts.

### 4. Visual Hierarchy That Guides Decisions
On every discovery or detail screen, the user's eye should move in a predictable 3-step rhythm:
1. **Visual & Place** (high-resolution `4:3` listing photo, city/locality)
2. **Trust & Fit** (verified badge, rating, key capacity/fuel/stay attribute)
3. **Price & Action** (`₹` nightly/daily tariff in `tabular-nums` + Primary Orange `#F36B45` CTA)

### 5. Grounded, Helpful Intelligence (Ask Me)
The **Ask Me** AI concierge is a core tab—not a hidden chatbot widget. Its interface renders structured, tappable TravelGo cards (destinations, verified stays, verified local rental vendors) alongside conversational guidance.
- Ask Me asks clarifying questions when intent is ambiguous (dates, budget, group size, destination).
- Verified TravelGo inventory cards are visually badged and linked directly to canonical TravelGo records; general destination suggestions are clearly labelled as AI itinerary ideas.

### 6. Cost-Smart, Resilient Engineering-Aware UX
Our UX explicitly supports TravelGo's zero-cost location architecture:
- Autocomplete and destination discovery query TravelGo's curated internal destination database (no paid Google Places Search API calls in MVP).
- Maps render display tiles/SDKs populated exclusively with TravelGo-owned coordinates and markers.
- Progressive image loading, skeleton loaders, and graceful offline/slow-network states ensure reliability across Tier-1, Tier-2, and Tier-3 Indian cities (e.g., Indore, Udaipur, Manali).

### 7. Inclusive by Default (WCAG 2.1 AA)
High-contrast typography (`#172B3A` on `#FFFFFF` / `#F7F4EF`), minimum `44px × 44px` (`48dp` recommended on Android/RN) touch targets, full screen-reader semantics, reduced-motion respect, and Indian-English plain language make TravelGo usable for first-time smartphone travellers and seasoned explorers alike.

---

## 3. Navigation & Information Architecture Alignment

### Mobile Bottom Navigation (Strict Order)
All primary traveller flows on mobile anchor to these exact 5 tabs:
1. **Explore** — Discovery home, Search Pill, destination carousels, category filters, Stays & Local Rentals feeds, map toggle.
2. **Ask Me** — Grounded AI trip planner & conversational discovery returning structured TravelGo cards.
3. **Wishlist** — Saved stays, local rental vendors, and curated destinations.
4. **Trips** — Upcoming, active, and past confirmed bookings, digital trip passes, and handover details.
5. **Profile** — Account settings, traveller preferences, saved contact details, help/support, and separate Partner/Vendor Portal entry points.

### Two Distinct Partner Onboarding Journeys
Design flows must keep **Accommodation Partners** (hotels, homestays, villas, hostels, heritage stays) and **Local Rental Vendors** (scooters, bikes, cars, local transport) **strictly separated**:
- **Accommodation Partners:** Primary revenue pillar (commission rate is currently **proposed / open — to be finalized**, previously proposed at 8%; UI must pull fee/commission labels dynamically from config rather than hardcoding an unfinalized rate).
- **Local Rental Vendors:** Initial onboarding and listing are **free with 0% initial commission** (explicitly communicated as an introductory launch policy, not a permanent guarantee).

---

## 4. Cross-References

- [Brand Guidelines](./brand-guidelines.md)
- [Colour System](./colour-system.md)
- [Typography](./typography.md)
- [Spacing and Layout](./spacing-and-layout.md)
- [Components Library](./components.md)
- [Existing Legacy UI/UX Overview](../06_ui_ux/UI-UX-DESIGN-SYSTEM.md) *(note: supersedes legacy `#BC654A`/`#19382F` palette & legacy tab order with `#F36B45`/`#172B3A` and `Explore · Ask Me · Wishlist · Trips · Profile`)*
