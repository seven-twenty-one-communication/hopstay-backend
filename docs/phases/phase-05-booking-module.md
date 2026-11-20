# Phase 5: Booking & Reservation Module — Concurrency-Safe Reservations & Lifecycle Engine

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Package:** `com.travellgo.booking`  
> **Database Migration:** `V6__create_booking_tables.sql`

---

## 1. Objective

Engineer a high-throughput, concurrency-safe booking engine for TravellGo that orchestrates property reservations across the guest and host lifecycles. The **Booking Module** enforces atomic inventory reservation via distributed Redis date locking, prevents double bookings during peak Indian festive seasons (Diwali, New Year, Holi), manages dynamic price computation (incorporating weekend and seasonal rates, cleaning charges, and platform fees), governs cancellation policies (FLEXIBLE, MODERATE, STRICT), automates payment expiry through scheduled tasks, and publishes in-process Spring Application Events to synchronize search availability, payment processing, notifications, and double-blind reviews.

---

## 2. Scope

### In-Scope
- **Reservation Lifecycle Management**: State machine transitioning reservations across `INITIATED`, `AWAITING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `REFUND_PENDING`, and `REFUNDED`.
- **Atomic Concurrency Protection**: High-performance multi-date locking in Redis 7 (`SET NX PX`) preventing race conditions across overlapping booking inquiries.
- **Dynamic Price Computation**: Multi-tiered fare calculation covering base tariff, weekend premiums, seasonal surcharges, guest headcount adjustments, cleaning fees, and TravellGo 12% platform service fees. All figures calculated in integer **paise** (`BIGINT`).
- **Human-Readable Booking Identifiers**: Algorithmic generation of 12-character uppercase booking codes (format: `TG-XXXXXXXX`).
- **Cancellation Policy Rules Engine**: Automated calculation of refund entitlements based on property policy tier (`FLEXIBLE`, `MODERATE`, `STRICT`) and cancellation lead time.
- **Automated Expiry Scheduler**: Spring `@Scheduled` task with ShedLock distributed safety to transition stale `AWAITING_PAYMENT` bookings to `EXPIRED` after a 10-minute timeout, releasing reserved Redis locks.
- **In-Process Spring Events**: Publishing transactional Spring Application Events (`BookingCreatedEvent`, `BookingConfirmedEvent`, `BookingCancelledEvent`, `BookingCompletedEvent`) within the single JVM monolith.
- **Guest & Host Booking Views**: Personalized queries for guest trip histories and host occupancy calendars.

### Out-of-Scope
- Direct Razorpay payment capture or refund execution (delegated to Phase 6: Payment Module via in-process method invocation and events).
- Post-stay quality ratings and user feedback (delegated to Phase 7: Review Module).
- Direct SMS and email delivery to end-users (delegated to Phase 8: Notification Module).
- Search index cache invalidation (handled reactively by Phase 4: Search Module upon listening to booking events).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Required Interfaces & Resources | Reason for Dependency |
|:---|:---|:---|
| **Phase 1: Auth Module** (`com.travellgo.auth`) | `UserRepository`, `JwtAuthenticationToken`, `auth_users` table | Resolves authenticated `guestUserId` and validates host permissions. |
| **Phase 2: User Module** (`com.travellgo.user`) | `UserService.getUserProfile()`, `user_profiles` table | Provides guest legal name and contact details for reservation records. |
| **Phase 3: Property Module** (`com.travellgo.property`) | `PropertyRepository`, `prop_properties`, `prop_pricing`, `prop_seasonal_pricing` | Fetches base price, weekend surcharges, seasonal rates, cleaning fees, max guests, and cancellation policy. |
| **Phase 4: Search Module** (`com.travellgo.search`) | `AvailabilityCalendarRepository`, `search_availability_calendar` table | Verifies baseline date availability before initiating booking lock. |
| **Infrastructure / Redis** | Redis 7 standalone/cluster instance (`RedisTemplate<String, String>`) | Holds atomic distributed date locks with millisecond TTLs. |

---

## 4. Business Logic & Rules

### 4.1 In-Process Modular Monolith Communication
- The Booking module interacts with other modules through **direct Java method calls** on Spring `@Service` interfaces within the same JVM (e.g., injecting `PropertyService` to validate listing capacity and tariff rules).
- Inter-module notifications and reactive side-effects execute via Spring's `ApplicationEventPublisher`. 
- No HTTP calls, REST microservice hops, or Kafka message brokers are employed. Shared transactions run via Spring `@Transactional`.

### 4.2 Booking State Machine

Reservations strictly adhere to a deterministic state machine. Status changes are logged immutably in `book_status_history`.

```mermaid
stateDiagram-v2
    [*] --> INITIATED : Guest selects dates & submits inquiry
    INITIATED --> AWAITING_PAYMENT : Multi-date Redis locks acquired (10-min TTL)
    AWAITING_PAYMENT --> CONFIRMED : PaymentConfirmedEvent received from Payment Module
    AWAITING_PAYMENT --> EXPIRED : 10-minute payment window expires (Scheduler)
    CONFIRMED --> CHECKED_IN : Host or Guest marks physical check-in
    CHECKED_IN --> COMPLETED : Checkout date + 24 hours passes (Auto-completed)
    CONFIRMED --> CANCELLED : Guest or Host cancels reservation
    CANCELLED --> REFUND_PENDING : Refund percentage calculated > 0%
    CANCELLED --> [*] : No refund due (0%)
    REFUND_PENDING --> REFUNDED : Payment Module completes Razorpay refund
    EXPIRED --> [*]
    COMPLETED --> [*]
    REFUNDED --> [*]
