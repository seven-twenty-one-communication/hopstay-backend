# Indian Travelgo (TravelGo) — Product Vision

**Document Status:** Approved Product Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) · [Business Model](./business-model.md) · [MVP Scope](./mvp-scope.md) · [December 2026 Execution Plan](../04_phases/DECEMBER-2026-EXECUTION-PLAN.md)

---

## 1. Vision Statement

**Indian Travelgo (TravelGo)** is an India-first travel discovery, accommodation booking, and local mobility marketplace built to take travellers seamlessly from destination inspiration to a verified stay, trusted local rides, and grounded trip planning — all inside one cohesive, transparent platform.

> **Tagline:** *Stay. Explore. Ride. Discover. All in One Place.*

---

## 2. Problem Statement

Travellers exploring Indian leisure and heritage destinations (such as Goa, Jaipur, Udaipur, Manali, and Indore) routinely face fragmented, untrustworthy workflows:

1. **Fragmented Planning & Discovery:** Travellers bounce between generic search engines, unverified blog lists, map apps, and multiple OTAs just to answer *"Where should I stay, what is nearby, and how do I get around?"*
2. **Pricing Opacity & Booking Anxiety:** Surprise taxes, unclear cancellation rules, and unconfirmed booking states erode trust — especially for boutique homestays, heritage havelis, and regional resorts.
3. **Unregulated Local Mobility:** Tourists in Goa, Manali, or Udaipur often rent scooters or cars through informal street stalls with white private plates (illegal under India's Motor Vehicles Act, 1988), zero documented condition inspection, and opaque security-deposit disputes.
4. **Generic AI Hallucinations:** Consumer chatbots invent non-existent hotels, stale prices, fake opening hours, and unreachable availability, forcing travellers to verify everything manually anyway.
5. **High Location-API Overhead for Startups:** Conventional travel apps rely heavily on paid third-party Places Search / Autocomplete APIs that inflate unit economics before product-market fit.

---

## 3. Strategic Pillars

| Pillar | Core Commitment | How TravelGo Delivers |
|---|---|---|
| **1. Verified Stays First** | Accommodation is the core revenue engine and primary launch wedge. | Curated Indian stay categories (villas, homestays, heritage havelis, boutique resorts, hostels), server-verified availability, atomic concurrency locking, transparent INR (`₹`) pricing with GST breakdown, and backend-confirmed Digital Travel Passes. |
| **2. Zero-Cost Internal Location Intelligence** | Own our Indian geography rather than renting it per keystroke. | PostgreSQL + PostGIS + `pg_trgm` curated destination, landmark, beach, monument, and listing database. **Zero paid Google Places Search APIs in MVP**; maps are display-only (Leaflet on Web, native Google Maps SDK display bindings on Mobile). |
| **3. Grounded "Ask Me" AI Concierge** | AI that assists without inventing facts. | *Ask Me* resolves user intent against TravelGo's own backend catalog, returns structured renderable cards linking to canonical TravelGo records, asks clarifying questions when needed, and explicitly separates verified platform inventory from curated/AI suggestions. |
| **4. Compliant Local Mobility Ecosystem** | Safe, documented local rentals integrated into the trip journey. | Dedicated onboarding for local rental vendors (scooters, bikes, cars, local transport) separated from accommodation partners, prioritizing legal commercial compliance (yellow-on-black plates where applicable) and OTP/photo handover transparency. |
| **5. Frictionless Indian Traveller Onboarding** | Trust without unnecessary friction. | Ordinary travellers register and book via lightweight Email/Phone OTP — **no mandatory Aadhaar, PAN, selfie, or identity-document KYC for ordinary traveller registration**. |

---

## 4. Visual Identity & Experience Direction

TravelGo combines **Airbnb's marketplace usability** with **Scapia's premium mobile-first visual polish** while preserving TravelGo's distinct Indian hospitality identity:

- **Airbnb Reference (Marketplace Usability):** Collapsing search pill, horizontal category rails, crisp listing cards with rating/price hierarchy, split list-and-map exploration, structured property detail galleries, transparent price breakdowns, Wishlists, and Trips management.
- **Scapia Reference (Mobile-First Polish Only):** Refined typography, generous breathing room, smooth micro-interactions, clean loading skeletons, and tactile Digital Travel Passes inside Trips. **Strictly UI/UX polish only — TravelGo NEVER includes Scapia credit cards, reward coins, or fintech/credit products.**
- **Approved TravelGo Colour Palette:**
  - Primary Orange: `#F36B45`
  - Deep Navy: `#172B3A`
  - Warm Cream: `#F7F4EF`
  - Soft Grey: `#E5E9E8`
  - White: `#FFFFFF`
  - *(Note: Existing `packages/design-tokens` uses `#BC654A` / `#19382F`; aligning tokens to `#F36B45` / `#172B3A` is tracked in [Open Decisions](../implementation/open-decisions.md).)*
- **Mobile Primary Navigation (Exact 5-Tab Order):**
  1. `Explore`
  2. `Ask Me`
  3. `Wishlist`
  4. `Trips`
  5. `Profile`

---

## 5. Target Geography & Illustrative Launch Corridors

TravelGo's database schema is national-capable across all Indian states and union territories (`loc_` PostGIS schema). Launch rollout prioritizes high-intent leisure and weekend corridors *(subject to final supply selection in [Open Decisions](../implementation/open-decisions.md))*:

- **Coastal & Leisure (Illustrative):** North & South Goa (Calangute, Anjuna, Palolem)
- **Heritage & Royal Circuits (Illustrative):** Jaipur & Udaipur, Rajasthan
- **Mountain & Adventure (Illustrative):** Manali & Old Manali, Himachal Pradesh
- **Emerging Tier-2 Urban/Weekend Hub (Illustrative):** Indore & Mandu/Maheshwar corridor, Madhya Pradesh

---

## 6. Product Success Principles (Non-Negotiable Guardrails)

1. **Backend Truth Over Optimistic UI:** Never display "Booking Confirmed" until the backend confirms both inventory lock and verified payment webhook/order reconciliation.
2. **Factual Grounding:** Never display fabricated prices, availability, ratings, or unverified travel times.
3. **Separation of Supply Workflows:** Accommodation Partners (Hosts) and Local Rental Vendors have completely separate onboarding, verification, inventory, and operational flows.
4. **Modular Monolith Discipline:** Shared backend REST contracts serve both Next.js Web (`apps/web`) and React Native Mobile (`apps/mobile`) from a single Java 21 / Spring Boot 3.4 modular monolith (`backend/`).
