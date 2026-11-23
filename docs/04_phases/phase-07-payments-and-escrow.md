# Phase 07: Payments, Escrow & Dual-Slab GST Financial Engine

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-07-PAY-ESCROW`  
**Target Milestone**: Production Financial Core  
**Author**: Principal Software Architect & Financial Systems Engineer  

---

## 1. Objective

Engineer and deploy an enterprise-grade, audit-compliant financial and payment processing engine for Indian Travelgo. The system orchestrates Razorpay payment gateway integration, cryptographic webhook verification, an immutable double-entry transaction ledger, guest payment escrow holds (released 24 hours post-check-in), statutory Indian tax compliance (Section 194-O Income Tax 1% TDS and Section 9(5) CGST Act dual-slab 12%/18% GST), automated B2C and B2B GST tax invoice generation, and bank/UPI payout disbursements.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Razorpay Payment Gateway Integration**: Order creation, custom checkout modal, payment verification via HMAC-SHA256 signature matching, and webhook event handling (`payment.captured`, `payment.failed`, `refund.processed`).
* **UUID Idempotency Control**: Header-driven (`Idempotency-Key`) duplicate prevention for all financial mutations and webhooks via Redis 7 token validation.
* **Escrow Settlement Pipeline**: Automated 24-hour post-check-in escrow lock, payout batch calculation, host/provider ledger credit, and Razorpay Payouts (Route/X) transfers.
* **Statutory Indian Tax Engine**:
  * **Section 9(5) CGST Act E-Commerce Operator Rules**: Platform liability for lodging GST.
  * **Dual-Slab Room GST**: 12% GST for room tariffs $\le$ ₹7,500/night; 18% GST for tariffs $>$ ₹7,500/night.
  * **Platform Commission GST**: 18% GST on platform service fees.
  * **Section 194-O Income Tax Act**: 1% TDS withheld on gross booking amounts for non-exempt Indian residents.
* **Double-Entry General Ledger (`pay_ledger_entries`)**: Append-only, immutable transaction ledger ensuring total debits equal total credits across defined platform chart of accounts.
* **GST Tax Invoice Generator**: PDF generation with SAC codes (996311 for lodging, 996601 for vehicle rental, 998559 for platform fees), sequential financial year numbering, and digital signature/QR verification.

### Out-of-Scope
* International multi-currency processing (v1 is strictly INR / paise).
* Cryptographic cryptocurrency or foreign card DCC payments.
* Direct host merchant accounts (platform acts as the centralized collection and settlement entity under Section 9(5) CGST Act).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 01–03**: Spring Boot 3.4.x Modular Monolith setup, PostgreSQL 16 with `pgcrypto`, Redis 7 caching, and unified JWT authentication.
* **Phase 04–05**: Accommodation listing and inventory calendar schemas (`prop_properties`, `prop_rooms`, `prop_availability`).
* **Phase 06**: Accommodation reservation workflow (`book_accommodation_bookings`) in `PENDING_PAYMENT` state with Redlock concurrency.
* **External Accounts**: Activated Razorpay Merchant Account with Razorpay Route / Payouts enabled, API Key ID, and Webhook Secret configured.

---

## 4. Business Logic & Rules

### 4.1 Currency & Precision
* All monetary calculations and database representations are strictly in **`BIGINT` paise** (₹1.00 = 100 paise).
* Floating-point arithmetic (`float`, `double`) is strictly banned in all backend services; Java `BigDecimal` with `RoundingMode.HALF_UP` is used exclusively during intermediate percentage multiplications before round-off to paise.

### 4.2 Dynamic Commission Structure
* **Accommodation Listings**: Default commission rate is **8%** (800 basis points) on room tariff, configurable per host tier by platform administrators.
* **Vehicle Rental Listings**: Default launch commission rate is **0%** (free promotion for verified commercial fleet operators).

### 4.3 GST Section 9(5) Dual-Slab Engine
Under Section 9(5) of the CGST Act, 2017, the electronic commerce operator (Indian Travelgo) is liable to discharge GST on accommodation services supplied through it:
$$\text{Effective GST Rate} = \begin{cases} 12\%, & \text{if Base Room Tariff per night} \le ₹7,500 \text{ (750,000 paise)} \\ 18\%, & \text{if Base Room Tariff per night} > ₹7,500 \text{ (750,000 paise)} \end{cases}$$
* **Intra-State Supply** (Host State == Guest Place of Supply): Split equally into 6% CGST + 6% SGST (for 12% slab) or 9% CGST + 9% SGST (for 18% slab).
* **Inter-State Supply** (Host State != Guest Place of Supply): Billed as 12% or 18% IGST.
* **Platform Service Fee GST**: Platform charges an 18% GST (SAC 998559) on its 8% accommodation commission fee.

### 4.4 Income Tax Section 194-O (TDS)
* 1% TDS is legally withheld from the gross payout credited to the host/provider:
$$\text{TDS Deducted} = \lfloor \text{Gross Accommodation Tariff} \times 0.01 \rfloor$$
* Exemptions: Individual hosts whose gross turnover via platform $< ₹5,00,000$ in a financial year and have provided a valid PAN/Aadhaar may be exempt under statutory thresholds, but platform defaults to withholding 1% pending PAN verification.

### 4.5 Escrow Holding & Release Policy
```
Booking Paid & Confirmed
       │
       ▼