```

### 4.3 Redis Multi-Date Atomic Locking
To eliminate race conditions when two guests attempt to book the same property for overlapping dates (e.g., during Pushkar Fair or New Year in Goa):
1. For each night between `checkInDate` (inclusive) and `checkOutDate` (exclusive), construct key:  
   `lock:property:{propertyId}:{yyyy-MM-dd}`
2. Execute an atomic multi-lock using Redis Lua script or pipeline with `SET lock:property:{id}:{date} {bookingId} NX PX 600000` (10 minutes = 600,000 ms).
3. If **any** single date lock fails:
   - Immediately delete/release all acquired date keys in the set for that booking attempt.
   - Abort transaction and return HTTP `409 CONFLICT` with error code `DATES_NOT_AVAILABLE`.
4. If **all** date locks succeed:
   - Persist booking record with status `AWAITING_PAYMENT`.
   - Publish `BookingCreatedEvent`.

```lua
-- Atomic multi-date lock Lua script executed via RedisTemplate
local bookingId = ARGV[1]
local ttl = tonumber(ARGV[2])
local allAvailable = true

for i = 1, #KEYS do
    if redis.call('EXISTS', KEYS[i]) == 1 then
        allAvailable = false
        break
    end
end

if allAvailable then
    for i = 1, #KEYS do
        redis.call('SET', KEYS[i], bookingId, 'PX', ttl)
    end
    return 1
else
    return 0
