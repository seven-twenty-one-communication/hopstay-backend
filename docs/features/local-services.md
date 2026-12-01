# Feature Specification: Local Services Discovery (Scooters, Bikes, Cars & Local Transport)

**Feature ID:** `FEAT-09`  
**Status:** Proposed / Phase 09 Planning Baseline (Follows Stay MVP Core or Co-Discovery Hub)  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** `Explore` tab (`Local Rentals & Transport` category / Destination Guide -> `Nearby Local Vendors`), `Ask Me` tab (Recommended Rental Hubs), `Wishlist` tab (Saved Local Vendors)  
**Related Docs:** [Vehicle Rental System](../01_architecture/VEHICLE-RENTAL-SYSTEM.md) | [Phase 09 Vehicle Marketplace](../04_phases/phase-09-vehicle-marketplace.md) | [Vendor Onboarding](vendor-onboarding.md)

---

## 1. Feature Overview & Business Rules

Local Services connects travellers exploring Indian destinations (such as Goa, Manali, Udaipur, Jaipur, or Indore *(Illustrative)*) with verified local mobility and transport vendors offering **scooters, motorcycles/bikes, rental cars, and local transport services** (e.g., local sightseeing cabs, station/airport transfers, group tempo travellers).

### Mandatory Commercial, Fee & Legal Rules
1. **Free Initial Onboarding & 0% Initial Commission (Non-Permanent Launch Policy):**
   - Local service vendors enjoy **FREE initial onboarding and listing** and **0% initial platform commission** to rapidly build trusted local mobility density across Indian tourist hubs.
   - **Important Policy Caveat:** This `0%` commission and free listing rule is an **initial launch decision, NOT a permanent commitment**. Platform fee rules are admin-configurable and versioned for future policy revisions with prior vendor notice.
2. **Separate Domain & Onboarding Flow:** Local service vendors onboard through a dedicated [Vendor Onboarding](vendor-onboarding.md) workflow (`ROLE_VENDOR`), completely separate from Accommodation Partner Onboarding ([Partner Onboarding](partner-onboarding.md)).
3. **Self-Drive vs. Chauffeur-Driven / Local Transport Distinction:**
   - Listings MUST clearly tag service mode: `SELF_DRIVE_SCOOTER`, `SELF_DRIVE_BIKE`, `SELF_DRIVE_CAR`, or `CHAUFFEUR_LOCAL_TRANSPORT`.
   - For self-drive rentals in India, only legally eligible commercial-plated vehicles (yellow-on-black commercial plates under *Rent a Cab 1989* / *Rent a Motorcycle 1997* where applicable) pass vendor verification. Private white-plate P2P rentals are prohibited.
4. **Traveller Privacy Boundary:** Ordinary traveller registration NEVER asks for Aadhaar/PAN/selfie. A valid **Driving Licence** check applies **only** if a traveller books/picks up a self-drive vehicle (at pickup/handover or scoped pickup check), never for general browsing or chauffeur-driven transport.
5. **Zero Google Places API:** Rental hubs and straight-line proximity (`~0.8 km from Calangute Beach — Illustrative`) are served exclusively from TravelGo's PostGIS `loc_` & `veh_` database.

---

## 2. Visual & UX Direction

- **Explore Integration & Dedicated Local Services Drawer:**
  - Category chips: `All Local Services`, `Scooters`, `Bikes`, `Self-Drive Cars`, `Local Transport`.
  - **Vendor & Vehicle Card:** Clean `#FFFFFF` card on `#F7F4EF` canvas showing vehicle/service photo, service mode badge (`Self-Drive` in `#172B3A` or `With Driver` in `#F36B45`), daily/trip tariff in INR (`₹450/day` for Activa scooter in Goa *(Illustrative)*, `₹1,800/day` for Royal Enfield Himalayan in Manali *(Illustrative)*), pickup locality & straight-line distance, security deposit terms (`₹2,000 refundable deposit at pickup` — clearly disclosed upfront), and verified vendor badge.
