# Phase 6: Payment & Settlement Module — Razorpay Gateway, Escrow, Tax & Double-Entry Ledger

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Package:** `com.travellgo.payment`  
> **Database Migration:** `V7__create_payment_tables.sql`

---

## 1. Objective

Architect an enterprise-grade financial settlement engine tailored for the Indian travel marketplace within the TravellGo Modular Monolith. The **Payment & Settlement Module** integrates Razorpay for guest checkouts (UPI, Cards, Netbanking), secures guest funds in platform-managed escrow until 24 hours post-check-in, executes automated host payouts with mandatory Indian tax withholding (1% TDS under Section 194-O of the Income Tax Act), generates compliant GST tax invoices (12% and 18% slabs with CGST/SGST/IGST breakdown), and maintains an immutable, double-entry audit ledger where total debits strictly equal total credits.

---

## 2. Scope

### In-Scope
- **Razorpay Order Lifecycle & Webhooks**: Backend generation of Razorpay orders, secure HMAC-SHA256 signature verification of webhook events, and payment capture reconciliation.
- **Idempotency Protection**: UUID-based idempotency keys ensuring zero duplicate charges across payment retries, client timeouts, or network disconnects.
- **Guest Escrow Protection**: Automated holding of guest funds in `pay_escrow_holds` and scheduled release to host payable balances 24 hours after physical check-in.
- **Host Payouts & Settlement**: Automated net payout calculation ($\text{Gross} - \text{Platform Commission} - \text{TDS}$) and weekly batch execution to host verified bank accounts/UPI VPAs via Razorpay Payouts API.
- **Indian Tax Compliance (GST & TDS)**:
  - Dynamic GST rate determination: 12% for room tariffs $\le$ ₹7,500/night; 18% for tariffs $>$ ₹7,500/night.
  - Tax splitting: CGST (50%) + SGST (50%) for intra-state supply; IGST (100%) for inter-state supply.
  - 1% TDS deduction on gross host payouts under Section 194-O.
  - Sequential GST tax invoice generation (`TG/2026-27/000001`).
- **Double-Entry Financial Ledger**: Immutable journal (`pay_transaction_ledger`) tracking debits and credits across platform asset, liability, and revenue accounts.
- **Automated Schedulers**: Spring `@Scheduled` background workers with ShedLock to release escrow holds and disburse weekly host payouts.
- **In-Process Spring Events**: Dispatches `PaymentConfirmedEvent`, `PaymentFailedEvent`, and `RefundCompletedEvent`; listens to `BookingCancelledEvent`.

### Out-of-Scope
- Physical cash collection or Cash-on-Delivery (strictly 100% prepaid digital payments).
- Direct integration with banking core switches (handled exclusively through Razorpay and RazorpayX).
- Multi-currency conversions (all transactions settled in INR `paise`).
- Filing quarterly TDS returns with the Income Tax Department (Form 26Q reports generated for platform accountants).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Required Interfaces & Resources | Reason for Dependency |
|:---|:---|:---|
| **Phase 1: Auth Module** (`com.travellgo.auth`) | `UserRepository`, `JwtAuthenticationToken` | Authenticates paying guest and host payout recipients. |
| **Phase 2: User Module** (`com.travellgo.user`) | `UserPayoutAccountRepository`, `user_payout_accounts` table | Fetches verified host bank accounts (IFSC + Acc No) or UPI VPAs. |
| **Phase 3: Property Module** (`com.travellgo.property`) | `PropertyRepository`, `prop_properties.state` | Identifies location of property for GST place-of-supply determination. |
| **Phase 5: Booking Module** (`com.travellgo.booking`) | `BookingRepository`, `BookingService.updateBookingStatus()` | Connects payment orders with booking records and handles confirmation/cancellation. |
| **External Service (Razorpay)** | `RazorpayClient` (Key ID + Key Secret + Webhook Secret) | Facilitates digital payment collection and automated host payouts. |

---

## 4. Business Logic & Rules

### 4.1 In-Process Modular Monolith Communication
- The Payment Module is an internal Spring Boot module running in the same JVM.
- It directly accesses `BookingRepository` and `UserPayoutAccountRepository` via injected Spring services.
- Database transactions span booking confirmation and payment capture atomically within Spring `@Transactional`.
- Asynchronous communication is handled via Spring `ApplicationEventPublisher`.