end
```

### 4.4 Human-Readable Booking Code
- Generated using a cryptographically secure random alphanumeric generator (excluding ambiguous characters `0`, `O`, `I`, `1`).
- Format: `TG-` followed by 8 characters (e.g., `TG-K8N2P4W7`).
- Unique database constraint on `book_bookings.booking_code`.

### 4.5 Dynamic Fare Calculation (All in Integer Paise)
Every monetary field in the system is represented as `BIGINT` in paise (₹1 = 100 paise). Display values format dynamically in INR.

$$\text{Total Base Price} = \sum_{d = \text{checkIn}}^{\text{checkOut}-1} \text{DailyRate}(d)$$

$$\text{Where DailyRate}(d) = \begin{cases} 
\text{SeasonalRate}(d), & \text{if seasonal rule active for } d \\
\text{BasePrice} \times (1 + \text{WeekendMultiplier}), & \text{if } d \in \{\text{Friday}, \text{Saturday}\} \\
\text{BasePrice}, & \text{otherwise}
\end{cases}$$

$$\text{Cleaning Fee} = \text{property.cleaning\_fee\_paise}$$

$$\text{Subtotal} = \text{Total Base Price} + \text{Cleaning Fee}$$

$$\text{Service Fee} = \text{Subtotal} \times 12\% \quad (\text{TravellGo Platform Fee charged to guest})$$

$$\text{Total Amount Payable by Guest} = \text{Subtotal} + \text{Service Fee}$$

$$\text{Platform Commission from Host} = \text{Total Base Price} \times \text{CommissionRate (default 5\%)}$$

*Example: 3-night stay at Jaipur Haveli (Base: ₹4,500/night, Cleaning: ₹500, Friday night weekend bump 10% = ₹4,950):*
- Night 1 (Thu): ₹4,500 (`450000` paise)
- Night 2 (Fri): ₹4,950 (`495000` paise)
- Night 3 (Sat): ₹4,950 (`495000` paise)
- Total Base: ₹14,400 (`1440000` paise)
- Cleaning Fee: ₹500 (`50000` paise)
- Subtotal: ₹14,900 (`1490000` paise)
- Service Fee (12%): ₹1,788 (`178800` paise)
- **Total Guest Price:** ₹16,688 (`1668800` paise)

### 4.6 Cancellation Policies & Refund Entitlement
Properties select one of three standardized policies:

| Policy Tier | Cancellation Timeline Prior to Check-in (14:00 IST) | Guest Refund % | Host Compensation % | Platform Service Fee |
|:---|:---|:---|:---|:---|
| **FLEXIBLE** | $\ge 24$ hours before check-in | **100%** total amount | 0% | Full refund |
| | $< 24$ hours before check-in | **0%** (1st night retained) | 100% 1st night base | Non-refundable |
| **MODERATE** | $\ge 5$ days (120 hours) before check-in | **100%** total amount | 0% | Full refund |
| | $< 5$ days and $\ge 24$ hours before check-in | **50%** total base + cleaning | 50% total base | Non-refundable |
| | $< 24$ hours before check-in | **0%** | 100% base | Non-refundable |
| **STRICT** | $\ge 7$ days (168 hours) before check-in | **50%** total base + cleaning | 50% total base | Non-refundable |
| | $< 7$ days before check-in | **0%** | 100% base | Non-refundable |

*Note:* Cleaning fee is always 100% refundable if cancellation occurs prior to the check-in date.

### 4.7 Expiration Scheduler
- `@Scheduled(cron = "0 */1 * * * *")` runs every minute with ShedLock (`@SchedulerLock(name = "expire_unpaid_bookings", lockAtMostFor = "50s")`).
- Queries all `book_bookings` where `status = 'AWAITING_PAYMENT'` and `created_at < NOW() - INTERVAL '10 minutes'`.
- Updates status to `EXPIRED`.
- Removes date locks from Redis.
- Records transition in `book_status_history`.

### 4.8 Spring Domain Events Published

```java
// Published when booking is initiated and locked in Redis
public record BookingCreatedEvent(
    UUID bookingId,
    String bookingCode,
    UUID propertyId,
    UUID guestUserId,
    UUID hostUserId,
    LocalDate checkInDate,
    LocalDate checkOutDate,
    Long totalAmountPaise
) {}

// Published when Payment Module notifies successful capture
public record BookingConfirmedEvent(
    UUID bookingId,
    String bookingCode,
    UUID propertyId,
    UUID guestUserId,
    UUID hostUserId,
    List<LocalDate> bookedDates,
    Long totalAmountPaise
) {}

// Published when booking is cancelled by guest or host
public record BookingCancelledEvent(
    UUID bookingId,
    String bookingCode,
    UUID propertyId,
    UUID cancelledByUserId,
    List<LocalDate> freedDates,
    Long refundAmountPaise,
    String reason
) {}

