# Phase 09: Commercial Vehicle Rental Marketplace & Inventory

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-09-VEHICLE-MKT`  
**Target Milestone**: Commercial Mobility Vertical  
**Author**: Principal Software Architect & Transportation Systems Lead  

---

## 1. Objective

Engineer and deploy the Commercial Vehicle Rental Marketplace for Indian Travelgo. The platform enables legally licensed fleet operators in key Indian tourism hubs (Goa, Jaipur, Udaipur, Manali, Rishikesh, Kerala) to list two-wheelers (Honda Activa, TVS Jupiter, Royal Enfield Classic 350, Himalayan) and self-drive four-wheelers (Mahindra Thar, Hyundai Creta, Maruti Swift). The system enforces strict compliance under the Indian Motor Vehicles Act (*Rent a Motorcycle Scheme 1997* and *Rent a Cab Scheme 1989* with yellow-on-black commercial registration plates), requires mandatory guest Driving License (DL) verification, supports flexible per-day/per-hour rates with refundable security deposits, PostGIS geo-located pickup hubs, and manages the vehicle reservation lifecycle.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Commercial Inventory Management**: Registration of Scooters/Scooties, Motorcycles, and Self-Drive Cars by verified commercial fleet operators.
* **Statutory Indian Vehicle Compliance**:
  * Mandatory verification of **Yellow-on-Black commercial plates** (Commercial RC).
  * Enforcement of *Rent a Cab Scheme 1989* and *Rent a Motorcycle Scheme 1997*.
  * Commercial comprehensive insurance and state/all-India tourist permits.
  * **Strict zero-tolerance ban on private white-plate P2P rentals**.
* **Guest Driving License (DL) Verification**: Automated format validation and document upload with RTO category cross-referencing (MCWG for geared motorcycles, MCWOG for scooties, LMV for cars).
* **Flexible Rental Tariffs & Security Deposits**: Per-day and per-hour rates with a mandatory refundable security deposit held in platform escrow.
* **Geospatial Pickup & Drop Hubs**: PostGIS `GEOMETRY(Point, 4326)` coordinate indexing for pickup depots, train stations, and airport delivery hubs.
* **Vehicle Booking Lifecycle**: State machine handling booking request, deposit hold, payment confirmation, and cancellation policies.

### Out-of-Scope
* Chauffeur-driven taxis / point-to-point on-demand cab hailing (Ola/Uber style).
* Inter-city one-way drops in Phase 09 (round-trip depot pickup/drop only).
* White-plate private vehicle peer-to-peer sharing (strictly illegal under Indian law).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 01–03**: Modular monolith backend architecture, PostGIS extension enabled, Redis distributed locks, JWT identity.
* **Phase 07**: Payment engine (`pay_payment_orders`, `pay_escrow_holds`, `pay_ledger_entries`) supporting dual order collection (Rental Tariff + Refundable Security Deposit).

---

## 4. Business Logic & Rules

### 4.1 Legal Regulatory Framework (Motor Vehicles Act)
1. **Commercial Plate Enforcement**: Only vehicles possessing valid commercial registration (yellow numbers on black background for self-drive or black numbers on yellow background) are eligible. Any operator attempting to register private white-plate vehicles is immediately blacklisted.
2. **Statutory Permits**: Operators must submit:
   * Form 23 (Registration Certificate) indicating commercial classification.
   * Rent a Cab / Rent a Motorcycle valid operating license issued by State Transport Authority (STA).
   * Valid Comprehensive Commercial Insurance with passenger/hirer cover.
   * Fitness Certificate (FC) and Pollution Under Control (PUC) certificate.

### 4.2 Guest Driving License (DL) Rules
* Prior to booking confirmation, the guest must provide an Indian Driving License (or International Driving Permit for foreign nationals):
  * **Two-Wheeler Non-Geared (Scooty)**: Requires `MCWOG` (Motorcycle Without Gear) or `MCWG`.
  * **Two-Wheeler Geared (Motorcycle)**: Strictly requires `MCWG` (Motorcycle With Gear).
  * **Four-Wheeler (Self-Drive Car)**: Strictly requires `LMV` (Light Motor Vehicle - Non Transport / Commercial).
* DL Number must match Indian format: 2-letter state code + 2-digit RTO code + 4-digit issue year + 7 digits (e.g., `RJ14 20210087451`).

### 4.3 Commission & Security Deposit Architecture
* **Launch Commission**: **0% platform commission** to drive rapid vendor adoption across Goa, Rajasthan, and Himachal Pradesh.
* **Security Deposit Requirement**:
  * Scooters/Scooties: ₹1,000.00 – ₹2,000.00 (100,000 – 200,000 paise).
  * Geared Motorcycles: ₹2,000.00 – ₹5,000.00 (200,000 – 500,000 paise).
  * Self-Drive Cars (SUV / Thar): ₹5,000.00 – ₹10,000.00 (500,000 – 1,000,000 paise).
* The deposit is authorized as an escrow hold (`LIABILITY_ESCROW_DEPOSIT`) and is automatically refunded within 24 hours of successful vehicle return without damage claims.

### 4.4 Booking State Transition Lifecycle
```
[CREATED] ──(Pay Rental & Deposit)──► [CONFIRMED]
                                          │
                        (Depot Arrival & OTP Verified)
                                          │
                                          ▼
                                   [IN_PROGRESS]
                                          │
                         (Return Inspection Completed)
                                          │
                                          ▼
                                   [COMPLETED]
                                          │
                             (24h Deposit Release)
                                          ▼
                                  [DEPOSIT_REFUNDED]
