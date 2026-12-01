# Screen Specification: Local Service Vendor Portal (`/vendor/*`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Partner Portal](./partner-portal.md) · [Destination Pages](./destination-pages.md) · [Vehicle Rental Architecture](../01_architecture/VEHICLE-RENTAL-SYSTEM.md)

---

## 1. Screen Purpose

Provide a streamlined, **completely separate** web portal (`/vendor`, `/vendor/onboarding`, `/vendor/services`, `/vendor/enquiries`, `/vendor/profile`) for **Local Rental & Service Vendors** (scooters, motorcycles, cars, and local tourist transport) to register, publish service listings, manage fleet availability, and respond to traveller enquiries—highlighting TravelGo's **free initial onboarding & listing and 0% initial platform commission** policy.

## 2. Target User

- Local Indian two-wheeler rental shops (e.g., Anjuna/Calangute scooter hubs, Manali Enfield rentals), licensed self-drive/chauffeur car operators, and local transport providers in Goa, Jaipur, Udaipur, Manali, and Indore.

## 3. Entry Points

- Header `Partner with Us` → `List Local Rentals (0% Initial Commission)` (`/vendor/onboarding`).
- Landing Page & Profile Page Local Vendor callout card.
- User Menu `Switch to Local Vendor Portal` (when `VENDOR` role is active).

## 4. Layout & Visual Hierarchy

Clean, lightweight operational UI (`#FFFFFF` header with `#172B3A` `Local Vendor` badge, `#F7F4EF` workspace canvas, `#F36B45` primary CTAs):

1. **Launch Policy Banner (Persistent at top of `/vendor` & `/vendor/onboarding`):**
   - Deep Navy `#172B3A` / Warm Cream `#F7F4EF` banner:
   - **"Free Initial Onboarding & Listing · 0% Initial Platform Commission"**
   - Clear legal/product honesty subtext: *"Initial onboarding and listing on TravelGo are currently free with 0% initial commission for local rental vendors. This is an initial launch policy and not a permanent commitment; any future fee changes will be communicated transparently in advance."*
2. **Vendor Overview (`/vendor`):**
   - **3 Summary Cards:** `Active Listings`, `Open Traveller Enquiries`, `Completed Handovers (30d)`.
   - **Quick Actions:** `+ Add Scooter / Bike / Car`, `Update Pickup Hub Hours`, `View Enquiries`.