// Published when stay is completed (auto or manual)
public record BookingCompletedEvent(
    UUID bookingId,
    UUID propertyId,
    UUID guestUserId,
    UUID hostUserId
) {}
```

---

## 5. Database Changes (DDL & Flyway)

### Flyway Migration: `V6__create_booking_tables.sql`

```sql
-- =============================================================================
-- Flyway Migration: V6__create_booking_tables.sql
-- Module: Booking (com.travellgo.booking)
-- Description: Core booking reservation tables, audit history, and indexes
-- =============================================================================

-- 1. Create Enums
CREATE TYPE book_booking_status AS ENUM (
    'INITIATED',
    'AWAITING_PAYMENT',
    'CONFIRMED',
    'CHECKED_IN',
    'COMPLETED',
    'CANCELLED',
    'EXPIRED',
    'REFUND_PENDING',
    'REFUNDED'
);

CREATE TYPE book_cancellation_policy AS ENUM (
    'FLEXIBLE',
    'MODERATE',
    'STRICT'
);

-- 2. Create Primary Bookings Table
CREATE TABLE book_bookings (
    id                          UUID                        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code                VARCHAR(12)                 UNIQUE NOT NULL,
    property_id                 UUID                        NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    guest_user_id               UUID                        NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    host_user_id                UUID                        NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    check_in_date               DATE                        NOT NULL,
    check_out_date              DATE                        NOT NULL,
    num_guests                  INT                         NOT NULL,
    num_nights                  INT                         NOT NULL,
    base_price_per_night_paise  BIGINT                      NOT NULL,
    total_base_price_paise      BIGINT                      NOT NULL,
    cleaning_fee_paise          BIGINT                      NOT NULL DEFAULT 0,
    service_fee_paise           BIGINT                      NOT NULL DEFAULT 0,
    platform_commission_paise   BIGINT                      NOT NULL DEFAULT 0,
    total_amount_paise          BIGINT                      NOT NULL,
    currency                    VARCHAR(3)                  NOT NULL DEFAULT 'INR',
    status                      book_booking_status         NOT NULL DEFAULT 'INITIATED',
    cancellation_policy         book_cancellation_policy    NOT NULL DEFAULT 'MODERATE',
    guest_note                  TEXT,
    cancelled_by                UUID                        REFERENCES auth_users(id) ON DELETE RESTRICT,
    cancellation_reason         TEXT,
    cancelled_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ                 NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ                 NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Business Rules & Constraints
    CONSTRAINT chk_book_bookings_dates
        CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_book_bookings_guests
        CHECK (num_guests > 0),
    CONSTRAINT chk_book_bookings_nights
        CHECK (num_nights > 0),
    CONSTRAINT chk_book_bookings_amount
        CHECK (total_amount_paise > 0),
    CONSTRAINT chk_book_bookings_base_price
        CHECK (base_price_per_night_paise > 0),
    CONSTRAINT chk_book_bookings_guest_not_host
        CHECK (guest_user_id != host_user_id)
);