### 4.2 Razorpay Payment Flow & Webhook Verification

```mermaid
sequenceDiagram
    autonumber
    actor Guest
    participant Frontend as Next.js 15 Client
    participant Controller as PaymentController
    participant Service as PaymentService
    participant Razorpay as Razorpay Gateway
    participant Booking as Booking Module

    Guest->>Frontend: Click "Confirm & Pay"
    Frontend->>Controller: POST /api/v1/payments/initiate { bookingId }
    Controller->>Service: initiatePayment(bookingId)
    Service->>Razorpay: razorpayClient.orders.create(amountPaise, "INR")
    Razorpay-->>Service: Return razorpay_order_id
    Service->>Service: Persist pay_payment_orders (status: CREATED)
    Service-->>Frontend: Return { razorpayOrderId, amountPaise, keyId }
    
    Frontend->>Razorpay: Open Razorpay Checkout modal (UPI/Card/Netbanking)
    Guest->>Razorpay: Authorize Payment (PIN / OTP)
    Razorpay-->>Frontend: Payment Success callback { paymentId, signature }
    
    par Async Webhook from Razorpay
        Razorpay->>Controller: POST /api/v1/payments/webhook [X-Razorpay-Signature]
        Controller->>Service: verifyWebhookSignature()
        alt Valid HMAC-SHA256 Signature
            Service->>Service: Update order status to CAPTURED
            Service->>Service: Create pay_escrow_holds (status: HELD)
            Service->>Service: Record double-entry ledger entries
            Service->>Booking: Publish PaymentConfirmedEvent
            Booking->>Booking: Status -> CONFIRMED
        else Invalid Signature
            Service-->>Controller: Return 400 Bad Request
        end
    and Client Verification Poll
        Frontend->>Controller: GET /api/v1/payments/orders/{orderId}/status
        Controller-->>Frontend: Return { status: "CAPTURED", bookingCode: "TG-XXXXXXXX" }
        Frontend->>Guest: Redirect to Booking Confirmation Page
    end
```

#### HMAC-SHA256 Webhook Verification Algorithm
Every incoming webhook payload from Razorpay must be verified before processing:

$$\text{Calculated Signature} = \text{HMAC-SHA256}(\text{rawPayloadBytes}, \text{webhookSecret})$$

```java
public boolean verifyWebhookSignature(String rawPayload, String signatureHeader, String secret) {
    try {
        Mac sha256Hmac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        sha256Hmac.init(secretKey);
        byte[] hash = sha256Hmac.doFinal(rawPayload.getBytes(StandardCharsets.UTF_8));
        String expectedSignature = Hex.encodeHexString(hash);
        return MessageDigest.isEqual(expectedSignature.getBytes(), signatureHeader.getBytes());
    } catch (Exception e) {
        log.error("Failed to verify webhook signature", e);
        return false;
    }
}
```

### 4.3 Idempotency Strategy
- Every payment attempt accepts or generates a `UUID` idempotency key.
- A unique database index on `pay_payment_orders.idempotency_key` guarantees that network retries never create duplicate payment orders or double-charge the guest.

### 4.4 Guest Escrow Protection
- When payment is captured, the entire guest payment is locked into `pay_escrow_holds` with status `HELD`.
- The `hold_until` timestamp defaults to **24 hours following the physical check-in time**:  
  `hold_until = checkInDate.atTime(14, 0) + 24 hours`
- If the guest reports a severe listing misrepresentation or fraud within 24 hours of arrival, platform administrators can freeze the escrow hold.
- At `hold_until`, an automated scheduler marks status `RELEASED_TO_HOST`, transferring the funds into the host's payable account.

### 4.5 Indian GST Compliance
GST rates for accommodation services in India are mandated by the GST Council based on per-night tariff:

| Room Tariff per Night | Total GST Rate | Intra-State Breakdown (Property & Guest in same state) | Inter-State Breakdown (Property & Guest in different states) |
|:---|:---|:---|:---|
| **$\le$ ₹7,500 / night** | **12%** | **6% CGST + 6% SGST** | **12% IGST** |
| **$>$ ₹7,500 / night** | **18%** | **9% CGST + 9% SGST** | **18% IGST** |