- **Vendor Detail Screen:** Fleet availability/catalog, pickup hub map pin (Leaflet/Native SDK), clear rental terms (helmet inclusion, km limits, fuel policy, timing, upfront deposit disclosure), and `Request Rental / Connect with Vendor` or `Reserve` CTA (depending on phased booking vs. discovery lead/reservation rollout).

---

## 3. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Traveller browses Destination Guide or taps 'Local Rentals & Transport' on Explore"] --> B["Select Service Category: Scooters, Bikes, Cars, or Local Transport + City/Locality (e.g., North Goa)"]
    B --> C["GET /api/v1/local-services/search?locationSlug=...&category=..."]
    C --> D{"Internal PostGIS & Approved Vendor Query"}
    D -- "Network / Server Error" --> D1["Show Error State with Retry Button"]
    D -- "0 Verified Vendors in Selected Locality" --> D2["Show Empty State ('No verified local vendors in this area yet') + Expand Radius (15km -> 30km) or Ask Me fallback"]
    D2 --> E["User taps Expand Radius or switches Category"]
    E --> C
    D -- "Verified Vendors Found" --> F["Display Local Service Cards with INR Rate, Service Mode (Self-Drive vs Driver), Deposit & Straight-Line Distance"]

    F --> G{"Traveller Action"}
    G -- "Filter by Category / Price ₹ / Fuel or Transmission / Instant Pickup" --> C
    G -- "Switch to Map View" --> H["Render Vendor Pickup Hub Pins on TravelGo Map (Zero Places API)"]
    G -- "Tap Vendor / Vehicle Card" --> I["GET /api/v1/local-services/vendors/{vendorId}"]
    I --> J["View Verified Fleet, Terms (Commercial Plate Verified, Helmet/Fuel/Km Rules), Deposit & Reviews"]
    J --> K{"Traveller Proceeds (Booking or Inquiry depending on release phase)"}
    K -- "Self-Drive Selected" --> L["Display Scoped Reminder: Physical Driving Licence required at vendor pickup"]
    K -- "Chauffeur / Local Transport Selected" --> M["Proceed without Driving Licence requirement"]
    L --> N["Confirm Request / Hold -> Tracked under Trips Tab"]
    M --> N
```

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/local-services/search`** — *Proposed API Contract (Not Yet Implemented)*
   - Query params: `locationSlug` or `lat/lng/radiusKm`, `category` (`SCOOTER`, `BIKE`, `CAR`, `LOCAL_TRANSPORT`), `serviceMode` (`SELF_DRIVE`, `WITH_DRIVER`), `minPricePaise`, `maxPricePaise`, `page`, `size`.
   - Returns approved, non-suspended vendor listings with transparent `dailyRatePaise` or `baseFarePaise`, `securityDepositPaise`, and `straightLineDistanceKm`.
2. **`GET /api/v1/local-services/vendors/{vendorId}`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns vendor profile, pickup hub coordinates, fleet items, inclusion/exclusion rules, deposit policy, and verified rider reviews.
3. **`POST /api/v1/local-services/bookings` (Post-Stay-MVP)** — *Proposed API Contract (Not Yet Implemented)*
   - Creates a scoped local service booking/request record linked to `Trips` with `0%` initial platform commission reflected in the policy snapshot.

---

## 5. Acceptance Criteria

1. Travellers can filter local services distinctly across **Scooters, Bikes, Cars, and Local Transport** within any curated TravelGo city or radius.
2. Every self-drive listing clearly distinguishes itself from chauffeur-driven local transport and displays upfront deposit, fuel, and helmet/km terms before confirmation.
3. Only admin-verified commercial local vendors appear in public search results.
4. Vendor fee/commission configuration defaults to **₹0 listing fee** and **0% initial commission**, while supporting versioned admin policy updates for future changes.
5. No Google Places API calls are triggered during vendor hub search or map rendering.