-- 3. Create Status Audit History Table
CREATE TABLE book_status_history (
    id              UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID                    NOT NULL REFERENCES book_bookings(id) ON DELETE CASCADE,
    old_status      book_booking_status,
    new_status      book_booking_status     NOT NULL,
    changed_by      UUID                    REFERENCES auth_users(id) ON DELETE RESTRICT,
    reason          TEXT,
    changed_at      TIMESTAMPTZ             NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create Performance Indexes
CREATE INDEX idx_book_bookings_code 
    ON book_bookings(booking_code);

CREATE INDEX idx_book_bookings_guest 
    ON book_bookings(guest_user_id, created_at DESC);

CREATE INDEX idx_book_bookings_host 
    ON book_bookings(host_user_id, created_at DESC);

CREATE INDEX idx_book_bookings_prop_dates 
    ON book_bookings(property_id, check_in_date, check_out_date)
    WHERE status NOT IN ('CANCELLED', 'EXPIRED', 'REFUNDED');

CREATE INDEX idx_book_bookings_status 
    ON book_bookings(status)
    WHERE status IN ('INITIATED', 'AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN');

CREATE INDEX idx_book_bookings_awaiting_payment 
    ON book_bookings(created_at)
    WHERE status = 'AWAITING_PAYMENT';

CREATE INDEX idx_book_status_history_booking 
    ON book_status_history(booking_id, changed_at);

-- 5. Comments
COMMENT ON TABLE book_bookings IS 'Core reservation records with itemized price breakdown in paise';
COMMENT ON COLUMN book_bookings.booking_code IS 'Human-readable booking reference formatted as TG-XXXXXXXX';
COMMENT ON TABLE book_status_history IS 'Immutable state-change audit history for reservations';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Entities**:
  - [ ] Implement `Booking.java` entity in `com.travellgo.booking.entity` with JPA mappings, foreign keys, and optimistic lock `@Version`.
  - [ ] Implement `BookingStatusHistory.java` entity for audit logging.
  - [ ] Create repository interfaces `BookingRepository` and `BookingStatusHistoryRepository` with custom Spring Data queries.
- [ ] **Redis Concurrency Lock Service**:
  - [ ] Implement `RedisDateLockService.java` wrapping `StringRedisTemplate`.
  - [ ] Create Lua script for atomic acquisition of $N$ date keys with 600,000 ms TTL.
  - [ ] Implement compensation logic to release partial keys if acquisition fails mid-flight.
- [ ] **Fare Calculation Engine**:
  - [ ] Create `FareCalculationService.java` querying `PropertyService` for base tariff, seasonal adjustments, and cleaning fees.
  - [ ] Calculate service fee (12%) and host commission (5%) maintaining paise precision.
- [ ] **Booking State Machine & Services**:
  - [ ] Implement `BookingService.java` with methods: `createBooking()`, `getBookingById()`, `getBookingByCode()`, `cancelBooking()`, `checkInGuest()`, `completeBooking()`.
  - [ ] Implement `BookingCodeGenerator.java` generating entropy-safe codes (`TG-XXXXXXXX`).
  - [ ] Annotate mutations with Spring `@Transactional`.
- [ ] **Scheduled Expiry Engine**:
  - [ ] Implement `BookingExpirationScheduler.java` with `@Scheduled` and `@SchedulerLock`.
  - [ ] Clean up Redis date locks on expiry and transition status to `EXPIRED`.
- [ ] **Spring Event Listeners & Publishers**:
  - [ ] Inject `ApplicationEventPublisher` to publish `BookingCreatedEvent`, `BookingConfirmedEvent`, `BookingCancelledEvent`, `BookingCompletedEvent`.
  - [ ] Implement `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` in `BookingEventListener` listening to `PaymentConfirmedEvent` from the Payment Module to transition status to `CONFIRMED`.
- [ ] **REST Controllers & Exception Handling**:
  - [ ] Implement `BookingController.java` with 6 standard endpoints.
  - [ ] Register `BookingNotFoundException`, `DateRangeUnavailableException`, `InvalidBookingStateException`, `UnauthorizedBookingAccessException` in `GlobalExceptionHandler`.

---

## 7. Frontend Tasks (Next.js 15 App)

All booking views are organized within the role-based route structure of the Next.js 15 App Router:

- [ ] **Guest Booking Confirmation Page (`/(guest)/bookings/checkout/[propertyId]/page.tsx`)**:
  - [ ] Date picker display confirming check-in and check-out dates with number of nights.
  - [ ] Itemized price breakdown widget:
    - Base price $\times$ nights in ₹ (e.g., ₹4,500 $\times$ 3 nights = ₹13,500)
    - Cleaning fee in ₹ (₹500)
    - TravellGo service fee in ₹ (₹1,680)
    - **Total Amount Payable** in bold ₹ format (₹15,680)
  - [ ] Cancellation policy summary badge (e.g., "Moderate: Free cancellation up to 5 days before check-in").
  - [ ] Optional "Note to Host" textarea.
  - [ ] "Confirm & Pay" button that triggers `POST /api/v1/bookings`, receives `bookingId` + `razorpayOrderId`, and launches the Razorpay Checkout modal.
- [ ] **Guest Trip History (`/(guest)/trips/page.tsx`)**:
  - [ ] Tabbed views: "Upcoming", "Past", "Cancelled".
  - [ ] Trip card component displaying property photo, title, location (e.g., "Udaipur, Rajasthan"), dates, booking code (`TG-XXXXXXXX`), and status badge.
  - [ ] "Cancel Reservation" modal with dynamic refund entitlement preview before confirmation.
  - [ ] "Download Invoice" button linking to generated PDF invoice.
- [ ] **Host Reservation Management (`/(host)/reservations/page.tsx`)**:
  - [ ] Filterable table and monthly calendar view of incoming guests.
  - [ ] Guest contact modal showing guest name, verified phone number (+91), number of adults/children, and special requests.
  - [ ] "Confirm Check-in" action button (enabled on check-in date) transitioning status to `CHECKED_IN`.
  - [ ] Financial payout preview showing Gross Tariff, Commission deducted, TDS (1%), and Net Receivable.

---

## 8. API Contracts

### 8.1 POST `/api/v1/bookings`
Initiates a new reservation, locks dates in Redis, and prepares payment.

**Request Header**: `Authorization: Bearer <JWT_GUEST_TOKEN>`  
**Request Body**:
```json
{
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "checkInDate": "2026-12-15",
  "checkOutDate": "2026-12-18",
  "numGuests": 2,
  "guestNote": "Arriving around 3 PM by cab from Jaipur Railway Station. Need extra towels if possible."
}
```

**Response `201 Created`**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "bookingCode": "TG-A7K3M9X2",
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "propertyTitle": "Heritage Haveli with Lake Pichola View",
  "status": "AWAITING_PAYMENT",
  "checkInDate": "2026-12-15",
  "checkOutDate": "2026-12-18",
  "numNights": 3,
  "numGuests": 2,
  "pricing": {
    "basePricePerNightPaise": 450000,
    "displayBasePricePerNight": "₹4,500.00",
    "totalBasePricePaise": 1350000,
    "displayTotalBasePrice": "₹13,500.00",
    "cleaningFeePaise": 50000,
    "displayCleaningFee": "₹500.00",
    "serviceFeePaise": 168000,
    "displayServiceFee": "₹1,680.00",
    "totalAmountPaise": 1568000,
    "displayTotalAmount": "₹15,680.00",
    "currency": "INR"
  },
  "cancellationPolicy": "MODERATE",
  "lockExpiresAt": "2026-11-20T17:26:10Z",
  "createdAt": "2026-11-20T17:16:10Z"
}
```

**Response `409 Conflict` (Dates Unavailable)**:
```json
{
  "timestamp": "2026-11-20T17:16:11Z",
  "status": 409,
  "error": "Conflict",
  "errorCode": "DATES_NOT_AVAILABLE",
  "message": "One or more requested dates between 2026-12-15 and 2026-12-18 are already reserved by another guest."
}
```

---

### 8.2 GET `/api/v1/bookings/{id}`
Retrieves comprehensive details of a reservation.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Response `200 OK`**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "bookingCode": "TG-A7K3M9X2",
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "propertyTitle": "Heritage Haveli with Lake Pichola View",
  "propertyAddress": "14 Gangaur Ghat Marg, Udaipur, Rajasthan 313001",
  "guest": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "fullName": "Aarav Sharma",
    "phone": "+919876543210"
  },
  "host": {
    "userId": "2c3d4e5f-6a7b-8c9d-0e1f-2a3b4c5d6e7f",
    "fullName": "Vikramaditya Singh",
    "phone": "+919829012345"
  },
  "checkInDate": "2026-12-15",
  "checkOutDate": "2026-12-18",
  "numNights": 3,
  "numGuests": 2,
  "status": "CONFIRMED",
  "cancellationPolicy": "MODERATE",
  "totalAmountPaise": 1568000,
  "displayTotalAmount": "₹15,680.00",
  "cleaningFeePaise": 50000,
  "serviceFeePaise": 168000,
  "guestNote": "Arriving around 3 PM by cab from Jaipur Railway Station.",
  "createdAt": "2026-11-20T17:16:10Z"
}
```