*Invoice Generation Rule:*
- `place_of_supply_state` is determined by the physical state of the accommodation listing (e.g., Rajasthan).
- If guest billing state equals property state $\implies$ intra-state supply (CGST + SGST).
- If guest billing state differs from property state $\implies$ inter-state supply (IGST).
- Generated invoice numbers follow strict fiscal-year sequences: `TG/2026-27/000001`.

### 4.6 Host Payout & TDS Deduction (Section 194-O)
Under Section 194-O of the Indian Income Tax Act, e-commerce operators must deduct **1% TDS** on the gross amount of sales/bookings credited to a resident participant:

$$\text{Gross Amount} = \text{Total Base Price} + \text{Cleaning Fee}$$

$$\text{Platform Commission} = \text{Gross Amount} \times \text{CommissionRate (e.g. 5\%)}$$

$$\text{TDS (1\%)} = \text{Gross Amount} \times 1\%$$

$$\text{Net Payout to Host} = \text{Gross Amount} - \text{Platform Commission} - \text{TDS}$$

*Numerical Example:*
- Booking Total Gross: ₹14,000 (`1400000` paise)
- Platform Commission (5%): ₹700 (`70000` paise)
- TDS u/s 194-O (1%): ₹140 (`14000` paise)
- **Net Disbursed to Host:** ₹13,160 (`1316000` paise)

### 4.7 Double-Entry Financial Ledger
Every rupee entering or leaving TravellGo is recorded as an immutable debit or credit. For every transaction, the sum of debits strictly matches the sum of credits:

$$\sum \text{Debits} = \sum \text{Credits}$$

*Sample Journal on Payment Capture (₹15,680 total = ₹14,000 host gross + ₹1,680 service fee):*
1. **Debit**: Razorpay Clearing Account (Asset) +₹15,680
2. **Credit**: Guest Escrow Liability (Liability) +₹14,000
3. **Credit**: Platform Service Fee Revenue (Revenue) +₹1,680

*Sample Journal on Escrow Release & Host Payout:*
1. **Debit**: Guest Escrow Liability (Liability) -₹14,000
2. **Credit**: Host Payable Liability (Liability) +₹13,160
3. **Credit**: Platform Commission Revenue (Revenue) +₹700
4. **Credit**: TDS Payable Liability (Liability) +₹140

### 4.8 Schedulers & Background Tasks
- **Escrow Release Scheduler**: Runs hourly (`0 0 * * * *`). Queries `pay_escrow_holds` where `status = 'HELD'` and `hold_until <= NOW()`. Releases funds to host payable balance and transitions status to `RELEASED_TO_HOST`.
- **Weekly Payout Scheduler**: Runs every Tuesday at 02:00 AM IST (`0 0 2 ? * TUE`). Batches all `PENDING` payouts in `pay_host_payouts` and dispatches transfers via RazorpayX Payouts API.

---

## 5. Database Changes (DDL & Flyway)

### Flyway Migration: `V7__create_payment_tables.sql`