Funds Held in Escrow (pay_escrow_holds: HELD)
       │
       ▼
Guest Check-In Timestamp (T_checkin)
       │
       ▼ [Wait 24 Hours: Anti-Fraud & Quality Dispute Window]
       │
T_checkin + 24 Hours Elapsed & No Dispute Logged
       │
       ▼
Escrow Status -> ELIGIBLE_FOR_RELEASE
       │
       ▼
Daily Payout Cron Job Executes Batch Payout
       │
       ▼
Razorpay Payouts Transfer to Host Bank A/C / UPI
       │
Escrow Status -> RELEASED (Ledger Balanced)
```

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Migration Script: `V7__create_payment_tables.sql`

```sql
-- ============================================================================
-- Migration: V7__create_payment_tables.sql
-- Description: Financial Core, Razorpay Orders, Escrow Holds, Double-Entry Ledger, Invoices
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types for Financial States
CREATE TYPE payment_gateway_enum AS ENUM ('RAZORPAY', 'INTERNAL_WALLET');
CREATE TYPE payment_order_status_enum AS ENUM ('CREATED', 'ATTEMPTED', 'PAID', 'FAILED', 'EXPIRED');
CREATE TYPE transaction_type_enum AS ENUM ('BOOKING_PAYMENT', 'SECURITY_DEPOSIT', 'REFUND', 'PAYOUT', 'TDS_REMITTANCE', 'DISPUTE_ADJUSTMENT');
CREATE TYPE escrow_status_enum AS ENUM ('HELD', 'DISPUTED', 'ELIGIBLE_FOR_RELEASE', 'RELEASED', 'REFUNDED');
CREATE TYPE ledger_account_type_enum AS ENUM (
    'ASSET_ESCROW_BANK',            -- Funds held in Razorpay Nodal/Escrow
    'ASSET_GUEST_RECEIVABLE',       -- Unsettled guest dues
    'LIABILITY_ESCROW_HOST',        -- Owed to accommodation hosts
    'LIABILITY_ESCROW_PROVIDER',    -- Owed to vehicle providers
    'LIABILITY_ESCROW_DEPOSIT',     -- Refundable vehicle security deposit
    'LIABILITY_GST_CGST_PAYABLE',   -- 6% / 9% Output CGST
    'LIABILITY_GST_SGST_PAYABLE',   -- 6% / 9% Output SGST
    'LIABILITY_GST_IGST_PAYABLE',   -- 12% / 18% Output IGST
    'LIABILITY_TDS_194O_PAYABLE',   -- 1% TDS withheld to deposit with ITD
    'REVENUE_COMMISSION',           -- Indian Travelgo platform revenue
    'EXPENSE_PAYMENT_GATEWAY_FEE'   -- Razorpay 2% MDR expense
);
CREATE TYPE invoice_type_enum AS ENUM ('B2C_GUEST_TAX_INVOICE', 'B2B_HOST_COMMISSION_INVOICE', 'VEHICLE_RENTAL_BILL');