---

### 8.3 GET `/api/v1/bookings/my-trips?status=CONFIRMED&page=0&size=10`
Returns paginated list of reservations for the authenticated guest.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
      "bookingCode": "TG-A7K3M9X2",
      "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
      "propertyTitle": "Heritage Haveli with Lake Pichola View",
      "city": "Udaipur",
      "coverImageUrl": "https://travellgo-photos.s3.ap-south-1.amazonaws.com/properties/haveli_cover.jpg",
      "checkInDate": "2026-12-15",
      "checkOutDate": "2026-12-18",
      "numNights": 3,
      "totalAmountPaise": 1568000,
      "displayTotalAmount": "₹15,680.00",
      "status": "CONFIRMED"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

---

### 8.4 GET `/api/v1/bookings/host-reservations?propertyId=7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b&page=0&size=20`
Returns reservations for listings owned by the authenticated host.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
      "bookingCode": "TG-A7K3M9X2",
      "guestName": "Aarav Sharma",
      "guestPhone": "+919876543210",
      "checkInDate": "2026-12-15",
      "checkOutDate": "2026-12-18",
      "numGuests": 2,
      "status": "CONFIRMED",
      "hostGrossPayoutPaise": 1330000,
      "displayGrossPayout": "₹13,300.00",
      "createdAt": "2026-11-20T17:16:10Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