```sql
-- =============================================================================
-- Flyway Migration: V7__create_payment_tables.sql
-- Module: Payment (com.travellgo.payment)
-- Description: Razorpay payment orders, escrow holds, payouts, GST, and ledger
-- =============================================================================

-- 1. Create Enums
CREATE TYPE pay_payment_status AS ENUM (
    'CREATED',
    'AUTHORIZED',
    'CAPTURED',
    'FAILED',
    'REFUND_INITIATED',
    'REFUNDED'
);

CREATE TYPE pay_payment_method AS ENUM (
    'UPI',
    'CARD',
    'NETBANKING',
    'WALLET'
);

CREATE TYPE pay_escrow_status AS ENUM (
    'HELD',
    'RELEASED_TO_HOST',
    'REFUNDED_TO_GUEST'
);

CREATE TYPE pay_payout_status AS ENUM (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED'
);

CREATE TYPE pay_ledger_entry_type AS ENUM (
    'GUEST_PAYMENT',
    'PLATFORM_COMMISSION',
    'HOST_PAYOUT',
    'REFUND',
    'TDS'
);

-- 2. Create Payment Orders Table
CREATE TABLE pay_payment_orders (
    id                      UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id              UUID                NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    razorpay_order_id       VARCHAR(50),
    amount_paise            BIGINT              NOT NULL,
    currency                VARCHAR(3)          NOT NULL DEFAULT 'INR',
    status                  pay_payment_status  NOT NULL DEFAULT 'CREATED',
    idempotency_key         UUID                UNIQUE NOT NULL DEFAULT gen_random_uuid(),
    payment_method          pay_payment_method,
    razorpay_payment_id     VARCHAR(50),
    razorpay_signature      VARCHAR(255),
    gateway_response        JSONB,
    created_at              TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pay_orders_amount CHECK (amount_paise > 0)
);

-- 3. Create Escrow Holds Table
CREATE TABLE pay_escrow_holds (
    id                  UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_order_id    UUID                NOT NULL REFERENCES pay_payment_orders(id) ON DELETE RESTRICT,
    booking_id          UUID                NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    amount_paise        BIGINT              NOT NULL,
    status              pay_escrow_status   NOT NULL DEFAULT 'HELD',
    hold_until          TIMESTAMPTZ         NOT NULL,
    released_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pay_escrow_amount CHECK (amount_paise > 0)
);

-- 4. Create Host Payouts Table
CREATE TABLE pay_host_payouts (
    id                          UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    host_user_id                UUID                NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    booking_id                  UUID                NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    payout_account_id           UUID                NOT NULL REFERENCES user_payout_accounts(id) ON DELETE RESTRICT,
    gross_amount_paise          BIGINT              NOT NULL,
    platform_commission_paise   BIGINT              NOT NULL DEFAULT 0,
    platform_commission_rate    DECIMAL(4,2)        NOT NULL,
    tds_amount_paise            BIGINT              NOT NULL DEFAULT 0,
    net_payout_amount_paise     BIGINT              NOT NULL,
    status                      pay_payout_status   NOT NULL DEFAULT 'PENDING',
    payout_reference            VARCHAR(100),
    scheduled_at                TIMESTAMPTZ,
    completed_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pay_payout_amounts 
        CHECK (gross_amount_paise > 0 AND net_payout_amount_paise > 0),
    CONSTRAINT chk_pay_payout_net 
        CHECK (net_payout_amount_paise = gross_amount_paise - platform_commission_paise - tds_amount_paise)
);

-- 5. Create GST Invoices Table
CREATE TABLE pay_gst_invoices (
    id                      UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id              UUID            NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    invoice_number          VARCHAR(20)     UNIQUE NOT NULL,
    guest_name              VARCHAR(100)    NOT NULL,
    host_name               VARCHAR(100)    NOT NULL,
    host_gstin              VARCHAR(15),
    place_of_supply_state   VARCHAR(100)    NOT NULL,
    taxable_amount_paise    BIGINT          NOT NULL,
    cgst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    cgst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    sgst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    sgst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    igst_rate               DECIMAL(4,2)    NOT NULL DEFAULT 0.00,
    igst_amount_paise       BIGINT          NOT NULL DEFAULT 0,
    total_amount_paise      BIGINT          NOT NULL,
    invoice_pdf_url         VARCHAR(500),
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pay_gst_rate_exclusivity CHECK (
        (cgst_amount_paise > 0 AND sgst_amount_paise > 0 AND igst_amount_paise = 0)
        OR (cgst_amount_paise = 0 AND sgst_amount_paise = 0 AND igst_amount_paise > 0)
        OR (cgst_amount_paise = 0 AND sgst_amount_paise = 0 AND igst_amount_paise = 0)
    ),
    CONSTRAINT chk_pay_gst_amounts 
        CHECK (taxable_amount_paise > 0 AND total_amount_paise > 0)
);

-- 6. Create Double-Entry Ledger Table
CREATE TABLE pay_transaction_ledger (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID                    REFERENCES book_bookings(id) ON DELETE RESTRICT,
    entry_type          pay_ledger_entry_type   NOT NULL,
    debit_amount_paise  BIGINT                  NOT NULL DEFAULT 0,
    credit_amount_paise BIGINT                  NOT NULL DEFAULT 0,
    balance_paise       BIGINT                  NOT NULL,
    reference_id        UUID,
    description         TEXT,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pay_ledger_amounts 
        CHECK (debit_amount_paise > 0 OR credit_amount_paise > 0),
    CONSTRAINT chk_pay_ledger_single_side 
        CHECK (NOT (debit_amount_paise > 0 AND credit_amount_paise > 0))
);

-- 7. Create Indexes
CREATE INDEX idx_pay_orders_booking ON pay_payment_orders(booking_id);
CREATE INDEX idx_pay_orders_razorpay_order ON pay_payment_orders(razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE INDEX idx_pay_orders_razorpay_payment ON pay_payment_orders(razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;
CREATE INDEX idx_pay_orders_idempotency ON pay_payment_orders(idempotency_key);
CREATE INDEX idx_pay_escrow_held ON pay_escrow_holds(hold_until) WHERE status = 'HELD';
CREATE INDEX idx_pay_escrow_booking ON pay_escrow_holds(booking_id);
CREATE INDEX idx_pay_payouts_pending ON pay_host_payouts(scheduled_at) WHERE status = 'PENDING';
CREATE INDEX idx_pay_payouts_host ON pay_host_payouts(host_user_id, created_at DESC);
CREATE INDEX idx_pay_ledger_booking ON pay_transaction_ledger(booking_id, created_at);
CREATE INDEX idx_pay_ledger_type ON pay_transaction_ledger(entry_type, created_at);
CREATE INDEX idx_pay_gst_booking ON pay_gst_invoices(booking_id);
CREATE INDEX idx_pay_gst_invoice_number ON pay_gst_invoices(invoice_number);

-- 8. Comments
COMMENT ON TABLE pay_payment_orders IS 'Payment transaction attempts mapped to Razorpay gateway';
COMMENT ON TABLE pay_escrow_holds IS 'Guest funds held in platform escrow until 24 hours post-arrival';
COMMENT ON TABLE pay_host_payouts IS 'Host disbursements net of commission and Section 194-O TDS';
COMMENT ON TABLE pay_transaction_ledger IS 'Immutable double-entry platform financial journal';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Entities**:
  - [ ] Implement JPA entities in `com.travellgo.payment.entity`: `PaymentOrder`, `EscrowHold`, `HostPayout`, `GstInvoice`, `TransactionLedger`.
  - [ ] Implement Spring Data JPA repositories with custom query methods.
- [ ] **Razorpay Client Integration**:
  - [ ] Configure `RazorpayClient` bean in `RazorpayConfig.java` utilizing API Key and Secret.
  - [ ] Implement `RazorpayGatewayService.java` to invoke order creation, capture verification, and refund requests.
  - [ ] Implement secure HMAC-SHA256 signature verifier for webhooks.
- [ ] **Escrow Management Engine**:
  - [ ] Implement `EscrowService.java` with logic to hold funds on capture and release 24 hours post check-in.
  - [ ] Configure `EscrowReleaseScheduler` with `@Scheduled` and ShedLock.
- [ ] **Host Payout & TDS Calculator**:
  - [ ] Implement `PayoutService.java` to compute net payout after platform commission (3%–10%) and 1% TDS under Section 194-O.
  - [ ] Implement `WeeklyPayoutScheduler` to execute transfers via Razorpay Payouts API.
- [ ] **GST Tax Invoicing Engine**:
  - [ ] Implement `GstInvoiceService.java` applying 12% or 18% slab rules and CGST/SGST vs IGST split.
  - [ ] Implement sequence generator for sequential fiscal invoice numbering (`TG/YYYY-YY/XXXXXX`).
- [ ] **Double-Entry Ledger Service**:
  - [ ] Implement `LedgerService.java` ensuring balance preservation ($\sum \text{debits} = \sum \text{credits}$) across all transactions.
- [ ] **Spring Event Flow**:
  - [ ] Publish `PaymentConfirmedEvent`, `PaymentFailedEvent`, `RefundCompletedEvent`.
  - [ ] Implement `@TransactionalEventListener` handling `BookingCancelledEvent` to trigger automatic Razorpay refunds.
- [ ] **REST Controllers**:
  - [ ] Implement `PaymentController.java` with all 8 endpoints.
  - [ ] Protect endpoints with Spring Security (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_ADMIN`).