```

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Migration Script: `V8__create_vehicle_tables.sql`

```sql
-- ============================================================================
-- Migration: V8__create_vehicle_tables.sql
-- Description: Commercial Vehicle Inventory, Fleet Operators, and Rental Bookings
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE vehicle_category_enum AS ENUM ('SCOOTY', 'MOTORCYCLE', 'CAR');
CREATE TYPE vehicle_fuel_type_enum AS ENUM ('PETROL', 'DIESEL', 'ELECTRIC', 'CNG');
CREATE TYPE vehicle_transmission_enum AS ENUM ('MANUAL', 'AUTOMATIC');
CREATE TYPE vehicle_verification_status_enum AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE vehicle_booking_status_enum AS ENUM (
    'PENDING_PAYMENT',
    'CONFIRMED',
    'HANDOVER_PENDING',
    'ACTIVE_RENTAL',
    'RETURN_INSPECTED',
    'COMPLETED',
    'CANCELLED',
    'DISPUTED'
);

-- 2. Commercial Vehicle Provider Fleet Profile
CREATE TABLE veh_provider_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    business_name VARCHAR(150) NOT NULL,
    trade_license_number VARCHAR(64) NOT NULL,
    scheme_license_type VARCHAR(50) NOT NULL,           -- 'RENT_A_CAB_1989' or 'RENT_A_MOTORCYCLE_1997'
    scheme_license_number VARCHAR(64) NOT NULL,
    scheme_license_doc_url VARCHAR(512) NOT NULL,
    gstin VARCHAR(15),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    rating_average NUMERIC(3,2) NOT NULL DEFAULT 5.00,
    total_reviews INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_provider_user ON veh_provider_profiles(user_id);

-- 3. Vehicle Models Master Catalog
CREATE TABLE veh_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand VARCHAR(60) NOT NULL,                         -- e.g., 'Honda', 'Royal Enfield', 'Mahindra'
    model_name VARCHAR(60) NOT NULL,                    -- e.g., 'Activa 6G', 'Classic 350', 'Thar 4x4'
    category vehicle_category_enum NOT NULL,
    engine_capacity_cc INTEGER,
    seating_capacity INTEGER NOT NULL DEFAULT 2,
    fuel_type vehicle_fuel_type_enum NOT NULL DEFAULT 'PETROL',
    transmission vehicle_transmission_enum NOT NULL DEFAULT 'MANUAL',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_models_cat ON veh_models(category);

