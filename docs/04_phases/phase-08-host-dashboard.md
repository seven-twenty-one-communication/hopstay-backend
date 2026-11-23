# Phase 08: Host Management Portal & Calendar Revenue Engine

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-08-HOST-PORTAL`  
**Target Milestone**: Host Partner Operations  
**Author**: Principal Software Architect & Core Marketplace Team  

---

## 1. Objective

Deliver a comprehensive Host Management Portal within the Next.js 15 application (`/(host)` route group) and Spring Boot backend. The portal empowers accommodation hosts across India (operating boutique Havelis in Rajasthan, Houseboats in Alleppey, Homestays in Coorg, and Villas in North Goa) to manage listings, track live gross and net earnings, monitor escrow disbursements, verify guest check-ins securely, adjust calendar availability, configure seasonal festive pricing overrides (Diwali, Pushkar Fair, New Year, Summer rush), and set up verified bank account / UPI payout profiles.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Host Financial Dashboard**: Visual analytics for gross revenue, 8% platform fee deductions, Section 194-O (1%) TDS withholdings, escrow pipeline status, and past payout settlements with downloadable monthly GST statements.
* **Reservation Operations**: Real-time incoming reservations stream, guest communication channel, and secure guest check-in verification mechanism (triggering the 24-hour escrow release countdown).
* **Interactive Calendar Availability Matrix**: Multi-room month/year grid allowing hosts to toggle block/unblock dates, set customized per-night rates, and apply minimum length-of-stay (LoS) rules.
* **Seasonal Festive Pricing Engine**: Rule-based pricing multipliers and absolute overrides for high-demand Indian calendar periods (Diwali, Holi, Christmas/New Year, Dussehra, regional festivals).
* **Payout Account Management**: Configuration of host bank accounts (IFSC verification) and UPI VPAs with automated penny-drop validation before fund disbursement.

### Out-of-Scope
* Cross-border remittances or non-INR bank accounts (strictly Indian Scheduled Banks and NPCI UPI handles).
* Offline walk-in property management system (PMS) sync via channel manager XML protocols (reserved for future enterprise phase).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 04–05**: Accommodation listings and inventory schema (`prop_properties`, `prop_rooms`, `prop_amenities`).
* **Phase 06**: Guest booking management and status transition lifecycle (`book_accommodation_bookings`).
* **Phase 07**: Financial core, escrow ledger (`pay_escrow_holds`, `pay_ledger_entries`), and payout disbursement pipeline.

---

## 4. Business Logic & Rules

### 4.1 Host Earnings & Escrow Accounting
* **Gross Tariff**: Sum of nightly room charges collected from the guest before GST.
* **Platform Commission**: Default 8% deducted from gross tariff.
* **TDS Section 194-O**: 1% deducted from gross tariff and credited to platform TDS ledger.
* **Net Host Payout**:
$$\text{Net Payout} = \text{Gross Tariff} - (\text{Platform Commission} + \text{Commission 18\% GST}) - \text{TDS (1\%)}$$
* **Escrow Release Window**: Earnings for any reservation remain in `HELD` status until $T_{\text{checkin}} + 24\text{ hours}$. If no dispute is raised by the guest, the hold shifts to `ELIGIBLE_FOR_RELEASE` and settles on the next automated banking payout cycle.

### 4.2 Check-in Verification Action
* When a guest arrives at the property, the host verifies physical arrival either via:
  1. **6-Digit Check-in OTP**: Sent to guest's registered WhatsApp/SMS upon booking confirmation; entered by host into the portal.
  2. **Host Instant Acknowledgment**: Host confirms check-in directly on portal if guest presents physical government ID matching booking records.
* Executing check-in transitions booking status to `CHECKED_IN` and stamps `service_fulfillment_time = NOW()` on the associated escrow hold record.

### 4.3 Seasonal Festive Pricing Engine
Indian leisure travel experiences intense demand spikes during regional and national festivals. Hosts can configure rule-based seasonal overrides:
* **Multiplier Mode**: e.g., Base rate $\times 1.75$ for Diwali week (October 28 – November 05).
* **Flat Rate Mode**: e.g., Flat ₹25,000.00 (2,500,000 paise) per night for New Year's Eve (December 30 – January 02).
* **Minimum Stay Enforcement**: Require minimum 3-night stay during long weekends (e.g., Republic Day, Independence Day, Gandhi Jayanti).

### 4.4 Bank & UPI Account Verification
* Indian IFSC codes must validate against RBI bank master database (11 characters: 4 letters, 0, 6 alphanumeric).
* UPI Virtual Payment Addresses (e.g., `host@oksbi`, `homestay@icici`) are verified via Razorpay Fund Account validation before activation.

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Schema Additions: `V7_1__create_host_portal_tables.sql`

```sql
-- ============================================================================
-- Migration: V7_1__create_host_portal_tables.sql
-- Description: Host Payout Profiles, Seasonal Festive Pricing, Availability Overrides
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE payout_method_enum AS ENUM ('BANK_ACCOUNT', 'UPI');
CREATE TYPE verification_status_enum AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
CREATE TYPE pricing_rule_type_enum AS ENUM ('PERCENTAGE_MULTIPLIER', 'FLAT_RATE_OVERRIDE');