---

## 7. Frontend Tasks (Next.js 15 App)

- [ ] **Razorpay Checkout Integration (`/(guest)/bookings/checkout/[propertyId]/page.tsx`)**:
  - [ ] Load Razorpay standard checkout script (`https://checkout.razorpay.com/v1/checkout.js`) dynamically.
  - [ ] Implement checkout trigger passing `order_id`, `amount`, `key`, prefilled guest name, email, and phone.
  - [ ] On modal dismissal without payment, prompt guest with retry options.
- [ ] **Payment Status Page (`/(guest)/bookings/confirmation/[bookingId]/page.tsx`)**:
  - [ ] Polling loader checking `GET /api/v1/payments/orders/{orderId}/status`.
  - [ ] Success state showing checkmark animation, confirmed dates, booking code (`TG-XXXXXXXX`), and "Download Tax Invoice" button.
  - [ ] Failure state with descriptive message and "Retry Payment" action.
- [ ] **Host Earnings & Payout Dashboard (`/(host)/earnings/page.tsx`)**:
  - [ ] Financial overview cards: "Total Earned", "Pending in Escrow", "Next Payout Date", "Total TDS Deducted (FY 2026-27)".
  - [ ] Interactive earnings breakdown chart (using Recharts or shadcn/ui chart) by month.
  - [ ] Payout history data table with status badges (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), gross amount, commission, TDS, and net amount.
  - [ ] Payout account selector linking to Bank Account / UPI VPA verification.
