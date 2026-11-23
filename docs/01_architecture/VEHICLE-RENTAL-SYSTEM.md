# Vehicle Rental Marketplace System Architecture

**Platform**: Indian Travelgo  
**Document Reference**: `ARCH-VEH-003`  
**Revision**: `2.4.0`  
**Status**: `APPROVED / PRODUCTION-READY`  
**Statutory Foundation**: Motor Vehicles Act 1988, Rent a Cab Scheme 1989, Rent a Motorcycle Scheme 1997  

---

## 1. Executive Summary & Legal Compliance Framework

The vehicle rental marketplace in India operates under strict statutory mandates enforced by state Regional Transport Offices (RTOs) and the Ministry of Road Transport and Highways (MoRTH). Unlicensed peer-to-peer (P2P) renting of private vehicles is illegal and subject to vehicle impoundment and non-claimable commercial insurance claims.

Indian Travelgo is architected **exclusively for licensed commercial fleet operators**.

```
+-------------------------------------------------------------------------------------------------------+
|                                    LEGAL CLASSIFICATION COMPLIANCE                                    |
+-------------------------------------------------------------------------------------------------------+
|  ALLOWED & SUPPORTED:                                                                                 |
|  [x] Commercial Two-Wheelers: Yellow letters on Black background (Rent a Motorcycle Scheme 1997)      |
|  [x] Commercial Self-Drive Four-Wheelers: Yellow on Black (Rent a Cab Scheme 1989)                    |
|                                                                                                       |
|  PROHIBITED & REJECTED AT ONBOARDING:                                                                 |
|  [X] Private White-Plate Two-Wheelers / Cars (Black letters on White plate - Section 66 MVA 1988)     |
|  [X] Private Green-Plate Non-Transport Electric Vehicles (Commercial EV yellow-on-green allowed)       |
+-------------------------------------------------------------------------------------------------------+
```

### 1.1 Why Peer-to-Peer (P2P) White-Plate Rentals Are Prohibited

1. **Section 66 & Section 192A of the Motor Vehicles Act 1988**: Using a private vehicle for commercial hire without a valid transport permit is a cognizable criminal offense punishable by fines up to ₹10,000 and vehicle seizure.
2. **Total Invalidation of Insurance Policies**: All private motor insurance contracts (IRDAI General Insurance guidelines) explicitly exclude "use for hire or reward". In the event of a fatal accident or crash, third-party liability falls entirely on the platform and vehicle owner.
3. **Police Extortion & Seizure Risk**: Police check-posts in tourist epicenters (e.g., Goa, Manali, Leh Ladakh) aggressively impound white-plate vehicles driven by tourists, ruining customer vacations.

---

## 2. Vehicle Marketplace Architecture & State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Operator Adds Vehicle
    DRAFT --> PENDING_VERIFICATION : Submits RC, Permit & Insurance
    PENDING_VERIFICATION --> VERIFIED : Admin Approves Commercial Docs
    PENDING_VERIFICATION --> REJECTED : Invalid / White Plate Detected
    
    VERIFIED --> AVAILABLE : Activated by Provider
    AVAILABLE --> RESERVED : Guest Books & Locks Deposit
    
    RESERVED --> HANDOVER_IN_PROGRESS : Renter Arrives at Hub
    HANDOVER_IN_PROGRESS --> ON_TRIP : 4-Angle Photos + Odometer + OTP Signed
    
    ON_TRIP --> RETURN_IN_PROGRESS : Renter Drops Vehicle
    RETURN_IN_PROGRESS --> RETURN_INSPECTED : Return Photos + Odometer + Fuel Logged
    
    RETURN_INSPECTED --> COMPLETED_NO_DAMAGE : Provider & Renter Sign Clear OTP
    RETURN_INSPECTED --> DAMAGE_DISPUTED : New Scratches / Fuel Deficit Reported
    
    COMPLETED_NO_DAMAGE --> [*] : Deposit Auto-Refunded within 24 Hours
    DAMAGE_DISPUTED --> ARBITRATION : Platform Admin Reviews Baseline Photos
    ARBITRATION --> [*] : Adjusted Deposit Refund / Deduction