-- 2. Payment Orders (Razorpay Gateway Tracking)
CREATE TABLE pay_payment_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(32) NOT NULL UNIQUE,          -- e.g., ORD-202611-00891
    booking_id UUID NOT NULL,                          -- References accommodation or vehicle booking
    booking_type VARCHAR(20) NOT NULL,                 -- 'ACCOMMODATION' or 'VEHICLE'
    guest_user_id UUID NOT NULL,
    gateway payment_gateway_enum NOT NULL DEFAULT 'RAZORPAY',
    gateway_order_id VARCHAR(64) NOT NULL UNIQUE,      -- Razorpay order_id (order_xxxx)
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    amount_paid_paise BIGINT NOT NULL DEFAULT 0,
    status payment_order_status_enum NOT NULL DEFAULT 'CREATED',
    idempotency_key UUID NOT NULL UNIQUE,
    gateway_payment_id VARCHAR(64),                    -- Razorpay pay_xxxx
    gateway_signature VARCHAR(128),
    error_code VARCHAR(64),
    error_description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_order_booking ON pay_payment_orders(booking_id, booking_type);
CREATE INDEX idx_pay_order_guest ON pay_payment_orders(guest_user_id);
CREATE INDEX idx_pay_order_status ON pay_payment_orders(status);

-- 3. Escrow Holds (24-Hour Settlement Isolation)
CREATE TABLE pay_escrow_holds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_order_id UUID NOT NULL REFERENCES pay_payment_orders(id) ON DELETE RESTRICT,
    beneficiary_user_id UUID NOT NULL,                 -- Host or Vehicle Provider
    beneficiary_role VARCHAR(20) NOT NULL,             -- 'HOST' or 'VEHICLE_PROVIDER'
    gross_amount_paise BIGINT NOT NULL CHECK (gross_amount_paise > 0),
    platform_commission_paise BIGINT NOT NULL DEFAULT 0,
    commission_gst_paise BIGINT NOT NULL DEFAULT 0,
    tds_withheld_paise BIGINT NOT NULL DEFAULT 0,
    net_payout_paise BIGINT NOT NULL CHECK (net_payout_paise >= 0),
    status escrow_status_enum NOT NULL DEFAULT 'HELD',
    service_fulfillment_time TIMESTAMPTZ NOT NULL,     -- Check-in or pickup timestamp
    eligible_release_time TIMESTAMPTZ NOT NULL,        -- fulfillment_time + INTERVAL '24 hours'
    released_at TIMESTAMPTZ,
    payout_batch_id UUID,
    payout_utr VARCHAR(64),                            -- Bank UTR from RazorpayX
    hold_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_escrow_beneficiary ON pay_escrow_holds(beneficiary_user_id, status);
CREATE INDEX idx_pay_escrow_release ON pay_escrow_holds(status, eligible_release_time);

-- 4. Double-Entry Financial General Ledger
CREATE TABLE pay_ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_number VARCHAR(36) NOT NULL UNIQUE,    -- TXN-YYYYMMDD-XXXXXX
    payment_order_id UUID REFERENCES pay_payment_orders(id) ON DELETE RESTRICT,
    reference_id VARCHAR(64) NOT NULL,                 -- External reference (e.g. Booking UUID or Refund UUID)
    transaction_type transaction_type_enum NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pay_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES pay_ledger_transactions(id) ON DELETE CASCADE,
    account_type ledger_account_type_enum NOT NULL,
    debit_paise BIGINT NOT NULL DEFAULT 0 CHECK (debit_paise >= 0),
    credit_paise BIGINT NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_debit_credit_mutual_exclusive CHECK (
        (debit_paise > 0 AND credit_paise = 0) OR 
        (credit_paise > 0 AND debit_paise = 0)
    )
);