-- 4. Commercial Vehicle Inventory Items
CREATE TABLE veh_vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES veh_provider_profiles(id) ON DELETE RESTRICT,
    model_id UUID NOT NULL REFERENCES veh_models(id) ON DELETE RESTRICT,
    registration_number VARCHAR(20) NOT NULL UNIQUE,    -- e.g., 'GA-03-Z-8841' (Commercial)
    chassis_number VARCHAR(30) NOT NULL UNIQUE,
    manufacturing_year INTEGER NOT NULL,
    color VARCHAR(30) NOT NULL,
    rc_document_url VARCHAR(512) NOT NULL,
    commercial_permit_url VARCHAR(512) NOT NULL,
    insurance_policy_number VARCHAR(60) NOT NULL,
    insurance_expiry_date DATE NOT NULL,
    insurance_doc_url VARCHAR(512) NOT NULL,
    puc_expiry_date DATE NOT NULL,
    current_odometer_km INTEGER NOT NULL DEFAULT 0,
    fuel_level_percent INTEGER NOT NULL DEFAULT 100 CHECK (fuel_level_percent BETWEEN 0 AND 100),
    daily_rate_paise BIGINT NOT NULL CHECK (daily_rate_paise > 0),
    hourly_rate_paise BIGINT CHECK (hourly_rate_paise > 0),
    security_deposit_paise BIGINT NOT NULL CHECK (security_deposit_paise >= 0),
    pickup_hub_name VARCHAR(150) NOT NULL,             -- e.g., 'Madgaon Railway Station Depot'
    pickup_address TEXT NOT NULL,
    pickup_location GEOMETRY(Point, 4326) NOT NULL,    -- PostGIS Coordinates (Longitude, Latitude)
    is_helmet_included BOOLEAN NOT NULL DEFAULT TRUE,
    extra_helmet_rate_paise BIGINT NOT NULL DEFAULT 0,
    verification_status vehicle_verification_status_enum NOT NULL DEFAULT 'PENDING_REVIEW',
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_vehicles_geo ON veh_vehicles USING GIST (pickup_location);
CREATE INDEX idx_veh_vehicles_provider ON veh_vehicles(provider_id);
CREATE INDEX idx_veh_vehicles_status ON veh_vehicles(verification_status, is_available);

-- 5. Vehicle Photos
CREATE TABLE veh_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES veh_vehicles(id) ON DELETE CASCADE,
    photo_url VARCHAR(512) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_photos_vehicle ON veh_photos(vehicle_id);

-- 6. Vehicle Rental Bookings
CREATE TABLE veh_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference VARCHAR(20) NOT NULL UNIQUE,      -- e.g., 'VB-202611-9012'
    vehicle_id UUID NOT NULL REFERENCES veh_vehicles(id) ON DELETE RESTRICT,
    guest_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    provider_id UUID NOT NULL REFERENCES veh_provider_profiles(id) ON DELETE RESTRICT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    total_hours INTEGER NOT NULL CHECK (total_hours > 0),
    rental_fee_paise BIGINT NOT NULL CHECK (rental_fee_paise > 0),
    platform_commission_paise BIGINT NOT NULL DEFAULT 0, -- 0% launch rate
    security_deposit_paise BIGINT NOT NULL CHECK (security_deposit_paise >= 0),
    gst_paise BIGINT NOT NULL DEFAULT 0,
    total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise > 0),
    guest_dl_number VARCHAR(30) NOT NULL,
    guest_dl_image_url VARCHAR(512) NOT NULL,
    guest_dl_category VARCHAR(10) NOT NULL,             -- 'MCWG', 'MCWOG', 'LMV'
    dl_verified BOOLEAN NOT NULL DEFAULT FALSE,
    pickup_otp VARCHAR(6),
    return_otp VARCHAR(6),
    status vehicle_booking_status_enum NOT NULL DEFAULT 'PENDING_PAYMENT',
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_veh_booking_times CHECK (end_time > start_time)
);

CREATE INDEX idx_veh_bookings_vehicle ON veh_bookings(vehicle_id, start_time, end_time);
CREATE INDEX idx_veh_bookings_guest ON veh_bookings(guest_user_id);
CREATE INDEX idx_veh_bookings_status ON veh_bookings(status);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Fleet Operator Registration Service**: Implement `VehicleProviderService.registerFleetProfile()`:
  - Validate trade license and scheme license (Rent a Cab / Rent a Motorcycle).
  - Store permit documents on secure private S3 bucket.
