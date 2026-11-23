# Phase 10: Digital Vehicle Handover, Return & Deposit Refund Protocol

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-10-VEHICLE-HANDOVER`  
**Target Milestone**: Operational Logistics & Asset Protection  
**Author**: Principal Software Architect & Mobility Operations Lead  

---

## 1. Objective

Design, implement, and deploy the Digital Handover and Return Inspection Protocol for the Indian Travelgo vehicle marketplace. This mission-critical workflow protects vehicle fleet operators and travelers across India by digitizing the entire vehicle pickup and return lifecycle. The protocol mandates an interactive mobile inspection interface that records 4 mandatory condition photos (front, back, left, right), logs odometer readings and fuel gauge percentages, documents pre-existing scratches/dents, requires customer OTP authorization at pickup, conducts a structured return inspection, supports damage claim arbitration, and automatically triggers Razorpay security deposit escrow refunds within 24 hours of successful return.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Digital Pickup Handover Protocol**: Provider mobile inspection capture uploading 4 vehicle condition photos, odometer reading, fuel level percentage, pre-existing scratch notes, and helmet issuance confirmation.
* **Customer Pickup Authorization via OTP**: 6-digit cryptographic OTP verification confirming physical custody and acceptance of condition.
* **Digital Return Inspection Protocol**: Post-rental inspection logging return odometer, return fuel level, 4 new condition photos, and fuel difference calculations.
* **Damage Incident Logging**: Structured damage reporting with visual evidence, repair estimate quotes, and deposit withholding requests.
* **Automated 24-Hour Deposit Refund Engine**: Scheduled job triggering full security deposit refund via Razorpay Refund API when no damage claim is lodged within 24 hours of return.
* **Dispute Escalation Workflow**: Immediate freezing of security deposit escrow upon damage claim filing, routing case to Admin Arbitration Backoffice.

### Out-of-Scope
* Hardware IoT telematics / OBD-II dongle integration (Phase 10 relies on digital photo and provider/guest verification).
* On-road breakdown towing dispatch (covered under road assistance partnership hotline).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 07**: Payment engine, escrow holds (`pay_escrow_holds`), and Razorpay Refund API client.
* **Phase 09**: Vehicle rental inventory, commercial fleet provider onboarding, and booking workflow (`veh_bookings`, `veh_vehicles`).

---

## 4. Business Logic & Rules

### 4.1 Digital Pickup Protocol Lifecycle
```
Guest Arrives at Pickup Hub
       │
       ▼
Provider Opens Mobile Handover Interface (/(provider)/handover/[bookingId])
       │
       ▼
Provider Uploads 4 Mandatory Inspection Photos (Front, Back, Left, Right)
       │
Provider Enters Starting Odometer KM & Fuel % (e.g., 14,250 KM, 100%)
       │
Provider Marks Pre-Existing Scratches/Dents & Confirms Helmet Issuance
       │
       ▼
System Generates Handover Agreement Summary
       │
Guest Verifies Condition on Their Phone & Provides 6-Digit Pickup OTP
       │
       ▼
Provider Enters OTP -> Booking Status Transitions to ACTIVE_RENTAL
```

### 4.2 Digital Return Protocol Lifecycle
1. **Return Arrival**: Guest returns vehicle to depot at or before agreed `end_time`.
2. **Provider Return Inspection**: Provider captures 4 new condition photos, enters ending odometer reading, and records ending fuel percentage.
3. **Condition Comparison**: System compares start vs. return fuel level:
   * If return fuel is lower than start fuel by $>10\%$, provider may deduct refueling charges at prevailing local petrol rates + ₹150 convenience fee.
4. **Clean Return Path**: If no physical damage or major fuel deficit is reported:
   * Booking status transitions to `RETURN_INSPECTED` $\to$ `COMPLETED`.
   * Deposit escrow hold timer starts: $T_{\text{refund}} = \text{Return Time} + 24\text{ hours}$.
   * At $T_{\text{refund}}$, automated cron triggers 100% deposit refund back to guest's original payment source (UPI/Card).
5. **Damage Incident Path**:
   * If provider marks "Damage Detected", provider must upload detailed damage photos, description, and repair quote.
   * Deposit escrow hold is immediately placed in `DISPUTED` state, preventing automated refund.
   * Case is flagged in Admin Backoffice for mandatory dispute resolution within 72 hours.

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Migration Script: `V9__create_handover_tables.sql`

```sql
-- ============================================================================
-- Migration: V9__create_handover_tables.sql
-- Description: Vehicle Digital Handover, Inspection Photos, and Damage Claims
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE inspection_type_enum AS ENUM ('PICKUP_HANDOVER', 'RETURN_INSPECTION');
CREATE TYPE photo_perspective_enum AS ENUM ('FRONT', 'BACK', 'LEFT_SIDE', 'RIGHT_SIDE', 'ODOMETER_DASH', 'DAMAGE_DETAIL');
CREATE TYPE damage_claim_status_enum AS ENUM ('CLAIMED', 'UNDER_INVESTIGATION', 'RESOLVED_REFUNDED', 'RESOLVED_DEDUCTED', 'REJECTED');