CREATE INDEX idx_ledger_entries_txn ON pay_ledger_entries(transaction_id);
CREATE INDEX idx_ledger_entries_account ON pay_ledger_entries(account_type, created_at);

-- 5. GST Tax Invoices
CREATE TABLE pay_gst_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(32) NOT NULL UNIQUE,        -- e.g., TG-202627-000452
    financial_year VARCHAR(7) NOT NULL,                -- e.g., '2026-27'
    invoice_type invoice_type_enum NOT NULL,
    booking_id UUID NOT NULL,
    recipient_user_id UUID NOT NULL,
    recipient_name VARCHAR(120) NOT NULL,
    recipient_gstin VARCHAR(15),                       -- Optional for B2C, required for B2B
    recipient_state_code VARCHAR(2) NOT NULL,          -- Indian State Code, e.g., '08' for Rajasthan, '27' for MH
    place_of_supply_state_code VARCHAR(2) NOT NULL,
    base_taxable_value_paise BIGINT NOT NULL CHECK (base_taxable_value_paise >= 0),
    sac_code VARCHAR(10) NOT NULL,                     -- '996311' or '996601' or '998559'
    cgst_rate NUMERIC(4,2) NOT NULL DEFAULT 0.00,
    cgst_amount_paise BIGINT NOT NULL DEFAULT 0,
    sgst_rate NUMERIC(4,2) NOT NULL DEFAULT 0.00,
    sgst_amount_paise BIGINT NOT NULL DEFAULT 0,
    igst_rate NUMERIC(4,2) NOT NULL DEFAULT 0.00,
    igst_amount_paise BIGINT NOT NULL DEFAULT 0,
    total_tax_paise BIGINT NOT NULL CHECK (total_tax_paise >= 0),
    grand_total_paise BIGINT NOT NULL CHECK (grand_total_paise > 0),
    pdf_s3_key VARCHAR(512),
    qr_code_data TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gst_invoices_booking ON pay_gst_invoices(booking_id);
CREATE INDEX idx_gst_invoices_fy ON pay_gst_invoices(financial_year, invoice_type);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Config**: Create `RazorpayConfig.java` reading `razorpay.key.id`, `razorpay.key.secret`, and `razorpay.webhook.secret` from environment variables.
- [ ] **Order Management**: Implement `PaymentOrderService.createAccommodationOrder(UUID bookingId, UUID guestId, String idempotencyKey)`:
  - Verify booking status is `PENDING_PAYMENT`.
  - Calculate dual-slab GST and total paise amount.
  - Call Razorpay API `/v1/orders` via Spring `WebClient` with receipt tag and amount.
  - Save `pay_payment_orders` record.
- [ ] **Signature Verification**: Build `RazorpaySignatureValidator.java` computing HMAC-SHA256 (`order_id + "|" + payment_id`) with platform secret.
- [ ] **Webhook Handling**: Implement `PaymentWebhookController.java` listening to `/api/v1/payments/webhook`:
  - Validate `X-Razorpay-Signature`.
  - Check idempotency in Redis with key `webhook:event:{eventId}` (TTL 7 days).
  - On `payment.captured`, execute `PaymentSettlementService.processCapturedPayment()`.
- [ ] **Double-Entry Ledger Engine**:
  - Implement `LedgerPostingService.recordBookingSettlement(PaymentOrder order, Breakdown taxBreakdown)`:
  - Assert that $\sum \text{Debits} == \sum \text{Credits}$; throw `UnbalancedLedgerException` on mismatch.
