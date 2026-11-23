# Phase 06: Accommodation Booking Engine, Atomic Distributed Locking & Lifecycle State Machine

**Status**: `READY_FOR_DEV`  
**Phase ID**: `PHASE-06`  
**Target Completion**: Sprint 6  
**Document Reference**: `PHASE-06-ACCOMMODATION-BOOKING`  
**Module Scope**: `com.travellgo.booking`, Redlock Concurrency Engine, ShedLock Scheduler, Financial Tariff Engine  

---

## 1. Objective

Engineer a fault-tolerant, high-concurrency accommodation booking subsystem for **Indian Travelgo**. Eliminate double-booking anomalies across overlapping calendar dates using Redis distributed multi-date atomic locking (Redlock algorithm with 10-minute hold: `SET lock:property:{id}:{date} NX PX 600000`). Enforce a finite booking reservation state machine (`INITIATED` -> `AWAITING_PAYMENT` -> `CONFIRMED` -> `CHECKED_IN` -> `COMPLETED`), an exact zero-drift price calculation breakdown in `BIGINT` paise (incorporating base nightly tariffs, weekend surges, festive seasonal pricing, cleaning fee, and a 12% guest service fee), unique 12-character booking reference generation (`TG-STAY-XXXX`), and ShedLock-governed distributed scheduled tasks to auto-expire unpaid reservations after 10 minutes.

---

## 2. Scope

### In-Scope
* **Atomic Concurrency & Distributed Date Locking**:
  * Multi-key Redlock implementation locking every individual calendar night of a stay atomically (`lock:prop:{propertyId}:{yyyy-MM-dd}`).
  * Hold window of 10 minutes (600,000 ms) while traveller completes payment checkout.
  * Instant automatic release of acquired date locks if lock acquisition fails on any intermediate night (all-or-nothing transaction guarantee).
* **Deterministic Price Calculation Engine (Paise Accuracy)**:
  * Night-by-night price evaluation (base rate vs weekend surcharge vs seasonal festive overrides).
  * Extra guest charges and host cleaning fees.
  * Indian Travelgo Guest Service Fee: 12% of room tariff in paise.
  * Security Deposit (refundable, held in escrow).
  * Goods & Services Tax (GST) estimate: 12% if tariff <= ₹7,500/night, 18% if tariff > ₹7,500/night.
* **12-Character Human-Readable Reference Code**:
  * Format: `TG-STAY-XXXX` (where `XXXX` is an unambiguous alphanumeric uppercase string avoiding confusing characters `0`, `O`, `1`, `I`).
* **Booking Lifecycle State Machine**:
  * State transitions: `INITIATED` -> `AWAITING_PAYMENT` -> `CONFIRMED` -> `CHECKED_IN` -> `COMPLETED` (or `EXPIRED`, `CANCELLED`, `REFUNDED`).
* **Distributed Expiration Engine**:
  * ShedLock scheduled background worker running every 60 seconds to detect `AWAITING_PAYMENT` reservations older than 10 minutes, transition status to `EXPIRED`, and release Redis date locks.
* **Database Migration**: Flyway script `V6__create_booking_tables.sql` managing `book_stays`, `book_stay_nights`, `book_stay_price_breakdowns`, and `book_stay_events`.

### Out-of-Scope
* Payment gateway webhook settlement & double-entry ledger journaling (covered in Phase 07: Payment & Ledger Engine).
* Commercial vehicle rental reservations (covered in Phase 09: Vehicle Booking & Handover).
* Guest stay reviews and host ratings (covered in Phase 10).

---

## 3. Prerequisites

* **Phase 00, 01, 02, 03 & 05**: Multi-module architecture; authenticated guests (`ROLE_GUEST`); published accommodations in `prop_properties` with pricing and seasonal records.
* **Redis 7 & Redisson**: Redisson client connected with distributed locking capabilities.
* **ShedLock**: Configured with `shedlock-provider-redis-spring` or JDBC provider for cluster-safe cron execution.

---

## 4. Business Logic & Rules

### 4.1 Multi-Date Redlock Atomic Reservation Protocol
When a guest initiates booking for $N$ nights ($D_1$ to $D_N$):
1. **Sort Dates**: Order required calendar dates chronologically to eliminate deadlock risk.
2. **Lock Acquisition Loop**:
   * For each date $D_i$, execute atomic Redis call:
     `SET lock:prop:{propertyId}:{date} {bookingId} NX PX 600000`
   * If any single date fails to acquire (already held by another concurrent user), immediately roll back and release all locks acquired so far in the sequence.
   * Return HTTP 409 Conflict with code `DATES_CURRENTLY_LOCKED`.