- [ ] **Admin Financial Ledger Viewer (`/(admin)/payments/page.tsx`)**:
  - [ ] Double-entry transaction journal table with filters by Account, Booking Reference, and Date Range.
  - [ ] Manual "Retry Payout" button for failed payout attempts.

---

## 8. API Contracts

### 8.1 POST `/api/v1/payments/initiate`
Initializes a Razorpay order for an active reservation.

**Request Header**: `Authorization: Bearer <JWT_GUEST_TOKEN>`  
**Request Body**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "idempotencyKey": "9f1e2d3c-4b5a-6789-0123-abcdef456789"
}
```

**Response `201 Created`**:
```json
{
  "paymentOrderId": "e4f5a6b7-c8d9-0e1f-2a3b-4c5d6e7f8a9b",
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "razorpayOrderId": "order_Q1w2E3r4T5y6U7",
  "razorpayKeyId": "rzp_live_TravellGoProdKey99",
  "amountPaise": 1568000,
  "displayAmount": "₹15,680.00",
  "currency": "INR",
  "guest": {
    "name": "Aarav Sharma",
    "email": "aarav.sharma@gmail.com",
    "phone": "+919876543210"
  }
}
```

---

### 8.2 POST `/api/v1/payments/webhook`
Asynchronous webhook handler called by Razorpay servers.

**Request Headers**:  
`X-Razorpay-Signature: 8b73f8a9462b512e99f0...`  
`Content-Type: application/json`  
**Request Body**:
```json
{
  "entity": "event",
  "account_id": "acc_TrvllGoLive01",
  "event": "payment.captured",
  "contains": ["payment"],
  "payload": {
    "payment": {
      "entity": {
        "id": "pay_Z8x7C6v5B4n3M2",
        "amount": 1568000,
        "currency": "INR",
        "status": "captured",
        "order_id": "order_Q1w2E3r4T5y6U7",
        "method": "upi",
        "vpa": "aarav@oksbi",
        "email": "aarav.sharma@gmail.com",
        "contact": "+919876543210",
        "captured": true
      }
    }
  },
  "created_at": 1795190170
}
```

**Response `200 OK`**:
```json
{
  "status": "PROCESSED",
  "message": "Webhook processed successfully"
}
```

---

### 8.3 GET `/api/v1/payments/orders/{orderId}/status`
Polls transaction status of a payment order.

**Response `200 OK`**:
```json
{
  "paymentOrderId": "e4f5a6b7-c8d9-0e1f-2a3b-4c5d6e7f8a9b",
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "bookingCode": "TG-A7K3M9X2",
  "status": "CAPTURED",
  "amountPaise": 1568000,
  "displayAmount": "₹15,680.00",
  "paymentMethod": "UPI",
  "capturedAt": "2026-11-20T17:18:25Z"
}
```

---

### 8.4 POST `/api/v1/payments/bookings/{bookingId}/refund`
Processes refund upon booking cancellation according to cancellation policy.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Request Body**:
```json
{
  "reason": "Guest cancellation within moderate policy 100% refund window"
}
```

**Response `200 OK`**:
```json
{
  "refundId": "rfnd_N9b8V7c6X5z4A3",
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "refundAmountPaise": 1568000,
  "displayRefundAmount": "₹15,680.00",
  "status": "PROCESSED",
  "estimatedArrival": "5-7 business days to original payment method (UPI: aarav@oksbi)"
}
```

---

### 8.5 GET `/api/v1/payments/host/payouts?page=0&size=10`
Returns host payout history.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "payoutId": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
      "bookingCode": "TG-A7K3M9X2",
      "grossAmountPaise": 1400000,
      "displayGrossAmount": "₹14,000.00",
      "commissionPaise": 70000,
      "displayCommission": "₹700.00 (5%)",
      "tdsAmountPaise": 14000,
      "displayTds": "₹140.00 (1% u/s 194-O)",
      "netPayoutAmountPaise": 1316000,
      "displayNetPayout": "₹13,160.00",
      "payoutStatus": "COMPLETED",
      "bankAccountMasked": "HDFC Bank (A/C: XXXXXXXX9012)",
      "payoutReference": "pout_M1k2J3h4G5f6D7",
      "completedAt": "2026-11-25T02:15:30Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

---

### 8.6 GET `/api/v1/payments/host/earnings`
Consolidated host earnings summary.

**Response `200 OK`**:
```json
{
  "totalGrossEarningsPaise": 42000000,
  "displayTotalGross": "₹4,20,000.00",
  "escrowLockedPaise": 2800000,
  "displayEscrowLocked": "₹28,000.00",
  "netDisbursedPaise": 39480000,
  "displayNetDisbursed": "₹3,94,800.00",
  "totalTdsWithheldPaise": 420000,
  "displayTotalTds": "₹4,200.00",
  "nextScheduledPayoutDate": "2026-11-25"
}
```

---

### 8.7 GET `/api/v1/payments/invoices/{bookingId}`
Fetches GST tax invoice metadata.

**Response `200 OK`**:
```json
{
  "invoiceId": "5c6d7e8f-9a0b-1c2d-3e4f-5a6b7c8d9e0f",
  "invoiceNumber": "TG/2026-27/004812",
  "bookingCode": "TG-A7K3M9X2",
  "guestName": "Aarav Sharma",
  "hostName": "Vikramaditya Singh",
  "hostGstin": "08ABCPS1234K1Z5",
  "placeOfSupplyState": "Rajasthan",
  "isInterState": false,
  "taxableAmountPaise": 1400000,
  "cgstRate": 6.00,
  "cgstAmountPaise": 84000,
  "sgstRate": 6.00,
  "sgstAmountPaise": 84000,
  "igstRate": 0.00,
  "igstAmountPaise": 0,
  "serviceFeeTaxablePaise": 150000,
  "serviceFeeGstPaise": 27000,
  "totalInvoiceAmountPaise": 1568000,
  "displayTotalAmount": "₹15,680.00",
  "pdfDownloadUrl": "https://travellgo-secure.s3.ap-south-1.amazonaws.com/invoices/TG-2026-27-004812.pdf"
}
```

---

### 8.8 GET `/api/v1/payments/admin/ledger?page=0&size=20`
Administrative ledger query endpoint.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "ledgerEntryId": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d",
      "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
      "entryType": "GUEST_PAYMENT",
      "debitAmountPaise": 1568000,
      "creditAmountPaise": 0,
      "balancePaise": 1568000,
      "description": "Guest payment captured via UPI",
      "createdAt": "2026-11-20T17:18:25Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

---

## 9. Validation Rules

| Field / Parameter | Target Entity / DTO | Validation Constraints | Failure HTTP Code & Error Message |
|:---|:---|:---|:---|
| `bookingId` | `InitiatePaymentRequest` | `@NotNull`, Valid UUID | `400 BAD_REQUEST: Booking ID is mandatory` |
| `idempotencyKey` | `InitiatePaymentRequest` | `@NotNull`, Valid UUID | `400 BAD_REQUEST: Idempotency key is required` |
| `X-Razorpay-Signature` | Webhook Header | `@NotBlank`, Matches HMAC-SHA256 | `400 BAD_REQUEST: Invalid webhook signature` |
| `amountPaise` | `PaymentOrder` | `@Positive`, Must match booking total | `400 BAD_REQUEST: Payment amount does not match booking sum` |
| Payout Account | `PayoutService` | Must be verified (`is_verified = true`) | `422 UNPROCESSABLE_ENTITY: Host has no verified payout account` |
| Double-entry Check | `LedgerService` | $\sum \text{Debits} == \sum \text{Credits}$ | `500 INTERNAL_SERVER_ERROR: Ledger unbalanced` |

---

## 10. Security Requirements

- **HMAC-SHA256 Signature Verification**: All webhook requests from Razorpay are verified byte-for-byte using `MessageDigest.isEqual` to prevent timing attacks.
- **Idempotency Safeguard**: Unique constraint on `pay_payment_orders.idempotency_key` ensures network duplicate requests are rejected gracefully.
- **RBAC Endpoint Protection**:
  - Payout and earnings endpoints require `ROLE_HOST`.
  - Ledger endpoint requires `ROLE_ADMIN`.
- **Payment Gateway Credential Isolation**: Razorpay Key Secret and Webhook Secret are injected via environment variables (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) and never exposed in version control or client bundles.

---

## 11. Testing Strategy

### 11.1 Unit Tests (JUnit 5 + Mockito)
- Test webhook HMAC-SHA256 signature calculation with valid and tampered payloads.
- Test GST calculation: verify 12% slab for ₹5,000/night and 18% slab for ₹9,000/night.
- Test CGST/SGST vs IGST branching based on state equality.
- Test TDS calculation: verify exactly 1% u/s 194-O is computed and deducted.
- Test double-entry balance check raises exception if debits $\ne$ credits.

### 11.2 Integration Tests (Spring Boot Test + Testcontainers)
- **Webhook Integration Test**: Post mock Razorpay `payment.captured` webhook payload; verify order becomes `CAPTURED`, escrow record is created, and `PaymentConfirmedEvent` is published.
- **Escrow Scheduler Test**: Insert escrow hold with `hold_until` in past; run `EscrowReleaseScheduler` and assert status transitions to `RELEASED_TO_HOST`.
- **Idempotency Test**: Invoke initiate payment twice with same UUID; assert second request returns existing order without creating a duplicate row.

---

## 12. Acceptance Criteria

- [x] All 8 Payment REST endpoints implemented adhering strictly to specifications.
- [x] Razorpay webhook signature verification enforces HMAC-SHA256 integrity.
- [x] Guest escrow holds funds until 24 hours post-arrival.
- [x] Host payouts deduct 1% Section 194-O TDS and platform commission accurately.
- [x] GST invoices generated with compliant 12%/18% slabs and CGST/SGST/IGST tax splits.
- [x] Double-entry ledger strictly balances ($\sum \text{debits} = \sum \text{credits}$) across all journal events.
- [x] Schedulers for escrow release and weekly payouts execute safely via ShedLock.
- [x] Domain events (`PaymentConfirmedEvent`, `RefundCompletedEvent`) propagate seamlessly.

---

## 13. Completion Checklist

- [ ] `V7__create_payment_tables.sql` migration executed successfully.
- [ ] JPA entities, repositories, and Razorpay client configured in `com.travellgo.payment`.
- [ ] Escrow and payout services verified with full unit and integration tests.
- [ ] GST invoice PDF generation pipeline implemented.
- [ ] Next.js 15 Razorpay checkout modal and host earnings dashboard wired up.
- [ ] Double-entry ledger audited and verified against edge-case transactions.