-- 2. Vehicle Handover & Return Inspection Records
CREATE TABLE veh_inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES veh_bookings(id) ON DELETE RESTRICT,
    inspection_type inspection_type_enum NOT NULL,
    inspector_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    odometer_reading_km INTEGER NOT NULL CHECK (odometer_reading_km >= 0),
    fuel_level_percent INTEGER NOT NULL CHECK (fuel_level_percent BETWEEN 0 AND 100),
    helmets_issued INTEGER NOT NULL DEFAULT 1 CHECK (helmets_issued BETWEEN 0 AND 2),
    helmets_returned INTEGER CHECK (helmets_returned BETWEEN 0 AND 2),
    pre_existing_damage_notes TEXT,
    return_damage_notes TEXT,
    fuel_charge_deduction_paise BIGINT NOT NULL DEFAULT 0 CHECK (fuel_charge_deduction_paise >= 0),
    late_return_penalty_paise BIGINT NOT NULL DEFAULT 0 CHECK (late_return_penalty_paise >= 0),
    guest_otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
    otp_verified_at TIMESTAMPTZ,
    deposit_refund_scheduled_at TIMESTAMPTZ,             -- Set upon clean return inspection + 24h
    deposit_refunded_at TIMESTAMPTZ,
    deposit_refund_reference VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_booking_inspection_type UNIQUE (booking_id, inspection_type)
);

CREATE INDEX idx_veh_inspections_booking ON veh_inspections(booking_id);
CREATE INDEX idx_veh_inspections_refund ON veh_inspections(deposit_refund_scheduled_at, deposit_refunded_at);

-- 3. Inspection Photos (4 Perspectives + Dashboard)
CREATE TABLE veh_inspection_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inspection_id UUID NOT NULL REFERENCES veh_inspections(id) ON DELETE CASCADE,
    perspective photo_perspective_enum NOT NULL,
    photo_url VARCHAR(512) NOT NULL,
    caption TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inspection_photos_record ON veh_inspection_photos(inspection_id);

-- 4. Vehicle Damage Claims
CREATE TABLE veh_damage_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES veh_bookings(id) ON DELETE RESTRICT,
    inspection_id UUID NOT NULL REFERENCES veh_inspections(id) ON DELETE RESTRICT,
    claimed_by_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    damage_description TEXT NOT NULL,
    estimated_repair_cost_paise BIGINT NOT NULL CHECK (estimated_repair_cost_paise > 0),
    deducted_deposit_amount_paise BIGINT NOT NULL DEFAULT 0,
    refunded_deposit_amount_paise BIGINT NOT NULL DEFAULT 0,
    status damage_claim_status_enum NOT NULL DEFAULT 'CLAIMED',
    repair_estimate_invoice_url VARCHAR(512),
    admin_notes TEXT,
    resolved_by_admin_id UUID REFERENCES auth_users(id),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_damage_claims_booking ON veh_damage_claims(booking_id);
CREATE INDEX idx_veh_damage_claims_status ON veh_damage_claims(status);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Pickup Inspection Endpoint**: Implement `VehicleHandoverService.recordPickupHandover()`:
  - Validate that 4 mandatory photos (`FRONT`, `BACK`, `LEFT_SIDE`, `RIGHT_SIDE`) and 1 `ODOMETER_DASH` photo are present.
  - Store odometer and fuel gauge values.
  - Verify guest's 6-digit pickup OTP against hashed reservation token.
  - Transition `veh_bookings.status = 'ACTIVE_RENTAL'`.