- [ ] **Commercial Vehicle Inventory Onboarding**:
  - Implement `VehicleInventoryService.addVehicle()`:
  - Enforce commercial registration plate formatting checks via regex.
  - Compute PostGIS point using `ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)`.
  - Set status to `PENDING_REVIEW` pending backoffice compliance clearance.
- [ ] **Geospatial Discovery API**:
  - Implement `VehicleSearchService.findVehiclesNearby(double lat, double lng, double radiusKm, VehicleCategory category)`:
  - Execute native PostGIS query:
    ```sql
    SELECT v.*, ST_Distance(v.pickup_location, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography) AS distance_meters
    FROM veh_vehicles v
    WHERE v.verification_status = 'APPROVED' AND v.is_available = TRUE
      AND ST_DWithin(v.pickup_location::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radiusMeters)
    ORDER BY distance_meters ASC;
    ```
- [ ] **Driving License Verification Pipeline**:
  - Implement `DlVerificationService.validateDrivingLicense(String dlNumber, VehicleCategory category)`:
  - Validate DL regex and required class (`MCWG` for geared bike, `LMV` for car).
- [ ] **Booking Concurrency & Redlock**:
  - Protect reservation creation using Redis lock: `SET lock:vehicle:{id}:{startDate} NX PX 30000`.
  - Calculate total tariff + security deposit; register two escrow allocations in `pay_escrow_holds`.

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Vehicle Hub Explorer (`/(guest)/rides/page.tsx`)**:
  - Destination quick pickers: "Goa (North/South)", "Jaipur", "Udaipur", "Rishikesh", "Manali".
  - Filter by Category pills: "Scooty", "Motorcycle / Royal Enfield", "Self-Drive SUV / Car".
  - Interactive Leaflet/Map tile overlay displaying depot pins with hourly/daily pricing tags.
- [ ] **Vehicle Detail & DL Upload (`/(guest)/rides/[vehicleId]/page.tsx`)**:
  - Detailed specs: Transmission, Fuel Type, Helmet provision, Included KMs, Security Deposit.
  - Interactive Date-Time picker with pickup/drop duration calculator.
  - DL upload drag-and-drop zone with camera capture for instant mobile uploads.
- [ ] **Fleet Operator Portal (`/(provider)/fleet/page.tsx`)**:
  - Vehicle management list with status tags ("Approved", "Pending Review", "Under Inspection").
  - "Add Commercial Vehicle" multi-step wizard:
    1. RC & Commercial Permit Upload.
    2. Insurance & PUC verification.
    3. Depot PostGIS location picker using map marker drag.
    4. Daily tariff & security deposit setup.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Search Vehicles via PostGIS Proximity