3. **Database Assertion**: If all Redis locks succeed, double-check PostgreSQL table `book_stay_nights` inside a read transaction to ensure no already-confirmed booking exists.
4. **Lock Extension / Release**:
   * If payment succeeds: Redis locks are released, and permanent rows in `book_stay_nights` guarantee calendar blocking.
   * If payment expires or is cancelled: The ShedLock worker or explicit cancellation releases the Redis keys.

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Traveller (Guest)
    participant API as BookingService
    participant Redis as Redis 7 (Redlock)
    participant DB as PostgreSQL 16
    
    Guest->>API: POST /api/v1/bookings/stays/initiate
    API->>Redis: Acquire Locks [D1, D2, D3] (NX PX 600000)
    alt Any Lock Fails
        Redis-->>API: Lock Failed on D2
        API->>Redis: Release acquired [D1]
        API-->>Guest: 409 Conflict (DATES_UNAVAILABLE)
    else All Locks Acquired
        Redis-->>API: OK (All Locks Held)
        API->>DB: Check DB overlap in book_stay_nights
        API->>DB: INSERT INTO book_stays (status='AWAITING_PAYMENT')
        API->>DB: INSERT INTO book_stay_nights
        API-->>Guest: 201 Created (Booking Code: TG-STAY-8K2M, Expires in 10m)
    end
```

### 4.2 Comprehensive Price Calculation Formula (All in Paise)
$$\text{Total Room Tariff} = \sum_{d = \text{checkIn}}^{\text{checkOut} - 1} \text{DailyRate}(d)$$
* $\text{DailyRate}(d) = \text{SeasonalPrice}(d) \;\lor\; \text{WeekendPrice} \;\lor\; \text{BasePrice}$
* $\text{Cleaning Fee} = \text{Property.cleaning\_fee\_paise}$
* $\text{Guest Service Fee} = \text{round}(\text{Total Room Tariff} \times 0.12)$
* $\text{Taxes (GST)} = \text{round}(\text{Total Room Tariff} \times \text{GST\_Rate})$
  * Where $\text{GST\_Rate} = 0.12$ if $\frac{\text{Total Room Tariff}}{N} \le 7,50,000 \text{ paise (₹7,500/night)}$; else $0.18$.
* $\text{Grand Total (Paise)} = \text{Total Room Tariff} + \text{Cleaning Fee} + \text{Guest Service Fee} + \text{Taxes}$

### 4.3 12-Character Booking Reference Format
* `TG-STAY-` + 4 Cryptographic Crockford-Base32 characters (e.g. `TG-STAY-7M9K`).
* Excludes letters `I`, `L`, `O`, `U` to prevent visual transcription errors by guests and hosts at check-in.

---

## 5. Database Changes

### 5.1 Flyway Migration: `V6__create_booking_tables.sql`

```sql
-- ============================================================================
-- Migration: V6__create_booking_tables.sql
-- Description: Stays Booking Engine, Stay Nights Calendar, and Price Breakdown
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Module: booking-acc-module
-- ============================================================================

-- 1. Table: book_stays
CREATE TABLE book_stays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code VARCHAR(20) NOT NULL UNIQUE, -- TG-STAY-XXXX
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    guest_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    host_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    
    status VARCHAR(30) NOT NULL DEFAULT 'INITIATED', 
    -- INITIATED, AWAITING_PAYMENT, CONFIRMED, CHECKED_IN, COMPLETED, CANCELLED, EXPIRED, REFUNDED
    
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_nights INT NOT NULL,
    total_guests INT NOT NULL DEFAULT 1,
    adults INT NOT NULL DEFAULT 1,
    children INT NOT NULL DEFAULT 0,
    infants INT NOT NULL DEFAULT 0,
    
    -- Financial Totals in Paise (₹1 = 100 paise)
    room_tariff_paise BIGINT NOT NULL,
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0,
    service_fee_paise BIGINT NOT NULL DEFAULT 0,
    taxes_paise BIGINT NOT NULL DEFAULT 0,
    security_deposit_paise BIGINT NOT NULL DEFAULT 0,
    grand_total_paise BIGINT NOT NULL,
    
    -- Host Payout Projection in Paise
    host_earnings_gross_paise BIGINT NOT NULL,
    platform_host_commission_paise BIGINT NOT NULL, -- default 8%
    tds_194o_withheld_paise BIGINT NOT NULL,        -- 1% Income Tax Section 194-O
    host_payout_net_paise BIGINT NOT NULL,
    
    -- Guest Details & Special Requests
    guest_full_name VARCHAR(150) NOT NULL,
    guest_phone VARCHAR(15) NOT NULL,
    guest_email VARCHAR(255) NOT NULL,
    special_requests TEXT,
    
    -- Timestamps & Lifecycle Tracking
    payment_hold_expires_at TIMESTAMPTZ NOT NULL,
    confirmed_at TIMESTAMPTZ,
    checked_in_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason VARCHAR(255),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    
    CONSTRAINT chk_dates CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_totals CHECK (grand_total_paise > 0 AND room_tariff_paise > 0)
);

