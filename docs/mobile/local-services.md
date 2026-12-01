# Local Services Discovery Screen Specification (Scooters, Bikes, Cars & Local Transport)

> **Document Scope:** Mobile discovery, vendor cards, transparent daily/trip pricing, and direct enquiry/contact for Indian local service vendors (Scooters, Motorcycles/Bikes, Cars, and Local Transport/Sightseeing Cabs).  
> **Zero Google Places API Rule:** Nearby vendor discovery MUST query TravelGo's own PostGIS radial index and curated destination database — **zero paid Google Places Search API calls**.  
> **Commercial Model Note:** Local service vendors receive **free initial onboarding & listing with 0% initial commission** *(initial launch policy, NOT a permanent commitment)*, enabling strong local inventory across Goa, Jaipur, Udaipur, Manali, and Indore.  
> **Related Docs:** [Explore](./explore-screen.md) · [Property Details](./property-details.md) · [Wishlist](./wishlist.md) · [Location Architecture](../01_architecture/LOCATION-AND-MAPS.md) · [Vehicle Rental System](../01_architecture/VEHICLE-RENTAL-SYSTEM.md)

---

## 1. Screen Purpose
Help travellers staying in or arriving at an Indian destination easily discover verified nearby local service vendors — scooters, bikes, self-drive/chauffeur cars, and local transport — view transparent indicative INR rates, and contact or send an enquiry to the vendor directly without platform markups.

## 2. Target User
- Travellers browsing **Explore**, **Property Details**, **Trips**, or **Ask Me** who need local mobility (e.g., *"Scooty in Calangute, Goa"*, *"Royal Enfield in Manali"*, *"Full-day sightseeing cab in Jaipur"*).

## 3. Entry Points
- **Explore** `"Ride & Explore Nearby"` strip (`Explore Local Services`).
- **Search & Discovery** top mode toggle (`Local Rides`).
- **Property Details** & **Trips Details** contextual banner (`"Need a scooter or car near Mewar Courtyard Haveli?"`).
- **Ask Me** grounded local service card tap.
- Deep link `travellgo://services?city=Goa&category=SCOOTER`.

## 4. Layout & Visual Hierarchy

### 4.1 Local Services Hub / Directory Screen
1. **Top Bar (`#FFFFFF`, `1px` `#E5E9E8` bottom border):**
   - Back arrow (`44×44pt`), City Selector Pill (`"North Goa v"` or `"Near Mewar Haveli · Udaipur"`), right `Map / List` toggle icon.
2. **Category Filter Chips (`#FFFFFF` horizontal bar):**
   - `All Services`, `Scooters`, `Bikes`, `Cars`, `Local Transport`.
   - Active chip in Deep Navy (`#172B3A`) with White (`#FFFFFF`) text; inactive in `#F7F4EF`.
3. **Transparency & Compliance Callout Strip (`#F7F4EF` Warm Cream):**
   - Subtle info pill: *"Direct local vendors · 0% TravelGo booking fee · Valid DL required at pickup (for self-ride)."*
4. **Vendor & Service Cards (`#FFFFFF`, `16px` radius, `1px` `#E5E9E8`):**
   - Left/Top vehicle or fleet thumbnail (`120×96px` rounded `12px`), top-right Wishlist Heart toggle.
   - Category pill (`Scooter` / `Bike` / `Car` / `Local Cab`) + `"Commercial Verified"` / `"TravelGo Listed"` badge (yellow-on-black commercial plate compliance note where applicable).
   - Vendor & Offering Title: e.g., *"Coastal Scooters — Honda Activa 6G"* (Illustrative).
   - Distance & Locality (computed via TravelGo PostGIS): *"1.2 km from Candolim Beach · North Goa"*.
   - Indicative Pricing: **`₹450 / day`** (or `₹1,800 / 8-hr local tour` for cabs — Illustrative) + `"Helmet included · Zero TravelGo commission"`.
   - Quick Action Row: `View Details` + Primary `#F36B45` `Enquire / Contact` button.

### 4.2 Local Service Vendor Detail Sheet / Screen
1. **Photo Gallery & Vendor Header:**
   - Fleet photos, Vendor Name (*"Coastal Scooters, Candolim"*), Operating Hours (`7:00 AM – 9:30 PM`), Distance (`1.2 km away`), Verified Rating (`★ 4.74 · 38 reviews` or `"New"`).
2. **Available Vehicles / Packages & Pricing Table (`#F7F4EF` card):**
   - Itemized list with transparent INR tariffs (Illustrative):
     - `Honda Activa 6G (110cc)`: `₹450 / day` · Refundable security deposit `₹1,000` (paid directly to vendor at pickup)
     - `TVS NTorq 125`: `₹550 / day`
     - `Royal Enfield Classic 350`: `₹1,200 / day`
3. **Pickup / Delivery & Legal Notes:**
   - Pickup address (`Calangute Main Road, Near Petrol Pump`) + `"Open in Maps"` (coordinates from TravelGo PostGIS DB).
   - Delivery availability (`"Hotel delivery within 3 km: ₹100"`).
   - Clear pickup checklist: *"Bring original Driving Licence for self-drive scooters/bikes/cars. No Aadhaar upload required on TravelGo app."*
4. **Enquiry & Direct Contact Footer (`#FFFFFF`, sticky):**
   - Two clear actions:
     - Secondary Deep Navy outline: `Call / WhatsApp Vendor` (reveals or launches direct phone/WhatsApp after logging enquiry lead or tapping contact).
     - Primary Orange (`#F36B45`): `Send Availability Enquiry` (lightweight 3-field enquiry form: Pickup Date, Duration `1–7 days`, Vehicle Choice + optional message -> notifies vendor immediately).

