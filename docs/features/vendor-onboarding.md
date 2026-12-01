# Feature Specification: Local Service Vendor Onboarding (Mobility & Local Transport)

**Feature ID:** `FEAT-13`  
**Status:** Proposed / Phase 09 & Phase 12 Planning Baseline  
**Primary Platforms:** Web Vendor Portal (Next.js 15 primary), Mobile Vendor Mode (`Profile` -> `Partner as Local Vendor`)  
**Primary Navigation Touchpoints:** `Profile` tab -> `Register Local Rental / Transport Service`  
**Related Docs:** [Local Services](local-services.md) | [Partner Onboarding](partner-onboarding.md) | [Vehicle Rental System](../01_architecture/VEHICLE-RENTAL-SYSTEM.md) | [Phase 09 Vehicle Marketplace](../04_phases/phase-09-vehicle-marketplace.md)

---

## 1. Feature Overview & Separation Rules

Local Service Vendor Onboarding enables verified local operators across India — offering **scooters, motorcycles/bikes, cars, and local transport** (sightseeing cabs, transfers, tempo travellers) — to register their business, verify commercial eligibility, and list their fleet/services on Indian Travelgo.

### Critical Separation, Fee & Regulatory Rules
1. **Strictly SEPARATE from Accommodation Partner Onboarding:**
   - Local Service Vendor Onboarding (`ROLE_VENDOR`) is a completely distinct workflow from Accommodation Partner Onboarding (`ROLE_HOST` in [Partner Onboarding](partner-onboarding.md)). Even if a single user runs both a homestay and a bike rental counter, the two onboardings, document checks, and operational dashboards remain separate.
2. **FREE Initial Onboarding & Listing + 0% Initial Commission (Non-Permanent):**
   - Local rental and transport vendors pay **₹0 onboarding fee**, **₹0 listing fee**, and **0% initial platform commission** at launch.
   - **Explicit Non-Permanence Notice:** UI terms and onboarding agreements MUST clearly disclose that free listing and `0%` commission represent TravelGo's **initial launch policy decision and are NOT a permanent commitment**; TravelGo reserves the right to introduce or revise service fees/commissions in future policy versions with advance vendor notice.
3. **Commercial Eligibility & Indian Motor Vehicles Compliance:**
   - **Self-Drive Scooters / Bikes / Cars:** Vendors must submit valid commercial registration details (**yellow-on-black commercial number plates**, *Rent a Motorcycle Scheme 1997* / *Rent a Cab Scheme 1989* permits, valid fitness & commercial insurance where applicable). Private white-plate vehicles are strictly rejected.
   - **Chauffeur-Driven Local Transport:** Must submit valid commercial tourist permit / cab registration and driver/operator compliance info.
4. **Admin Verification Gate:** No local vendor or vehicle appears in public `Explore` or `Local Services` search until an admin verifies submitted commercial permits and approves the vendor (`APPROVED`).

---

## 2. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Authenticated User taps 'List Scooters, Bikes, Cars or Local Transport' in Profile Tab"] --> B["Dedicated Local Vendor Welcome: Highlight FREE Onboarding/Listing & 0% Initial Commission (Subject to Future Policy Updates)"]
    B --> C["Step 1: Business Profile & Service Categories (Scooters / Bikes / Self-Drive Cars / Local Transport)"]
    C --> D["Step 2: Pickup Hub & Operating City/Locality (Internal TravelGo PostGIS Pin — Zero Places API)"]
    D --> E["Step 3: Commercial Operator & Permit Details (Business Name, Trade/Tourism Licence, Commercial Registration Info)"]
    E --> F["Step 4: Initial Fleet / Service Sample & Commercial Vehicle Proof (Yellow-on-Black Plate Photo, RC, Commercial Permit, Insurance)"]
    F --> G{"Client & Server Validation"}
    G -- "Private White-Plate Detected / Missing Commercial Permit or Expired Insurance" --> G1["Show Clear Rejection Guidance ('Only commercial yellow-on-black plate / permitted operators eligible')"]
    G1 --> F
    G -- "Valid Uploads" --> H["Step 5: Review Terms (0% Initial Commission — Not Permanent) & Submit -> POST /api/v1/vendors/local-services/onboarding/submit"]

    H --> I["Status -> PENDING_VERIFICATION"]
    I --> J["Admin Commercial & Permit Audit Queue"]
    J --> K{"Admin Verification Decision"}
    K -- "Changes Requested (e.g., RC Expiry Unclear)" --> L["Notify Vendor (In-App + Email) -> Re-open Step 4 for Document Update"]
    L --> F
    K -- "Rejected (Unlicensed / Private White-Plate Fleet)" --> M["Status -> REJECTED with Audited Reason"]
    K -- "Approved" --> N["Grant ROLE_VENDOR + VERIFIED_VENDOR -> Publish Pickup Hub & Fleet to Local Services Discovery"]
```

---

## 3. Onboarding Steps & Collected Information

1. **Vendor Service Scope:** Multi-select across `Scooters`, `Motorcycles / Bikes`, `Self-Drive Cars`, and `Chauffeur-Driven Local Transport`.
2. **Pickup Hub Location:** City/locality from TravelGo internal catalog (e.g., *Calangute, North Goa*; *Old Manali*; *Udaipur City Station* — *Illustrative*), operating hours (e.g., `08:00 – 21:00 IST`), and map pin via Leaflet / Native Map SDK.
3. **Commercial Eligibility & Identity:** Operator legal name, shop/business name, contact phone, and commercial fleet permit / state transport authorization (subject to state-specific legal review).
4. **Vehicle / Fleet Proof:** For each initial vehicle category/unit: Registration Number, clear photo showing **yellow-on-black commercial number plate**, RC copy, valid Insurance expiry date, PUC/Fitness certificate, daily tariff in INR (`₹`), and refundable security deposit rules.
5. **Fee Policy Acknowledgement:** Checkbox confirming understanding of **FREE initial onboarding/listing and 0% initial commission (initial launch decision, not permanent)**.

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/vendors/local-services/onboarding`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns current vendor onboarding status (`NOT_STARTED`, `DRAFT`, `PENDING_VERIFICATION`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`), saved hub/fleet drafts, and reviewer notes.
2. **`PUT /api/v1/vendors/local-services/onboarding`** — *Proposed API Contract (Not Yet Implemented)*
   - Auto-saves vendor business info, service categories, pickup hub coordinates, and operating hours.
3. **`POST /api/v1/vendors/local-services/onboarding/documents/presign`** — *Proposed API Contract (Not Yet Implemented)*
   - Issues presigned private upload URLs for commercial RC, permit, insurance, and plate photos.
4. **`POST /api/v1/vendors/local-services/onboarding/submit`** — *Proposed API Contract (Not Yet Implemented)*
   - Validates commercial eligibility fields and fee policy acknowledgement, then submits to admin audit queue.

---

## 5. Acceptance Criteria

1. Local Service Vendor Onboarding is visually, structurally, and technically separate from Accommodation Partner Onboarding (`partner-onboarding.md`).
2. Onboarding explicitly states that **initial onboarding/listing is FREE and initial commission is 0%**, while clearly noting this is an initial launch policy and **not a permanent commitment**.
3. Self-drive listings without verified commercial yellow-on-black plate / permit documentation cannot pass submission or admin approval.
4. Pickup hub coordinates bind strictly to TravelGo's internal PostGIS location database without Google Places API calls.
5. Approved vendors immediately become discoverable in `Local Services` search and `Ask Me` grounded recommendations.