CREATE INDEX idx_book_stays_code ON book_stays (booking_code);
CREATE INDEX idx_book_stays_property ON book_stays (property_id, check_in_date, check_out_date);
CREATE INDEX idx_book_stays_guest ON book_stays (guest_id, status);
CREATE INDEX idx_book_stays_host ON book_stays (host_id, status);
CREATE INDEX idx_book_stays_status ON book_stays (status, payment_hold_expires_at);

-- 2. Table: book_stay_nights (Calendar Reservation Lock - Physical Table)
CREATE TABLE book_stay_nights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    calendar_date DATE NOT NULL,
    booking_id UUID NOT NULL REFERENCES book_stays(id) ON DELETE CASCADE,
    nightly_price_paise BIGINT NOT NULL,
    is_weekend BOOLEAN NOT NULL DEFAULT FALSE,
    is_seasonal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT uq_property_calendar_night UNIQUE (property_id, calendar_date)
);

CREATE INDEX idx_book_stay_nights_prop_date ON book_stay_nights (property_id, calendar_date);

-- 3. Table: book_stay_events (Audit Trail & State Machine History)
CREATE TABLE book_stay_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_stays(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- INITIATED, LOCKS_ACQUIRED, PAYMENT_CONFIRMED, EXPIRED, CANCELLED
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    actor_id UUID,
    actor_role VARCHAR(30),
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_book_stay_events_booking ON book_stay_events (booking_id, created_at ASC);

-- 4. Table: shedlock (For distributed cron safety across clustered backend nodes)
CREATE TABLE IF NOT EXISTS shedlock (
    name VARCHAR(64) NOT NULL PRIMARY KEY,
    lock_until TIMESTAMPTZ NOT NULL,
    locked_at TIMESTAMPTZ NOT NULL,
    locked_by VARCHAR(255) NOT NULL
);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement JPA Entities in `com.travellgo.booking.domain.entity`:
  - `BookStay.java`
  - `BookStayNight.java`
  - `BookStayEvent.java`
- [ ] Implement Redlock Distributed Lock Engine `DistributedDateLockService`:
  - `acquireStayLocks(UUID propertyId, List<LocalDate> dates, long timeoutMs)`
  - `releaseStayLocks(UUID propertyId, List<LocalDate> dates)`
  - Safe multi-key rollback on partial failure.
- [ ] Implement Booking Reference Generator `BookingReferenceGenerator`:
  - Generate collision-free `TG-STAY-` + 4 Crockford-Base32 characters.
- [ ] Implement Financial Stay Pricing Calculator `StayPricingService`:
  - Calculates breakdown: Room tariff, seasonal adjustments, cleaning fee, 12% platform fee, GST bracket (12% or 18%), host 8% commission, and 1% TDS under Section 194-O.
- [ ] Implement State Machine Manager `StayBookingStateMachine`:
  - Validate allowed transitions:
    - `INITIATED` -> `AWAITING_PAYMENT`
    - `AWAITING_PAYMENT` -> `CONFIRMED`
    - `AWAITING_PAYMENT` -> `EXPIRED`
    - `CONFIRMED` -> `CHECKED_IN`
    - `CHECKED_IN` -> `COMPLETED`
- [ ] Implement Distributed Scheduled Expiration Task:
  - `@Scheduled(fixedRate = 60000)`
  - `@SchedulerLock(name = "expireUnpaidStayBookings", lockAtMostFor = "50s", lockAtLeastFor = "10s")`
  - Identifies bookings where `status = 'AWAITING_PAYMENT'` AND `payment_hold_expires_at < NOW()`.
  - Sets status to `EXPIRED`, removes records from `book_stay_nights`, and publishes `BookingExpiredEvent`.
- [ ] Implement REST Controllers in `com.travellgo.booking.controller`:
  - `POST /api/v1/bookings/stays/quote`: Non-locking price breakdown quote.
  - `POST /api/v1/bookings/stays/initiate`: Locks dates and creates booking reservation.
  - `GET /api/v1/bookings/stays/{bookingCode}`: Retrieve booking status and details.
  - `POST /api/v1/bookings/stays/{bookingCode}/cancel`: Guest or host cancellation.

---

## 7. Frontend Tasks (Next.js 15 Checkout & Booking Flow)

- [ ] Property Detail Page Booking Widget (`frontend/src/components/booking/StayBookingCard.tsx`):
  - Dynamic price breakdown summary updating in real time when guest changes dates or guest count.
  - "Reserve Now" action triggering quote and hold reservation.
- [ ] Checkout Page (`frontend/src/app/(guest)/checkout/stays/[bookingCode]/page.tsx`):
  - 10-Minute Countdown Timer banner showing exact minutes and seconds remaining before reservation expires.
  - Guest contact form (Full Name, Phone, Email, Special Requests).
  - Price breakdown accordion:
    - ₹4,500 x 3 nights: ₹13,500.00
    - Cleaning Fee: ₹500.00
    - Travelgo Service Fee: ₹1,620.00
    - GST (12%): ₹1,620.00
    - Total Amount: ₹17,240.00
  - "Proceed to Payment" button routing to Razorpay checkout gateway.
- [ ] Booking Confirmation Page (`frontend/src/app/(guest)/bookings/stays/[bookingCode]/confirmed/page.tsx`):
  - Success confetti, formatted booking code `TG-STAY-8K2M`, check-in instructions, host phone contact, and PDF receipt download.

---

## 8. API Contracts

### 8.1 Price Quote Breakdown (Non-Locking)
* **Method**: `POST`
* **Path**: `/api/v1/bookings/stays/quote`
* **Access**: Authenticated
* **Request Body**:
```json
{
  "propertyId": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
  "checkInDate": "2026-12-24",
  "checkOutDate": "2026-12-27",
  "guests": 2
}
```
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Tariff quote calculated successfully",
  "data": {
    "propertyId": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
    "totalNights": 3,
    "roomTariffPaise": 1950000,
    "roomTariffInr": "₹19,500.00",
    "cleaningFeePaise": 50000,
    "cleaningFeeInr": "₹500.00",
    "serviceFeePaise": 234000,
    "serviceFeeInr": "₹2,340.00",
    "taxesPaise": 234000,
    "taxesInr": "₹2,340.00",
    "grandTotalPaise": 2468000,
    "grandTotalInr": "₹24,680.00",
    "nightlyBreakdown": [
      { "date": "2026-12-24", "pricePaise": 650000, "isSeasonal": true, "seasonName": "Christmas Peak" },
      { "date": "2026-12-25", "pricePaise": 650000, "isSeasonal": true, "seasonName": "Christmas Peak" },
      { "date": "2026-12-26", "pricePaise": 650000, "isSeasonal": true, "seasonName": "Christmas Peak" }
    ]
  },
  "timestamp": "2026-11-23T18:50:00Z"
}
```

### 8.2 Initiate Stay Booking Reservation (Acquires Redlock)
* **Method**: `POST`
* **Path**: `/api/v1/bookings/stays/initiate`
* **Access**: Authenticated (`ROLE_GUEST`)
* **Request Body**:
```json
{
  "propertyId": "8b12c4d5-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
  "checkInDate": "2026-12-24",
  "checkOutDate": "2026-12-27",
  "guests": 2,
  "guestFullName": "Apoorv Sharma",
  "guestPhone": "+919876543210",
  "guestEmail": "apoorv@example.com",
  "specialRequests": "Vegetarian breakfast setup requested."
}
```
* **Response Status**: `201 Created`
```json
{
  "success": true,
  "message": "Stay reservation initiated. 10-minute payment hold active.",
  "data": {
    "bookingId": "3e9b1a2c-4d5f-6a7b-8c9d-0e1f2a3b4c5d",
    "bookingCode": "TG-STAY-8K2M",
    "status": "AWAITING_PAYMENT",
    "grandTotalPaise": 2468000,
    "grandTotalInr": "₹24,680.00",
    "paymentHoldExpiresAt": "2026-11-23T19:05:00Z",
    "holdRemainingSeconds": 600
  },
  "timestamp": "2026-11-23T18:55:00Z"
}
```

### 8.3 Concurrency Collision Response
* **Method**: `POST`
* **Path**: `/api/v1/bookings/stays/initiate`
* **Response Status**: `409 Conflict`
```json
{
  "success": false,
  "errorCode": "DATES_CURRENTLY_LOCKED",
  "message": "One or more selected dates (2026-12-25) are currently held by another guest completing payment. Please try again in a few minutes or choose alternative dates.",
  "status": 409,
  "path": "/api/v1/bookings/stays/initiate",
  "timestamp": "2026-11-23T18:55:02Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `checkInDate` | Today or future date | `>= LocalDate.now(ZoneId.of("Asia/Kolkata"))` | `INVALID_CHECKIN_DATE` |
| `checkOutDate` | Greater than check-in | `checkOutDate > checkInDate` | `INVALID_CHECKOUT_DATE` |
| `totalNights` | Length within limits | `1 <= totalNights <= 30` | `STAY_DURATION_EXCEEDED` |
| `guests` | Max guest constraint | `1 <= guests <= property.maxGuests` | `GUEST_CAPACITY_EXCEEDED` |
| `guestPhone` | Indian E.164 | `^\+91[6-9]\d{9}$` | `INVALID_PHONE_NUMBER` |
| `bookingCode` | 12-character format | `^TG-STAY-[0-9A-HJ-NP-Z]{4}$` | `INVALID_BOOKING_CODE` |

---

## 10. Security Requirements

1. **Anti-Double-Booking Redlock**: Distributed locks must be acquired with a TTL of exactly 10 minutes (600,000 ms) and must be uniquely tagged with the booking session UUID to ensure only the holding session can release or extend it.
2. **Guest Isolation**: A guest can only query booking details where `guest_id == authenticatedUserId`. Hosts can only query stays where `host_id == authenticatedUserId`.
3. **Price Tampering Protection**: The frontend NEVER passes monetary figures to `/initiate`. Prices are re-queried and calculated strictly server-side from database records at the moment of reservation hold.

---

## 11. Testing Strategy

* **High-Concurrency Multi-Threaded Stress Test**:
  * Launch 50 concurrent threads attempting to book the exact same property in Goa for the same dates (`2026-12-30` to `2027-01-02`).
  * **Assertion**: Exactly 1 thread succeeds (returns HTTP 201); 49 threads fail with HTTP 409 `DATES_CURRENTLY_LOCKED`. No double-booking occurs.
* **ShedLock Expiration Test**:
  * Create booking in `AWAITING_PAYMENT` with `payment_hold_expires_at = NOW() - 1 minute`.
  * Trigger scheduled task -> Assert status changes to `EXPIRED` and `book_stay_nights` rows are purged.
* **Price Math Unit Test**:
  * Verify room tariff calculation across standard weekday, weekend surge, and Pushkar Camel Fair festive pricing with 12% GST calculation in paise.

---

## 12. Acceptance Criteria

1. [ ] Flyway migration `V6__create_booking_tables.sql` executes and creates `book_stays`, `book_stay_nights`, and `shedlock`.
2. [ ] Unique constraint `uq_property_calendar_night (property_id, calendar_date)` prevents duplicate reservations at the database engine level.
3. [ ] Redlock multi-date lock acquires all stay dates atomically or rolls back cleanly if any single date is unavailable.
4. [ ] Booking reference conforms to `TG-STAY-XXXX` using Crockford-Base32 alphabet.
5. [ ] Financial breakdown correctly computes 12% service fee, 8% host commission, and 1% Section 194-O TDS in paise.
6. [ ] ShedLock worker automatically transitions unpaid bookings to `EXPIRED` after 10 minutes and releases Redis date locks.

---

## 13. Completion Checklist

- [ ] `V6__create_booking_tables.sql` executed on PostgreSQL 16.
- [ ] `booking-acc-module` entities, repositories, and state machine compiled.
- [ ] Redlock multi-date atomic lock service verified under concurrency.
- [ ] ShedLock scheduled expiration job tested and operational.
- [ ] Price calculation engine unit tested for zero-drift paise accuracy.
- [ ] Next.js 15 checkout countdown timer and booking confirmation UI verified.
- [ ] Phase 06 reviewed and approved.