3. **Separate Local Vendor Registration (`/vendor/onboarding`):**
   - **Step 1 — Business & Contact Details:** Shop / Fleet Name (e.g., *Konkan Wheels Goa*), Operator Name, Verified Phone/Email (OTP), Primary City (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore`), Pickup Hub Address + Leaflet map pin.
   - **Step 2 — Service Category & Regulatory Readiness:**
     - Select categories offered: `Scooters`, `Motorcycles`, `Self-Drive Cars`, `Chauffeur Cars / Local Transport`.
     - Explicit Indian commercial compliance attestation / readiness check: confirms vehicles used for commercial self-drive/rental hold valid **commercial registration (yellow-on-black plates)** and state permits (e.g., *Rent a Motorcycle / Rent a Cab* compliance where applicable).
     - Note: Does NOT force accommodation-style property inspections or complex payout tax hurdles just to publish discovery listings at 0% commission.
4. **Service & Fleet Catalog (`/vendor/services` & `/vendor/services/new`):**
   - List of vendor's published/paused/pending services with quick `Available / Paused` toggle.
   - **Add/Edit Service Form:**
     - Category (`Scooter`, `Motorcycle`, `Car`, `Local Transport / Sightseeing Cab`).
     - Vehicle / Service Title (e.g., *Honda Activa 6G — Anjuna Pickup*, *Royal Enfield Himalayan 450 — Old Manali*, *Innova Crysta Chauffeur Full-Day*).
     - Service Mode: `Self-Drive` vs `Chauffeur-Driven` (strictly distinguished).
     - Pricing in INR (`tabular-nums`): `Daily Rate` (e.g., `₹450/day (Illustrative)`), optional `Hourly Rate`, `Refundable Security Deposit` (e.g., `₹1,500`), `Fuel Policy` (`Same-to-same`), `Helmet Included` toggle.
     - Required Traveller Criteria: `Valid Driving Licence required at pickup` (for self-drive).
     - Photos (2–6 clear photos of fleet/vehicle).
5. **Enquiry & Booking Request Management (`/vendor/enquiries`):**
   - Inbox Tabs: `New Enquiries`, `Confirmed / Scheduled`, `Completed`, `Archived`.
   - Enquiry Card shows Traveller First Name, Requested Service, Pickup Date/Time & Duration (`3 days: 18–21 Dec`), Pickup Hub, Optional Traveller Message, and Actions: `Confirm Availability & Quote`, `Propose Alternate Vehicle/Time`, `Decline`.

## 5. Components

- `LaunchZeroCommissionBanner`: Explicit badge & policy disclaimer.
- `VendorOnboardingForm`: Lightweight 2-step registration completely decoupled from Accommodation Partner flows.
- `ServiceCatalogCard`: `4:3` photo, `Self-Drive` or `Chauffeur` pill, `₹X/day` rate, `0% Commission Active` tag, `Active / Paused` switch, `Edit` button.
- `LeafletHubPinPicker`: Internal catalog city + Leaflet pin for pickup hub (zero Google Places API).
- `EnquiryActionDrawer`: One-click response templates (`"Available at ₹450/day — Pickup from Anjuna Hub"` or `"Sold out for these dates"`).

## 6. User Interactions

- Toggling `Active / Paused` on a vehicle service immediately hides or restores it in public destination/rental discovery without deleting pricing/photos.
- Submitting a new service listing enters lightweight verification/moderation (`PENDING_REVIEW` → `ACTIVE`) to keep spam and illegal private white-plate self-drive listings off the platform.
- Responding to an enquiry updates status (`REQUESTED` → `QUOTED` / `CONFIRMED` / `DECLINED`) and notifies the traveller.

## 7. Navigation Behaviour

- Clicking `Preview on Destination Page` shows how the hub appears under `/destinations/[slug]#local-rentals`.
- Clicking `Switch to Traveller View` returns to `/explore`.
- If user is also an Accommodation Partner, `Switch to Partner Portal` remains clearly separated in the account switcher.

## 8. Data Required

- Vendor profile (`vendorId`, `businessName`, `citySlug`, `hubAddress`, `lat`, `lng`, `operatingHours`, `commercialComplianceStatus`, `commissionTier: "ZERO_INITIAL_LAUNCH"`).
- Services list (`serviceId`, `category`, `serviceMode`, `title`, `dailyRatePaise`, `securityDepositPaise`, `isActive`, `moderationStatus`, `photos[]`).
- Enquiries (`enquiryId`, `travellerName`, `serviceTitle`, `pickupDateTime`, `returnDateTime`, `status`, `travellerNote`, `vendorReply`).
- Illustrative local vendor examples *(Illustrative)*:
  - *Konkan Wheels, Anjuna, Goa* — *Honda Activa 6G (Self-Drive)* `₹400/day`, Deposit `₹1,000`
  - *Rajputana Rides, Jaipur* — *Maruti Swift Dzire (Chauffeur Full-Day 8h/80km)* `₹2,200/day`
  - *Himalayan Moto Hub, Manali* — *Royal Enfield Classic 350 (Self-Drive)* `₹1,100/day`, Deposit `₹3,000`

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/vendor/onboarding` — create local vendor profile (free, 0% initial commission tier).
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/vendor/services`, `POST /api/v1/vendor/services`, `PATCH /api/v1/vendor/services/{id}` — manage fleet/service listings & active toggle.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/vendor/enquiries`, `POST /api/v1/vendor/enquiries/{id}/respond` — enquiry inbox & availability confirmation.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/vendor/media/presign` — upload vehicle/hub photos.

## 10. Loading State

- Soft Grey (`#E5E9E8`) skeletons for KPI strip, service cards, and enquiry inbox rows.

## 11. Empty State

- **0 Services Listed:** `"List your scooters, bikes, cars, or local transport for free — 0% initial platform commission."` + `#F36B45` CTA `Add Your First Service`.
- **0 Open Enquiries:** `"You're all caught up! New traveller rental requests in Goa will appear here."`

## 12. Error State

- Attempting to publish a `Self-Drive` vehicle without selecting commercial plate compliance attestation blocks submission with clear guidance: `"Indian law requires commercial yellow-on-black registration for self-drive rentals. Please confirm commercial eligibility or list as chauffeur-driven where applicable."`
- Network error saving service preserves form values and shows inline `Retry`.

## 13. Success State

- Service saved toast (`"Listing submitted — Free · 0% initial commission applied"`).
- Enquiry reply confirmation (`"Availability confirmed and sent to traveller"`).

## 14. Validation Rules

- `Daily Rate`: `₹150` (`15000` paise) to `₹50,000` (`5000000` paise).
- `Security Deposit`: `₹0` to `₹25,000`.
- `Service Mode` (`Self-Drive` vs `Chauffeur-Driven`) is mandatory and cannot be ambiguous.
- Vendor portal MUST NOT force Accommodation Partner fields (room counts, house rules, hotel cancellation tiers).

## 15. Accessibility

- Service Active/Paused toggle uses `<button role="switch" aria-checked="...">` with clear status announcement.
- Enquiry inbox cards use semantic headings and keyboard-accessible action buttons (`>=44px` height).
- High-contrast text (`#172B3A` on `#FFFFFF` / `#F7F4EF`, `#FFFFFF` on `#172B3A` policy banner).

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** Top horizontal vendor nav, 3-column KPI strip, 3-column service catalog grid, split list + detail pane for `/vendor/enquiries`.
- **Tablet (`768px–1279px`):** 2-column service grid, stacked enquiry list + slide-over reply drawer.
- **Mobile Web (`<768px`):** Mobile-first thumb-friendly vendor dashboard (optimized for shop owners on phones!), 1-column service cards with large Active/Paused switch, full-screen enquiry reply sheet, slide-out portal navigation drawer.

## 17. Acceptance Criteria

- [ ] Local Service Vendor onboarding (`/vendor/onboarding`) is completely separate from Accommodation Partner onboarding (`/partner/onboarding`).
- [ ] Portal explicitly communicates **free initial onboarding & listing** and **0% initial commission** as an initial launch policy (not a permanent commitment).
- [ ] Supports scooters, bikes, cars, and local transport with explicit `Self-Drive` vs `Chauffeur-Driven` distinction.
- [ ] Mobile viewport is fully operable by on-the-go local shop owners without horizontal overflow.