- [ ] **Escrow Cron Engine**:
  - Implement `@Scheduled(cron = "0 0 * * * *")` (hourly) `EscrowReleaseScheduler`:
  - Query `pay_escrow_holds` where `status = 'HELD'` and `eligible_release_time <= NOW()`.
  - Verify no open disputes exist in `admin_disputes`.
  - Transition status to `ELIGIBLE_FOR_RELEASE`.
  - Trigger host payout disbursement batch via RazorpayX Payout API.
- [ ] **GST Invoice PDF Generation**:
  - Implement `GstInvoiceService.java` using OpenPDF / iText to generate Indian standard tax invoices with state codes, SAC codes, and breakdown.
  - Upload PDF directly to S3 private bucket and store URL.

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Checkout Modal (`/(guest)/checkout/[bookingId]/page.tsx`)**:
  - Dynamic invoice preview breakdown: Room Base Rate, Dual-Slab GST (12% or 18% displayed transparently), Platform Service Fee, Total Payable in ₹.
  - Integration with Razorpay Standard Checkout SDK (`https://checkout.razorpay.com/v1/checkout.js`).
  - Pre-fill guest name, verified phone (`+91XXXXXXXXXX`), and email.
- [ ] **Payment Processing Screen (`/(guest)/checkout/processing/page.tsx`)**:
  - Polling status with backoff against `/api/v1/payments/status/{orderNumber}`.
  - Redux/Zustand state transition upon confirmed payment webhook.
- [ ] **Booking Confirmation Page (`/(guest)/bookings/[id]/confirmation/page.tsx`)**:
  - Display green checkmark, booking reference, receipt details, and "Download GST Tax Invoice" button.
- [ ] **Host Escrow & Payout Widget (`/(host)/earnings/page.tsx`)**:
  - Escrow pipeline tracker showing: "Funds Held in Escrow (Release in X hours)", "TDS Withheld (1%)", "Net Deposited".

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Create Razorpay Order
* **Endpoint**: `POST /api/v1/payments/create-order`
* **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
* **Request Payload**:
```json
{
  "bookingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "bookingType": "ACCOMMODATION",
  "guestStateCode": "27"
}
```
* **Response (HTTP 201 Created)**:
```json
{
  "success": true,
  "code": "PAYMENT_ORDER_CREATED",
  "message": "Payment order generated successfully",
  "data": {
    "orderNumber": "ORD-202611-00891",
    "gatewayOrderId": "order_NXg98YTr71LpqQ",
    "currency": "INR",
    "amountPaise": 1680000,
    "amountFormatted": "₹16,800.00",
    "tariffBreakdown": {
      "baseTariffPaise": 1500000,
      "baseTariffFormatted": "₹15,000.00",
      "perNightTariffPaise": 750000,
      "gstRatePercent": 12.00,
      "cgstPaise": 90000,
      "sgstPaise": 90000,
      "igstPaise": 0,
      "totalGstPaise": 180000
    },
    "razorpayKeyId": "rzp_live_MockTravelgoKey2026"
  }
}
```

### 8.2 Verify Razorpay Payment Signature
* **Endpoint**: `POST /api/v1/payments/verify-signature`
* **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
* **Request Payload**:
```json
{
  "orderNumber": "ORD-202611-00891",
  "gatewayOrderId": "order_NXg98YTr71LpqQ",
  "gatewayPaymentId": "pay_NXgANBvc98Kl10",
  "gatewaySignature": "9f83c6046e7f8d689ef2f9a2637b83648a73a3824bb23f81e7d23d83b6c7a6e1"
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "PAYMENT_VERIFIED",
  "message": "Payment confirmed and booking activated",
  "data": {
    "bookingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "bookingStatus": "CONFIRMED",
    "invoiceNumber": "TG-202627-000452",
    "escrowStatus": "HELD",
    "escrowReleaseTime": "2026-11-25T14:00:00+05:30"
  }
}
```