---

### 8.5 POST `/api/v1/bookings/{id}/cancel`
Cancels an active reservation and calculates eligible refund.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Request Body**:
```json
{
  "reason": "Family medical emergency, unable to travel to Rajasthan this month."
}
```

**Response `200 OK`**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "bookingCode": "TG-A7K3M9X2",
  "status": "CANCELLED",
  "cancellationPolicy": "MODERATE",
  "refundEligibilityPercentage": 100,
  "refundAmountPaise": 1568000,
  "displayRefundAmount": "₹15,680.00",
  "cancellationReason": "Family medical emergency, unable to travel to Rajasthan this month.",
  "cancelledAt": "2026-11-22T09:30:00Z"
}
```

---

### 8.6 POST `/api/v1/bookings/{id}/check-in`
Host confirms physical check-in of guest on property.

**Request Header**: `Authorization: Bearer <JWT_HOST_TOKEN>`  
**Response `200 OK`**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "bookingCode": "TG-A7K3M9X2",
  "status": "CHECKED_IN",
  "checkedInAt": "2026-12-15T14:35:10Z",
  "escrowReleaseScheduledAt": "2026-12-16T14:35:10Z"
}
```

---

## 9. Validation Rules

| Field / Parameter | Target Entity / DTO | Validation Constraints | Failure HTTP Code & Error Message |
|:---|:---|:---|:---|
| `propertyId` | `CreateBookingRequest` | `@NotNull`, Valid UUID | `400 BAD_REQUEST: Property ID is mandatory` |
| `checkInDate` | `CreateBookingRequest` | `@NotNull`, `@FutureOrPresent` | `400 BAD_REQUEST: Check-in date cannot be in the past` |
| `checkOutDate` | `CreateBookingRequest` | `@NotNull`, Must be $> \text{checkInDate}$ | `400 BAD_REQUEST: Check-out must be at least 1 day after check-in` |
| `numGuests` | `CreateBookingRequest` | `@Min(1)`, $\le \text{property.maxGuests}$ | `400 BAD_REQUEST: Number of guests exceeds property maximum capacity` |
| `guestNote` | `CreateBookingRequest` | Optional, Max 500 characters | `400 BAD_REQUEST: Guest note cannot exceed 500 characters` |
| `reason` | `CancelBookingRequest` | `@NotBlank`, `@Size(min=10, max=500)` | `400 BAD_REQUEST: Cancellation reason must be between 10 and 500 characters` |
| Self-Booking Check | Service Logic | `guestUserId != property.hostUserId` | `400 BAD_REQUEST: Host cannot book their own property listing` |
| Availability Lock | Redis Lock | Multi-key atomic lock check | `409 CONFLICT: Requested dates are already reserved` |