```

---

## 3. Driving License (DL) Mandatory Verification Pipeline

Before any vehicle booking can be finalized or vehicle unlocked, the customer must pass the DL Verification Pipeline:

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Customer / Renter
    participant Web as Next.js Web/Mobile App
    participant Spring as Monolith Backend
    participant S3 as AWS S3 Storage Vault
    participant DLService as DL OCR & Verification Worker
    participant DB as PostgreSQL 16

    Guest->>Web: Uploads Driving License (Front & Back)
    Web->>Spring: POST /api/v1/user/dl/presigned-url
    Spring-->>Web: Secure S3 Presigned Upload URL
    Web->>S3: PUT Image directly (AES-256 encrypted)
    Web->>Spring: POST /api/v1/user/dl/submit (DL Number, DOB, S3 Keys)
    Spring->>DB: Record DL status = 'PENDING_VERIFICATION'
    
    Spring->>DLService: Verify against Parivahan Sarathi API / OCR Validation
    alt Valid Commercial/Light Motor Vehicle (LMV) / Motorcycle with Gear (MCWG)
        DLService-->>Spring: Valid (Class: MCWG/LMV, Expiry > Trip End)
        Spring->>DB: UPDATE user_kyc SET dl_status = 'VERIFIED'
        Spring-->>Web: Real-time Notification: DL Verified
    else Invalid DL or Class Mismatch (e.g., trying to rent Thar on MCWG)
        DLService-->>Spring: Invalid / Expired / Category Incompatible
        Spring->>DB: UPDATE user_kyc SET dl_status = 'REJECTED'
        Spring-->>Web: DL Verification Failed: Incompatible vehicle license class
    end
```

---

## 4. Security Deposit Escrow Architecture

Vehicle rentals mandate a security deposit (ranging from ₹1,000 for Scooties to ₹10,000 for 4x4 SUVs) to cover minor damages, traffic fines (e-challans), or fuel shortfalls.

### 4.1 Escrow Lifecycle & 24-Hour Automated Refund Engine

1. **Pre-Trip Authorization / Escrow Ingestion**:
   - The security deposit is collected alongside the rental fee at Razorpay checkout.
   - The deposit funds are isolated in an internal Platform Escrow Ledger (`pay_escrow_deposits`).
   - The fleet provider **never receives the deposit funds into their bank account**. This eliminates host extortion.
2. **Trip Completion & Clean Inspection**:
   - Once both renter and provider enter their confirmation OTPs at return, the booking transitions to `COMPLETED_NO_DAMAGE`.
3. **Automated Refund Trigger**:
   - A Spring `@Scheduled` background worker scans for bookings completed > 24 hours ago with zero open dispute flags.
   - The payment module executes an automated Razorpay partial refund to the customer's original payment source (UPI / Card).

```
                     ESCROW LIFECYCLE (24-HR SETTLEMENT)
[Customer UPI] --(₹2,000 Deposit)--> [Razorpay Escrow Ingestion]
                                               |
                                     [pay_escrow_deposits]
                                               |
                     +-------------------------+-------------------------+
                     | (Case A: No Damage)                               | (Case B: Damage Claim)
                     v                                                   v
           [Handover OTP Signed]                              [Provider Disputes Damage]
                     |                                                   |
           [Wait 24-Hour Grace]                               [Admin Dispute Arbitration]
                     |                                                   |
           [Automated Full UPI Refund]                        [Partial Deduction + Remainder Refund]
```

---

## 5. Digital Handover & Return Protocol

To completely eliminate disputes over "who caused which scratch", the platform enforces a strict, mobile-first inspection protocol prior to physical key handover.

### 5.1 Pre-Trip Handover Inspection Flow
1. **Four-Angle Timestamped Photos**:
   - Front Angle (capturing license plate, headlight, windshield)
   - Rear Angle (capturing taillight, bumper, exhaust)
   - Left Side (capturing mirrors, doors, side panels, tires)
   - Right Side (capturing side panels, exhaust guard, rim condition)
2. **Odometer Reading Photo & Metric**:
   - High-resolution close-up photo of the digital/analog cluster.
   - Integer kilometer reading recorded (e.g., `42,350 km`).
3. **Fuel Level / Battery State-of-Charge (SoC)**:
   - Percentage recorded (e.g., `100%`, `75%`, `50%`, `25%`).
4. **Pre-Existing Blemish Tagging**:
   - Provider taps an interactive vehicle diagram to tag pre-existing dents with notes and photo attachments.
5. **Customer OTP Signing**:
   - A 6-digit OTP is sent via Fast2SMS to the customer's verified mobile phone.
   - The provider enters this OTP on their screen to lock the inspection record. The vehicle cannot be legally handed over without this OTP.