- [ ] **Return Inspection Endpoint**: Implement `VehicleHandoverService.recordReturnInspection()`:
  - Validate 4 mandatory return photos.
  - Compare odometer reading with pickup ($KM_{\text{return}} \ge KM_{\text{pickup}}$).
  - Compute fuel variance and auto-calculate fuel penalty if $>10\%$ deficit.
  - If no damage claimed:
    - Set `veh_inspections.deposit_refund_scheduled_at = NOW() + INTERVAL '24 hours'`.
    - Transition booking status to `RETURN_INSPECTED`.
- [ ] **Damage Claim Submission**: Implement `VehicleHandoverService.fileDamageClaim()`:
  - Freeze security deposit escrow hold (`pay_escrow_holds.status = 'DISPUTED'`).
  - Create `veh_damage_claims` record and trigger alert to platform arbitration queue.
- [ ] **Automated Deposit Refund Scheduler**:
  - Implement `@Scheduled(cron = "0 */15 * * * *")` (every 15 minutes) `DepositRefundScheduler`:
  - Query `veh_inspections` where `deposit_refund_scheduled_at <= NOW()` AND `deposit_refunded_at IS NULL`.
  - Verify that no active `veh_damage_claims` exist for the booking.
  - Invoke Razorpay Refund API (`POST /v1/payments/{paymentId}/refund`) for the security deposit paise amount.
  - Mark `deposit_refunded_at = NOW()` and post balancing entries to ledger (`LIABILITY_ESCROW_DEPOSIT` debit, `ASSET_ESCROW_BANK` credit).

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Provider Pickup Inspection Flow (`/(provider)/handover/[bookingId]/pickup/page.tsx`)**:
  - Mobile-first step wizard designed for depot attendants on Android/iOS smartphones.
  - 4-quadrant photo capture camera component with visual silhouettes (Front, Rear, Left, Right).
  - Odometer & Fuel gauge sliders/inputs with dashboard snapshot upload.
  - Guest OTP entry keypad with instant confirmation trigger.
- [ ] **Guest Pickup Acceptance Modal (`/(guest)/rides/[bookingId]/pickup-modal.tsx`)**:
  - Displays submitted photos, initial odometer, and fuel gauge.
  - Shows bold 6-digit OTP to give to the provider once satisfied with vehicle condition.
- [ ] **Provider Return Inspection Flow (`/(provider)/handover/[bookingId]/return/page.tsx`)**:
  - Side-by-side comparison of Pickup vs. Return photos.
  - Damage declaration checkbox triggering repair quote upload drawer.
  - Instant summary of any fuel deduction or late return charges.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Submit Pickup Handover Inspection
* **Endpoint**: `POST /api/v1/vehicles/inspections/pickup`
* **Headers**: `Authorization: Bearer <jwt_provider>`
* **Request Payload**:
```json
{
  "bookingId": "a2b3c4d5-e6f7-4890-a1b2-c3d4e5f6a7b8",
  "odometerReadingKm": 14250,
  "fuelLevelPercent": 100,
  "helmetsIssued": 2,
  "preExistingDamageNotes": "Minor 2cm scratch on left front mudguard",
  "photos": [
    {"perspective": "FRONT", "photoUrl": "https://cdn.travellgo.com/insp/front_pickup_14250.jpg"},
    {"perspective": "BACK", "photoUrl": "https://cdn.travellgo.com/insp/back_pickup_14250.jpg"},
    {"perspective": "LEFT_SIDE", "photoUrl": "https://cdn.travellgo.com/insp/left_pickup_14250.jpg"},
    {"perspective": "RIGHT_SIDE", "photoUrl": "https://cdn.travellgo.com/insp/right_pickup_14250.jpg"},
    {"perspective": "ODOMETER_DASH", "photoUrl": "https://cdn.travellgo.com/insp/dash_pickup_14250.jpg"}
  ],
  "guestOtp": "782194"
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "PICKUP_INSPECTION_COMPLETED",
  "message": "Pickup inspection verified. Vehicle is now in ACTIVE_RENTAL.",
  "data": {
    "inspectionId": "4c5d6e7f-8a9b-0c1d-2e3f-4a5b6c7d8e9f",
    "bookingStatus": "ACTIVE_RENTAL",
    "pickupTimestamp": "2026-11-25T09:15:32+05:30"
  }
}
```