* **Endpoint**: `GET /api/v1/vehicles/search?lat=15.5250&lng=73.8278&radiusKm=15&category=SCOOTY`
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "VEHICLES_FOUND",
  "data": {
    "totalCount": 14,
    "items": [
      {
        "id": "7a1b8c2d-4e5f-4a3b-8c1d-2e3f4a5b6c7d",
        "brand": "Honda",
        "modelName": "Activa 6G (Commercial)",
        "category": "SCOOTY",
        "registrationNumber": "GA-03-Z-8841",
        "transmission": "AUTOMATIC",
        "fuelType": "PETROL",
        "dailyRatePaise": 45000,
        "dailyRateFormatted": "₹450.00",
        "hourlyRatePaise": 5000,
        "securityDepositPaise": 100000,
        "securityDepositFormatted": "₹1,000.00",
        "pickupHubName": "Calangute Beach Central Hub, North Goa",
        "distanceMeters": 1250,
        "rating": 4.88,
        "primaryPhotoUrl": "https://cdn.travellgo.com/vehicles/activa-6g-yellow.jpg",
        "isHelmetIncluded": true
      }
    ]
  }
}
```

### 8.2 Reserve Commercial Vehicle
* **Endpoint**: `POST /api/v1/vehicles/bookings/reserve`
* **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
* **Request Payload**:
```json
{
  "vehicleId": "7a1b8c2d-4e5f-4a3b-8c1d-2e3f4a5b6c7d",
  "startTime": "2026-11-25T09:00:00+05:30",
  "endTime": "2026-11-27T09:00:00+05:30",
  "guestDlNumber": "RJ14 20210087451",
  "guestDlImageUrl": "https://cdn.travellgo.com/dl/rj14-2021-guest.jpg",
  "guestDlCategory": "MCWOG"
}
```
* **Response (HTTP 201 Created)**:
```json
{
  "success": true,
  "code": "VEHICLE_RESERVED",
  "message": "Vehicle hold initiated. Proceed to payment.",
  "data": {
    "bookingReference": "VB-202611-9012",
    "totalHours": 48,
    "rentalFeePaise": 90000,
    "rentalFeeFormatted": "₹900.00",
    "securityDepositPaise": 100000,
    "securityDepositFormatted": "₹1,000.00 (Refundable)",
    "totalPayablePaise": 190000,
    "totalPayableFormatted": "₹1,900.00",
    "razorpayOrderId": "order_NXh83991KLLa",
    "pickupOtp": "782194"
  }
}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `registrationNumber` | String (10–14 chars) | Regex: `^[A-Z]{2}[ -]?[0-9]{2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}$` | `422 UNPROCESSABLE: Invalid registration number` |
| `schemeLicenseType` | Enum | Must be `RENT_A_CAB_1989` or `RENT_A_MOTORCYCLE_1997` | `400 BAD_REQUEST: Commercial license required` |
| `guestDlNumber` | String (15–16 chars) | Must match Indian DL pattern with valid state code | `422 UNPROCESSABLE: Invalid Indian Driving License` |
| `dailyRatePaise` | `BIGINT` | Between ₹200 (20,000 paise) and ₹25,000 (2,500,000 paise) | `400 BAD_REQUEST: Rate outside standard range` |
| `securityDepositPaise` | `BIGINT` | Minimum ₹500 (50,000 paise); Maximum ₹25,000 | `400 BAD_REQUEST: Invalid deposit parameter` |

---

## 10. Security Requirements

1. **Commercial Plate Audit**: Automated background flag checks private plate patterns. Listings require administrative manual clearance of physical RC image showing commercial classification before becoming discoverable.
2. **DL Document Privacy**: Guest Driving License scans are stored in private encrypted S3 buckets with signed URLs expiring in 15 minutes. DL image URLs are accessible only to the vehicle operator assigned to that specific reservation and platform compliance officers.
3. **Escrow Deposit Ring-Fencing**: Security deposits are locked into a dedicated non-commingled escrow account (`LIABILITY_ESCROW_DEPOSIT`) and cannot be accessed for platform working capital.

---

## 11. Testing Strategy

* **Unit Tests**:
  * DL category validation: Verify `MCWOG` passes for Scooty, fails for Royal Enfield Himalayan (`MCWG` required).
  * Tariff calculation: Multi-day vs. hourly duration calculation with deposit addition.
* **Integration Tests**:
  * PostGIS spatial query: Create test vehicles at Baga Beach (15.5553, 73.7517) and Panaji (15.4909, 73.8278); verify distance ordering from Calangute.
  * Concurrency test: Ensure two users attempting to book the same vehicle for overlapping time slots fail gracefully via Redlock.

---

## 12. Acceptance Criteria

1. Only vehicles with verified commercial permits and yellow-plate commercial RCs are approved for marketplace search.
2. Mandatory DL verification prevents guests without correct license categories from confirming bookings.
3. PostGIS search returns vehicles within the requested radius sorted accurately by geographic distance in under 80ms.
4. Security deposits are explicitly separated from rental fees on both guest checkout invoices and escrow balances.
5. Vehicle provider receives booking requests with verified guest credentials and depot pickup scheduling.

---

## 13. Completion Checklist

- [ ] Flyway script `V8__create_vehicle_tables.sql` applied cleanly in PostgreSQL with PostGIS geometry index.
- [ ] Vehicle provider onboarding workflow implemented with document upload pipelines.
- [ ] Driving License validation engine tested against Indian state formats.
- [ ] Spatial query API benchmarked with 10,000 mock vehicles across top Indian tourist cities.
- [ ] Next.js 15 ride explorer and depot map integration completed.