---

## 6. Complete Database DDL (`V004__create_vehicle_rental_tables.sql`)

```sql
-- 1. Vehicle Fleet Inventory
CREATE TABLE veh_inventory (
    id BIGSERIAL PRIMARY KEY,
    provider_id BIGINT NOT NULL REFERENCES user_profiles(id),
    destination_id BIGINT NOT NULL REFERENCES loc_destinations(id),
    rental_hub_id BIGINT REFERENCES loc_rental_hubs(id),
    
    -- Vehicle Classification
    vehicle_type VARCHAR(50) NOT NULL, -- 'SCOOTER', 'MOTORCYCLE', 'SELF_DRIVE_CAR'
    make VARCHAR(50) NOT NULL,          -- 'Honda', 'Royal Enfield', 'Mahindra'
    model_name VARCHAR(100) NOT NULL,   -- 'Activa 6G', 'Classic 350', 'Thar 4x4'
    year_of_manufacture INT NOT NULL,
    transmission VARCHAR(20) NOT NULL,  -- 'AUTOMATIC', 'MANUAL'
    fuel_type VARCHAR(20) NOT NULL,     -- 'PETROL', 'DIESEL', 'ELECTRIC'
    engine_capacity_cc INT,             -- 110, 349, 1997
    
    -- Statutory & Registration Data
    registration_number VARCHAR(20) NOT NULL UNIQUE, -- 'GA-03-Z-9821'
    plate_color VARCHAR(30) NOT NULL DEFAULT 'YELLOW_ON_BLACK', -- Enforced commercial
    rc_smartcard_doc_url VARCHAR(500) NOT NULL,
    commercial_permit_number VARCHAR(100) NOT NULL,
    commercial_permit_expiry DATE NOT NULL,
    insurance_policy_number VARCHAR(100) NOT NULL,
    insurance_expiry DATE NOT NULL,
    puc_certificate_expiry DATE NOT NULL,
    is_commercial_permit_verified BOOLEAN NOT NULL DEFAULT FALSE,

    -- Pricing in Paise (BIGINT)
    daily_rate_paise BIGINT NOT NULL,              -- e.g. 50000 = ₹500.00
    hourly_rate_paise BIGINT NOT NULL DEFAULT 0,
    security_deposit_paise BIGINT NOT NULL,        -- e.g. 200000 = ₹2,000.00
    extra_km_charge_paise BIGINT NOT NULL DEFAULT 500, -- ₹5.00 per extra km
    free_km_per_day INT NOT NULL DEFAULT 150,

    -- Real-time State & Coordinates
    status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'RESERVED', 'ON_TRIP', 'MAINTENANCE'
    current_odometer_km INT NOT NULL DEFAULT 0,
    current_fuel_percentage INT NOT NULL DEFAULT 100,
    current_coordinate GEOGRAPHY(Point, 4326) NOT NULL,
    
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Vehicle Bookings
CREATE TABLE book_veh_reservations (
    id BIGSERIAL PRIMARY KEY,
    booking_reference VARCHAR(32) NOT NULL UNIQUE, -- e.g. 'BK-VEH-202611-9876'
    renter_id BIGINT NOT NULL REFERENCES user_profiles(id),
    vehicle_id BIGINT NOT NULL REFERENCES veh_inventory(id),
    
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_hub_id BIGINT REFERENCES loc_rental_hubs(id),
    dropoff_hub_id BIGINT REFERENCES loc_rental_hubs(id),
    
    -- Monetary Breakdown in Paise
    base_rental_paise BIGINT NOT NULL,
    convenience_fee_paise BIGINT NOT NULL DEFAULT 0,
    gst_paise BIGINT NOT NULL DEFAULT 0,
    security_deposit_paise BIGINT NOT NULL,
    total_amount_paise BIGINT NOT NULL,
    
    -- Verified License Lock
    renter_dl_number VARCHAR(50) NOT NULL,
    renter_dl_expiry DATE NOT NULL,
    
    -- State Machine
    status VARCHAR(30) NOT NULL DEFAULT 'CONFIRMED', -- 'CONFIRMED', 'HANDOVER_IN_PROGRESS', 'ON_TRIP', 'RETURN_IN_PROGRESS', 'COMPLETED', 'DISPUTED', 'CANCELLED'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Digital Handover & Return Inspection Protocols
CREATE TABLE veh_handover_inspections (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES book_veh_reservations(id),
    inspection_stage VARCHAR(20) NOT NULL, -- 'HANDOVER', 'RETURN'
    inspector_id BIGINT NOT NULL REFERENCES user_profiles(id), -- Provider Staff
    
    -- 4 Mandatory Visual Inspection Angles
    photo_front_url VARCHAR(500) NOT NULL,
    photo_rear_url VARCHAR(500) NOT NULL,
    photo_left_url VARCHAR(500) NOT NULL,
    photo_right_url VARCHAR(500) NOT NULL,
    photo_odometer_url VARCHAR(500) NOT NULL,
    
    odometer_km INT NOT NULL,
    fuel_percentage INT NOT NULL, -- 0 - 100
    existing_damages_json JSONB DEFAULT '[]'::jsonb,
    
    -- OTP Signing Cryptographic Audit
    customer_signing_otp_hash VARCHAR(128) NOT NULL,
    otp_verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
    inspection_notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Security Deposit Escrow Ledgers
CREATE TABLE pay_escrow_deposits (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL UNIQUE REFERENCES book_veh_reservations(id),
    renter_id BIGINT NOT NULL REFERENCES user_profiles(id),
    held_amount_paise BIGINT NOT NULL,
    deducted_amount_paise BIGINT NOT NULL DEFAULT 0,
    refunded_amount_paise BIGINT NOT NULL DEFAULT 0,
    escrow_status VARCHAR(30) NOT NULL DEFAULT 'HELD', -- 'HELD', 'REFUND_PENDING', 'REFUNDED_FULL', 'PARTIALLY_SETTLED', 'FORFEITED'
    razorpay_payment_id VARCHAR(100) NOT NULL,
    razorpay_refund_id VARCHAR(100),
    auto_refund_scheduled_at TIMESTAMP WITH TIME ZONE,
    refunded_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Damage Disputes & Arbitration
CREATE TABLE veh_damage_disputes (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES book_veh_reservations(id),
    handover_inspection_id BIGINT NOT NULL REFERENCES veh_handover_inspections(id),
    return_inspection_id BIGINT NOT NULL REFERENCES veh_handover_inspections(id),
    
    claimed_amount_paise BIGINT NOT NULL,
    approved_deduction_paise BIGINT DEFAULT 0,
    provider_dispute_notes TEXT NOT NULL,
    renter_rebuttal_notes TEXT,
    damage_photo_urls JSONB NOT NULL,
    
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'UNDER_REVIEW', 'RESOLVED_PROVIDER_FAVOR', 'RESOLVED_RENTER_FAVOR', 'SETTLED'
    arbitrated_by_admin_id BIGINT REFERENCES user_profiles(id),
    arbitration_decision_notes TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Fast Access
CREATE INDEX idx_veh_inventory_hub ON veh_inventory(rental_hub_id);
CREATE INDEX idx_veh_inventory_status ON veh_inventory(status);
CREATE INDEX idx_veh_inventory_coord ON veh_inventory USING GIST(current_coordinate);
CREATE INDEX idx_veh_book_ref ON book_veh_reservations(booking_reference);
CREATE INDEX idx_veh_escrow_status ON pay_escrow_deposits(escrow_status);
```

---

## 7. Damage Dispute Arbitration Workflow

```mermaid
flowchart TD
    A["Return Inspection Discovers New Damage"] --> B["Provider Submits Dispute Claim with Photo Evidence"]
    B --> C["Escrow Status Changes from HELD to DISPUTED"]
    C --> D["24-Hour Auto-Refund Timer Frozen"]
    D --> E["Customer Notified via WhatsApp/SMS to Submit Rebuttal (12h window)"]
    E --> F{"Platform Admin Arbitrates"}
    
    F -->|"Pre-existing scratch matched in Handover Photo"| G["Renter Exonerated: Full Deposit Refund Released"]
    F -->|"Legitimate New Damage Confirmed"| H["Standardized Cost Matrix Applied (e.g. Broken Mirror: ₹450)"]
    
    H --> I["Deposit Deducted: ₹450 to Provider, Remaining ₹1,550 Refunded to Customer"]
    G --> J["Case Closed in Audit Log"]
    I --> J
```

This airtight, fully compliant architecture guarantees safe, legally protected, dispute-minimized two-wheeler and four-wheeler rentals across India.

---

*End of Vehicle Rental Marketplace Specification.*