---

## 10. Security Requirements

- **Strict Role-Based Authorization**:
  - `POST /api/v1/bookings` and `GET /api/v1/bookings/my-trips` require authenticated guest (`ROLE_GUEST` or `ROLE_HOST`).
  - `GET /api/v1/bookings/host-reservations` and `POST /api/v1/bookings/{id}/check-in` require listing host identity matching `prop_properties.host_user_id` or platform `ROLE_ADMIN`.
- **Identity Isolation**: A user can only inspect bookings where `guestUserId == auth.id` OR `hostUserId == auth.id`. Any unauthorized access attempt returns `403 FORBIDDEN`.
- **Race Condition Immunity**: Database constraints (`chk_book_bookings_dates`, `chk_book_bookings_guest_not_host`) combined with Redis multi-date locks prevent fraudulent double bookings.
- **SQL & Injection Defense**: All queries parameterize input via Spring Data JPA repositories with prepared statements.

---

## 11. Testing Strategy

### 11.1 Unit Tests (JUnit 5 + Mockito)
- Test `FareCalculationService` computes weekday, weekend, seasonal, cleaning, and platform fees accurately in paise.
- Test `CancellationPolicyEngine` returns exact refund percentages across FLEXIBLE, MODERATE, and STRICT rules for various lead times.
- Test `BookingCodeGenerator` produces 12-character format with `TG-` prefix.
- Test state transition validity and exception throwing on illegal transitions (e.g., trying to check in an `EXPIRED` booking).

### 11.2 Concurrency & Integration Tests (Testcontainers + Embedded Redis)
- **Concurrent Lock Test**: Simulate 20 concurrent threads trying to book the exact same property for the same weekend in Goa; verify exactly 1 succeeds and 19 receive `409 Conflict`.
- **Rollback Test**: Simulate failure acquiring date lock 4 in a 5-night sequence; verify dates 1, 2, and 3 are released from Redis immediately.
- **Scheduler Test**: Insert `AWAITING_PAYMENT` booking with timestamp 11 minutes in the past; trigger `BookingExpirationScheduler` and assert status changes to `EXPIRED` and Redis keys are freed.
- **Event Flow Test**: Verify publishing `BookingConfirmedEvent` properly notifies listening handlers.

---

## 12. Acceptance Criteria

- [x] All 6 Booking REST endpoints implemented adhering to the defined JSON schemas.
- [x] Concurrency test confirms zero double-bookings under concurrent thread pressure.
- [x] Redis atomic date locking uses `lock:property:{id}:{date}` with 10-minute TTL.
- [x] Booking codes follow format `TG-XXXXXXXX`.
- [x] All prices calculated in integer paise (`BIGINT`) with exact fee and tax breakdowns.
- [x] Cancellation policy refunds compute according to FLEXIBLE, MODERATE, and STRICT rules.
- [x] Scheduled job expires unpaid bookings after 10 minutes and removes Redis locks.
- [x] Domain events (`BookingCreatedEvent`, `BookingConfirmedEvent`, etc.) fire reliably across module boundaries.
- [x] Next.js 15 pages render responsive trip cards and checkout summaries.

---

## 13. Completion Checklist

- [ ] `V6__create_booking_tables.sql` applied via Flyway.
- [ ] JPA entities and repositories implemented in `com.travellgo.booking`.
- [ ] `RedisDateLockService` configured and tested with Redis 7.
- [ ] Fare computation service and cancellation policy engine implemented with unit test coverage.
- [ ] `BookingController` registered with Spring Security authorization filters.
- [ ] ShedLock configured for `BookingExpirationScheduler`.
- [ ] Next.js 15 guest checkout, trip history, and host calendar pages completed.
- [ ] Integration tests executed and passed in CI pipeline.