-- 2. Host Payout Profiles (Bank Account & UPI VPA)
CREATE TABLE user_host_payout_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    host_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    payout_method payout_method_enum NOT NULL DEFAULT 'BANK_ACCOUNT',
    account_holder_name VARCHAR(150) NOT NULL,
    bank_name VARCHAR(100),
    account_number_encrypted VARCHAR(256),              -- AES-256 encrypted using pgcrypto
    account_number_last4 VARCHAR(4),
    ifsc_code VARCHAR(11),                              -- Standard 11-character RBI IFSC
    upi_vpa VARCHAR(100),                               -- e.g., sharmastays@okhdfcbank
    pan_number VARCHAR(10) NOT NULL,                    -- Indian Permanent Account Number
    verification_status verification_status_enum NOT NULL DEFAULT 'PENDING',
    penny_drop_reference VARCHAR(64),
    is_default BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payout_method_fields CHECK (
        (payout_method = 'BANK_ACCOUNT' AND account_number_encrypted IS NOT NULL AND ifsc_code IS NOT NULL) OR
        (payout_method = 'UPI' AND upi_vpa IS NOT NULL)
    )
);

CREATE INDEX idx_host_payout_user ON user_host_payout_profiles(host_user_id);

-- 3. Room Calendar Nightly Overrides
CREATE TABLE prop_room_calendar_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES prop_rooms(id) ON DELETE CASCADE,
    calendar_date DATE NOT NULL,
    is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    custom_price_paise BIGINT CHECK (custom_price_paise > 0),
    min_nights_stay INTEGER NOT NULL DEFAULT 1 CHECK (min_nights_stay >= 1),
    override_reason VARCHAR(120),                       -- e.g., 'Private Family Booking', 'Host Maintenance'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_room_date UNIQUE (room_id, calendar_date)
);

CREATE INDEX idx_room_calendar_date ON prop_room_calendar_overrides(room_id, calendar_date);

-- 4. Seasonal Festive Pricing Engine
CREATE TABLE prop_festive_pricing_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    festival_name VARCHAR(100) NOT NULL,                -- e.g., 'Diwali Festive Rush', 'Pushkar Fair', 'Goa Sunburn / NYE'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    rule_type pricing_rule_type_enum NOT NULL DEFAULT 'PERCENTAGE_MULTIPLIER',
    multiplier NUMERIC(3,2) DEFAULT 1.50,               -- 1.50 = 50% price increase
    flat_price_paise BIGINT,                            -- Used if rule_type = 'FLAT_RATE_OVERRIDE'
    min_stay_nights INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_date_range CHECK (end_date >= start_date)
);

CREATE INDEX idx_festive_rules_property ON prop_festive_pricing_rules(property_id, start_date, end_date);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Host Analytics Service**: Implement `HostAnalyticsService.getEarningsSummary(UUID hostId)`:
  - Aggregate gross revenue, 8% commissions, 1% TDS, settled payouts, and live escrow balances from `pay_escrow_holds`.