### 8.3 Razorpay Webhook Ingestion
* **Endpoint**: `POST /api/v1/payments/webhook`
* **Headers**: `X-Razorpay-Signature: <hex_digest>`
* **Payload**: Standard Razorpay `payment.captured` event payload.
* **Response (HTTP 200 OK)**: `{"status": "OK"}`

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `amountPaise` | `BIGINT` | Must match verified server-calculated booking total exactly | `400 BAD_REQUEST: Amount tampering detected` |
| `Idempotency-Key` | UUID v4 | Must be a valid UUID; checked against Redis cache for duplicate execution | `409 CONFLICT: Duplicate financial mutation` |
| `gatewaySignature` | Hex String (64 chars) | Computed HMAC-SHA256 must match `X-Razorpay-Signature` | `401 UNAUTHORIZED: Invalid signature` |
| `recipientStateCode` | String (2 digits) | Must match valid Indian GST State Code (`01` to `38`) | `422 UNPROCESSABLE: Invalid state code` |
| `recipientGstin` | String (15 chars) | Regex: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$` | `422 UNPROCESSABLE: Malformed GSTIN` |

---

## 10. Security Requirements

1. **HMAC-SHA256 Timing Attack Defense**: Comparison of computed and incoming signatures must use constant-time comparison (`MessageDigest.isEqual()`).
2. **Immutable Ledgers**: Table `pay_ledger_entries` has `UPDATE` and `DELETE` grants revoked for application database users; insertions only. Adjustments require countervailing balancing transactions.
3. **No Direct Webhook Reliance**: While webhooks provide immediate event notifications, client checkout verification also issues server-to-server Razorpay API verification (`GET /v1/payments/{paymentId}`) to guard against dropped webhooks.
4. **Zero Card Data Exposure**: Indian Travelgo never receives, stores, or handles raw Credit/Debit card numbers or CVVs, complying 100% with PCI-DSS SAQ A.

---

## 11. Testing Strategy

* **Unit Tests**:
  * Dual-Slab GST verification: Test edge cases (₹7,499.99 $\to$ 12%, ₹7,500.00 $\to$ 12%, ₹7,500.01 $\to$ 18%).
  * Double-entry balancing: Verify that any ledger transaction where $\sum \text{Debit} \neq \sum \text{Credit}$ throws `IllegalStateException`.
  * TDS calculation: Verify 1% deduction on paise amounts with integer truncation.
* **Integration Tests**:
  * Razorpay Webhook mock test using WireMock verifying signature calculation and idempotency replay attack resistance.
  * Escrow release cron job test: Advance clock by 24.1 hours post-check-in, trigger scheduler, verify status transitions to `ELIGIBLE_FOR_RELEASE`.

---

## 12. Acceptance Criteria

1. Accommodations booked under ₹7,500/night apply exactly 12% GST; bookings above ₹7,500/night apply 18% GST.
2. Every financial transaction writes balanced debit and credit entries to `pay_ledger_entries`.
3. Escrow holds remain strictly locked for 24 hours after confirmed check-in timestamp before becoming eligible for host payout.
4. Host earnings calculate 1% TDS deduction and dynamic commission (8% default) with complete audit trail.
5. GST invoice PDF is generated and downloadable with valid SAC code and state tax splits within 5 seconds of payment.

---

## 13. Completion Checklist

- [ ] Flyway script `V7__create_payment_tables.sql` applied cleanly in PostgreSQL.
- [ ] Razorpay test mode integration verified end-to-end with simulated card and UPI payments.
- [ ] Webhook receiver secured with constant-time HMAC-SHA256 validation.
- [ ] Ledger entry debit-credit balancing invariant enforced by database constraint and application assertions.
- [ ] Automated escrow release worker tested against time-shifted reservations.
- [ ] PDF invoice generation with SAC codes and QR code verified against Indian GST invoice layout standards.