### 8.2 Submit Return Inspection (Clean Return)
* **Endpoint**: `POST /api/v1/vehicles/inspections/return`
* **Headers**: `Authorization: Bearer <jwt_provider>`
* **Request Payload**:
```json
{
  "bookingId": "a2b3c4d5-e6f7-4890-a1b2-c3d4e5f6a7b8",
  "odometerReadingKm": 14480,
  "fuelLevelPercent": 95,
  "helmetsReturned": 2,
  "hasDamage": false,
  "photos": [
    {"perspective": "FRONT", "photoUrl": "https://cdn.travellgo.com/insp/front_ret_14480.jpg"},
    {"perspective": "BACK", "photoUrl": "https://cdn.travellgo.com/insp/back_ret_14480.jpg"},
    {"perspective": "LEFT_SIDE", "photoUrl": "https://cdn.travellgo.com/insp/left_ret_14480.jpg"},
    {"perspective": "RIGHT_SIDE", "photoUrl": "https://cdn.travellgo.com/insp/right_ret_14480.jpg"}
  ]
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "RETURN_INSPECTION_COMPLETED",
  "message": "Vehicle returned in satisfactory condition. Security deposit refund scheduled.",
  "data": {
    "inspectionId": "9f8e7d6c-5b4a-3c2d-1e0f-9a8b7c6d5e4f",
    "totalKmDriven": 230,
    "bookingStatus": "RETURN_INSPECTED",
    "depositRefundScheduledAt": "2026-11-28T10:00:00+05:30",
    "refundableDepositPaise": 100000,
    "refundableDepositFormatted": "₹1,000.00"
  }
}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `photos` | Array of Objects | Must contain exactly the 4 mandatory perspectives (`FRONT`, `BACK`, `LEFT_SIDE`, `RIGHT_SIDE`) | `400 BAD_REQUEST: Incomplete inspection photos` |
| `odometerReadingKm` (Return) | Integer | Must be $\ge$ pickup odometer reading | `400 BAD_REQUEST: Return odometer cannot be less than pickup` |
| `fuelLevelPercent` | Integer | Between 0 and 100 | `422 UNPROCESSABLE: Invalid fuel percentage` |
| `guestOtp` | String (6 digits) | Must match generated pickup authorization OTP | `401 UNAUTHORIZED: Invalid customer OTP` |
| `helmetsIssued` / `Returned` | Integer | 0, 1, or 2 | `400 BAD_REQUEST: Helmet count out of range` |

---

## 10. Security Requirements

1. **Tamper-Resistant Photo Metadata**: Inspection photos uploaded via S3 presigned URLs require EXIF timestamp validation to prevent reuse of archival photos.
2. **Dual-Custody OTP Validation**: Handover cannot complete without the traveler's explicit consent via OTP. The operator cannot unilaterally mark a vehicle as handed over.
3. **Escrow Dispute Lock**: Any filed damage claim instantly flags the escrow record as `DISPUTED`, mathematically barring automated deposit release scripts from dispatching funds until administrative resolution.

---

## 11. Testing Strategy

* **Unit Tests**:
  * Distance calculation: Verify $KM_{\text{driven}} = KM_{\text{return}} - KM_{\text{pickup}}$.
  * Fuel penalty calculation: Verify that return fuel at 80% when started at 100% applies correct fuel charge.
* **Integration Tests**:
  * End-to-end handover flow: Booking confirmed $\to$ Pickup inspection with valid OTP $\to$ Return inspection with clean bill $\to$ Advance mock time by 24 hours $\to$ Execute `DepositRefundScheduler` $\to$ Verify Razorpay refund call and ledger balance.
  * Damage claim flow: Verify that filing a claim blocks the scheduler and holds deposit in escrow.

---

## 12. Acceptance Criteria

1. Pickup handover strictly enforces 4 directional photos and odometer photo before accepting customer OTP.
2. Providing an incorrect customer OTP rejects the handover attempt and leaves booking in `CONFIRMED` state.
3. Clean return inspections schedule deposit refund exactly 24 hours in the future.
4. Damage claims halt deposit release, snapshot evidence, and alert admin arbitrators.
5. All refunded deposits write compensating entries to `pay_ledger_entries` ensuring perfect balance.

---

## 13. Completion Checklist

- [ ] Flyway script `V9__create_handover_tables.sql` applied.
- [ ] Mobile inspection photo upload pipeline verified on low-bandwidth simulated mobile networks (3G/4G).
- [ ] Customer OTP verification logic secured against brute-force attacks.
- [ ] Deposit refund scheduler automated job tested with WireMock Razorpay Refund endpoint.
- [ ] Next.js 15 mobile handover screens tested for responsive touch viewports.