- [ ] **Calendar Matrix Engine**:
  - Implement `RoomCalendarService.getMonthlyAvailability(UUID roomId, int year, int month)` merging default rates, festive rules, and calendar overrides.
  - Implement bulk date blocking/unblocking with single SQL upsert using `ON CONFLICT (room_id, calendar_date) DO UPDATE`.
- [ ] **Guest Check-in Verification**:
  - Implement `HostReservationService.verifyGuestCheckin(UUID hostId, UUID bookingId, String otp)`:
  - Validate OTP against cached booking check-in code; transition booking state to `CHECKED_IN`.
  - Update `pay_escrow_holds.service_fulfillment_time = NOW()` and `eligible_release_time = NOW() + INTERVAL '24 hours'`.
- [ ] **Festive Pricing Evaluator**:
  - Implement `FestivePricingEngine.calculateEffectiveNightlyRate(UUID roomId, LocalDate date)`:
  - Priority hierarchy: 1. Manual Date Override $\to$ 2. Festive Rule $\to$ 3. Base Room Rate.
- [ ] **Payout Account Onboarding**:
  - Implement `HostPayoutService.registerBankAccount(UUID hostId, BankAccountDto dto)`:
  - Encrypt account number via `pgcrypto` function `pgp_sym_encrypt(?, secretKey)`.
  - Validate IFSC pattern; invoke Penny-Drop API in test/prod mode.

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Host Layout & Shell (`/(host)/layout.tsx`)**:
  - Responsive host navigation sidebar: "Dashboard", "Calendar & Rates", "Reservations", "Festive Rules", "Payouts & Bank", "Property Profile".
  - Host identity badge and quick switch to Guest Mode.
- [ ] **Earnings Overview (`/(host)/dashboard/page.tsx`)**:
  - Financial metric cards: "Gross Bookings", "Net Earned (Post TDS & Fee)", "In Escrow (Next Release in X hrs)".
  - Upcoming check-in carousel with one-click "Verify Guest OTP" action modal.
- [ ] **Interactive Availability Matrix (`/(host)/calendar/page.tsx`)**:
  - React Big Calendar / FullCalendar matrix displaying all room units.
  - Cell click / multi-day drag selector to trigger slide-out drawer:
    - Toggle "Blocked for maintenance".
    - Nightly price input in ₹.
    - Minimum nights restriction.
- [ ] **Festive Pricing Manager (`/(host)/festive-pricing/page.tsx`)**:
  - Pre-populated Indian Festival templates: "Diwali 2026 (Oct 28 - Nov 04)", "Pushkar Camel Fair 2026 (Nov 18 - Nov 26)", "Goa Peak Season (Dec 20 - Jan 05)".
  - Custom multiplier slider (1.1x to 3.0x).
- [ ] **Bank & Payout Config (`/(host)/payout-settings/page.tsx`)**:
  - Form for IFSC Code with auto-lookup displaying Bank Name and Branch (e.g., "State Bank of India, Fort Branch Mumbai").
  - UPI ID input with live validation badge.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Fetch Host Earnings Summary