## 5. Components
- `CityAndRadiusSelectorSheet` (backed by TravelGo internal DB)
- `ServiceCategoryFilterChips` (`Scooters`, `Bikes`, `Cars`, `Local Transport`)
- `LocalVendorServiceCard`
- `VendorPinMapView` (visual map tiles + PostGIS vendor pins; zero Google Places API)
- `VendorDetailModalSheet`
- `DirectEnquiryBottomSheet` (Date, Duration, Vehicle/Package, Traveller Phone/Name)

## 6. User Interactions
- **Change City / Use Near Me:** Uses device GPS coordinates (with OS permission) passed solely to TravelGo's PostGIS `/nearby` endpoint — or lets user pick any Indian city from TravelGo's internal destination list without GPS permission.
- **Tap Category Chip:** Filters vendor list smoothly.
- **Tap Wishlist Heart:** Saves/unsaves vendor in Tab 3 (`Wishlist`).
- **Tap `Send Availability Enquiry`:** Opens quick pre-filled enquiry sheet; submitting dispatches enquiry to vendor and displays vendor's direct phone/WhatsApp number + confirmation reference.
- **Tap `Call Vendor`:** Opens native phone dialer (`tel:+91...`) cleanly.

## 7. Navigation Behaviour
- Pushed onto current stack (Explore, Property Details, Trips, or Ask Me) with bottom tab bar hidden.
- Back arrow returns seamlessly to originating screen.
- Enquiry confirmation offers `"Back to Property"` or `"Explore More Services"`.

## 8. Data Required
- Active filter state: `cityId` or `(lat, lng, radiusKm)`, `category` (`ALL | SCOOTER | BIKE | CAR | LOCAL_TRANSPORT`).
- Vendor listing items: `vendorId`, `businessName`, `category`, `city`, `locality`, `distanceMeters`, `lat`, `lng`, `startingDailyRatePaise`, `pricingTiers[]`, `commercialCompliantBadge`, `operatingHours`, `phoneContactMaskedOrDirect`, `isWishlisted`.
- Enquiry payload: `vendorId`, `vehicleModelId`, `startDate`, `daysCount`, `travellerName`, `travellerPhone`, `note`.

## 9. Proposed API Dependencies
All Local Services endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/local-services/nearby?lat={lat}&lng={lng}&radiusKm=10&category={cat}&cursor={token}` *(Proposed API Contract — Not Yet Implemented; backed by TravelGo PostGIS DB — ZERO Google Places Search API)*
2. `GET /api/v1/local-services/search?cityId={id}&category={cat}&cursor={token}` *(Proposed API Contract — Not Yet Implemented)*
3. `GET /api/v1/local-services/{vendorId}` *(Proposed API Contract — Not Yet Implemented)*
4. `POST /api/v1/local-services/{vendorId}/enquiries` *(Proposed API Contract — Not Yet Implemented)* — Logs enquiry lead and returns vendor contact confirmation.

## 10. Loading State
- Filter chips stay interactive; 4 `LocalVendorServiceCard` skeletons (`#E5E9E8`) render immediately.
- Location `"Near Me"` resolution shows `"Finding TravelGo vendors near you..."` (max 3s GPS timeout before falling back to manual city picker).

## 11. Empty State
- **No Vendors in Selected City/Category (e.g., `"Bikes"` in a small town):**
  - *"No bike vendors listed in this area yet"*
  - Subtext: *"Try switching to Cars or Local Transport, or explore nearby hubs."*
  - Actions: `Show All Categories` (`#F36B45`) + `Switch City`.

## 12. Error State
- **Location Permission Denied:** Never nag repeatedly; cleanly display inline city selector pill (`"Choose city: Goa, Jaipur, Udaipur, Manali, Indore"`).
- **Enquiry Submit Failure:** Preserve typed enquiry fields and show `"Couldn't send enquiry. You can retry or call vendor directly."`

## 13. Success State
- **Directory:** Accurate distance (`1.2 km away`), clear INR tariffs (`₹450/day` Illustrative), and responsive category filters.
- **Enquiry Sent:** Confirmation banner (`#1E7E4E`): *"Enquiry sent to Coastal Scooters! They typically reply within 15 minutes."* + immediate `Call Vendor` and `WhatsApp Vendor` action buttons.

## 14. Validation Rules
- **Enquiry Dates:** `startDate >= today (IST)`, `daysCount` between `1` and `30`.
- **Contact Info:** Requires valid `+91` 10-digit mobile number and traveller name (pre-filled if signed in; if guest, validated inline without forcing full KYC).
- **Zero Places Enforcement:** Client never imports or invokes Google Places Autocomplete / Nearby Search SDKs.

## 15. Accessibility
- Vendor cards read summary clearly: `"Coastal Scooters, Honda Activa 6G, 1.2 kilometres away in Candolim Goa, starting 450 rupees per day"`.
- Map toggle and category chips meet `44×44pt` minimum touch targets.

## 16. Responsive Behaviour
- **Phones (`< 600px`):** Horizontal vehicle cards stacked vertically.
- **Tablets (`>= 768px`):** 2-column vendor grid or split List + Map view.

## 17. Acceptance Criteria
- [ ] Supports Scooters, Bikes, Cars, and Local Transport categories across Indian destinations.
- [ ] Nearby discovery uses TravelGo's PostGIS/curated DB exclusively — zero Google Places Search API calls.
- [ ] Clearly communicates free/0% initial TravelGo fee transparency and pickup DL note without forcing app-level Aadhaar/PAN KYC on travellers.
- [ ] Displays realistic INR rates (`₹450/day`, `₹1,200/day`, `₹1,800/tour` Illustrative), distance, and working enquiry + direct contact actions.
- [ ] Wishlist heart saves/removes local service vendors cleanly into Tab 3 (`Wishlist`).