* **Endpoint**: `GET /api/v1/host/analytics/earnings`
* **Headers**: `Authorization: Bearer <jwt_host>`
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "HOST_EARNINGS_FETCHED",
  "data": {
    "grossEarningsPaise": 48500000,
    "grossEarningsFormatted": "₹4,85,000.00",
    "platformCommissionPaise": 3880000,
    "commissionGstPaise": 698400,
    "tdsWithheldPaise": 485000,
    "totalDeductionsFormatted": "₹50,634.00",
    "netDisbursedPaise": 39500000,
    "netDisbursedFormatted": "₹3,95,000.00",
    "currentlyInEscrowPaise": 3886600,
    "currentlyInEscrowFormatted": "₹38,866.00",
    "nextEscrowReleaseTime": "2026-11-25T14:30:00+05:30"
  }
}
```

### 8.2 Bulk Update Calendar Availability & Rates
* **Endpoint**: `PUT /api/v1/host/calendar/overrides`
* **Headers**: `Authorization: Bearer <jwt_host>`
* **Request Payload**:
```json
{
  "roomId": "8d3e4125-9b8c-4f51-b87e-3c22415177bb",
  "dates": ["2026-12-30", "2026-12-31", "2027-01-01"],
  "isBlocked": false,
  "customPricePaise": 1850000,
  "minNightsStay": 3,
  "overrideReason": "New Year Premium Tariff"
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "CALENDAR_UPDATED",
  "message": "3 dates successfully updated with customized rates"
}
```

### 8.3 Verify Guest Check-in via OTP
* **Endpoint**: `POST /api/v1/host/reservations/{bookingId}/verify-checkin`
* **Headers**: `Authorization: Bearer <jwt_host>`
* **Request Payload**:
```json
{
  "checkinOtp": "491823"
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "CHECKIN_VERIFIED",
  "message": "Guest check-in confirmed. 24-hour escrow release timer activated.",
  "data": {
    "bookingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "checkedInAt": "2026-11-24T13:45:10+05:30",
    "escrowReleaseTime": "2026-11-25T13:45:10+05:30"
  }
}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `ifscCode` | String (11 chars) | Regex: `^[A-Z]{4}0[A-Z0-9]{6}$` | `422 UNPROCESSABLE: Invalid RBI IFSC format` |
| `panNumber` | String (10 chars) | Regex: `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` | `422 UNPROCESSABLE: Malformed Indian PAN` |
| `customPricePaise` | `BIGINT` | Must be $\ge ₹500$ (50,000 paise) and $\le ₹5,00,000$ (50,000,000 paise) | `400 BAD_REQUEST: Nightly price outside bounds` |
| `multiplier` | Decimal | Value between `1.00` and `5.00` | `400 BAD_REQUEST: Multiplier exceeds allowed range` |
| `checkinOtp` | Numeric String (6 digits) | Must match encrypted OTP stored in Redis/DB | `401 UNAUTHORIZED: Incorrect check-in OTP` |

---

## 10. Security Requirements

1. **Host Entity Authorization**: Host can only read, modify, or block calendar dates and view reservations for properties where `prop_properties.host_user_id == authenticated_user_id`. Attempting to access another host's property yields `403 FORBIDDEN`.
2. **Bank Account Encryption at Rest**: `account_number_encrypted` must be secured via database encryption or Spring application-level AES-256-GCM. Unmasked account numbers are never returned in REST JSON responses (only `account_number_last4`).
3. **Check-in OTP Rate Limiting**: Maximum 5 failed OTP attempts per booking before a 30-minute lockout to prevent brute-force attacks.

---

## 11. Testing Strategy

* **Unit Tests**:
  * Payout math test: Verify deduction breakdown (Gross ₹10,000 $\to$ 8% Commission ₹800 + 18% GST ₹144 + 1% TDS ₹100 = Net Payout ₹8,956).
  * Rate evaluation precedence: Assert manual override beats festive rule which beats base room rate.
* **Integration Tests**:
  * Calendar bulk update concurrency test: Ensure two simultaneous updates to overlapping dates resolve correctly without deadlock.
  * Check-in OTP lifecycle: Test OTP generation, check-in submission, and verification of escrow eligibility timestamp.

---

## 12. Acceptance Criteria

1. Host can view aggregate earnings with transparent itemization of platform fees and 1% Section 194-O TDS.
2. Checking in a guest updates reservation state to `CHECKED_IN` and automatically schedules escrow release exactly 24 hours later.
3. Multi-room calendar updates propagate to guest search and booking price calculations within 500 milliseconds.
4. Festive pricing rules apply automatically during designated date ranges without requiring manual per-day price edits.
5. Payout bank accounts require valid IFSC and PAN before being designated as active payout destinations.

---

## 13. Completion Checklist

- [ ] Migration script `V7_1__create_host_portal_tables.sql` executed successfully.
- [ ] Host dashboard financial aggregation APIs benchmarked under 100ms response time.
- [ ] Calendar availability grid built with drag-and-drop multi-date selection in Next.js 15.
- [ ] Check-in OTP verification integrated with SMS dispatch and escrow timer activation.
- [ ] Festive pricing engine tested with real Indian festive dates and multipliers.
- [ ] Bank account encryption and masked last-4 display audited for regulatory compliance.
