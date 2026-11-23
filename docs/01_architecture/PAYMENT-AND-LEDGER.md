# Indian Travelgo: Payment & Financial Ledger Architecture
**Platform**: Indian Travelgo (*Stay. Explore. Ride. Discover. All in One Place*)  
**Document**: Architectural Blueprint & Specification  
**Path**: `docs/01_architecture/PAYMENT-AND-LEDGER.md`  
**Status**: APPROVED / PRODUCTION-READY  

---

## 1. Executive Summary & Core Financial Philosophy

Indian Travelgo operates a unified dual-marketplace platform serving Indian domestic and international travelers:
1. **Accommodation Marketplace**: Unique Indian stays (Havelis, Houseboats, Homestays, Villas, Farmhouses, Plantation Bungalows).
2. **Commercial Vehicle Rental Marketplace**: Scooters, Motorcycles, and Self-Drive Cars exclusively sourced from licensed commercial fleet operators (Rent a Cab Scheme 1989 / Rent a Motorcycle Scheme 1997 with yellow-on-black commercial number plates; white-plate P2P rentals are strictly prohibited).

The financial engine is designed around four foundational pillars:
- **Immutable Double-Entry Ledger**: Every monetary movement is recorded as balanced debits and credits across chart of accounts. Money is never updated in-place; balances are derived from immutable journal entries.
- **Strict Monetary Representation in Paise**: All monetary amounts are stored and calculated as 64-bit signed integers (`BIGINT` in PostgreSQL, `long` in Java), representing Indian paise (₹1.00 = 100 paise; e.g., ₹1,25,000.00 is represented as `12500000` paise). Floating-point arithmetic (`float`, `double`) is strictly forbidden across backend and database schemas to eliminate rounding errors.
- **Automated Indian Tax & Regulatory Compliance**:
  - **GST Section 9(5) CGST Act 2017**: Travelgo acts as the Electronic Commerce Operator (ECO) liable to collect and pay GST on accommodation services where the host is unregistered, with dynamic tiered rates (12% for tariff per unit/night $\le$ ₹7,500; 18% for tariff > ₹7,500). Intra-state (CGST + SGST) vs Inter-state (IGST) split based on State Place of Supply (POS) rules.
  - **Income Tax Section 194-O**: Mandatory 1% Tax Deducted at Source (TDS) on gross facilitator payouts to domestic host and vehicle operator partners.
- **Two-Tier Escrow & Security Deposit Protection**:
  - **Accommodation Stays**: Guest funds are held in escrow and released to the host strictly 24 hours after verified check-in.
  - **Vehicle Rentals**: Base rental fees are released 24 hours after verified digital vehicle pickup. Security deposits (e.g., ₹3,000.00 to ₹10,000.00) are held in isolated escrow and automatically refunded within 24 hours of successful digital return inspection (verified 4-side photos, odometer, fuel %, and OTP signature).

---

## 2. Dual Reservation & Billing Engine

The platform coordinates two distinct reservation paradigms under a single transactional pipeline:

```mermaid
flowchart TD
    subgraph Client ["Guest Application (Next.js 15 / Mobile)"]
        A[Guest Selects Listing] --> B{Product Type?}
        B -->|Accommodation| C[Select Check-in / Check-out Dates & Guests]
        B -->|Vehicle Rental| D[Select Pickup/Drop Dates, Hub & Add-ons]
    end

    subgraph BookingModule ["Modular Monolith: Booking Service"]
        C --> E[Acquire Redis Distributed Lock on Property Calendar]
        D --> F[Acquire Redis Lock on Vehicle Unit/Fleet Availability]
        E --> G[Calculate Stay Pricing: Base + Seasonal Surge + Cleaning + GST 9(5)]
        F --> H[Calculate Vehicle Pricing: Base + Helmet/Insurance + Security Deposit]
        G --> I[Create Dual Reservation Record (book_bookings)]
        H --> I
    end

    subgraph PaymentModule ["Payment Engine & Razorpay Gateway"]
        I --> J[Initialize Razorpay Order via Orders API]
        J --> K[Return order_id + currency + paise amount + idempotency_key]
        K --> L[Guest Completes Checkout via Razorpay SDK (UPI / Cards / NetBanking)]
        L --> M[Razorpay Webhook: payment.captured]
    end

    subgraph LedgerModule ["Escrow & Immutable Ledger"]
        M --> N[Timing-Safe HMAC-SHA256 Webhook Verification]
        N --> O[Post Balanced Double-Entry Journal Entry: Cash vs Escrow Liability]
        O --> P[Trigger Booking Confirmed Event]
    end
```

### 2.1 Accommodation Reservation Engine
- **Unit of Billing**: Per-night tariff.
- **Seasonal Festival Pricing**: Dynamic pricing multipliers applied for Indian festival windows:
  - *Diwali Week* (e.g., Jaipur/Udaipur): 1.5x - 2.5x base tariff.
  - *New Year / Sunburn Week* (Goa): 2.0x - 3.0x base tariff.
  - *Holi* (Pushkar/Mathura): 1.8x base tariff.
  - *Summer Holidays* (Manali/Shimla): 1.4x base tariff.
- **Cleaning Fee**: Flat host-defined charge per booking (in paise).
- **Extra Guest Surcharge**: Fixed fee per guest per night beyond listing base capacity.
- **GST Section 9(5)**: Applied on the effective per-room per-night tariff.

### 2.2 Vehicle Rental Reservation Engine
- **Unit of Billing**: 24-hour day rental blocks (with 1-hour grace return policy).
- **Mandatory Legal Guardrails**:
  - Commercial fleet only: Operator must submit valid Form 47 / Form 48 Commercial Permits under the Motor Vehicles Act 1988 (yellow board on black background for self-drive, or black on yellow for commercial cabs).
  - Mandatory verified Driving License (DL) matching driver's identity before booking handover.
- **Security Deposit (Escrow)**:
  - Scooters / Scooties (e.g., Honda Activa 6G in Goa): ₹1,500.00 – ₹2,500.00 (`150000`–`250000` paise).
  - Royal Enfield / Premium Cruiser: ₹3,000.00 – ₹5,000.00 (`300000`–`500000` paise).
  - Self-Drive Hatchback / SUV (e.g., Thar 4x4, Swift): ₹5,000.00 – ₹10,000.00 (`500000`–`1000000` paise).
- **Zero Platform Commission Launch Policy**: 0% platform commission on vehicle rentals during promotional launch period (100% of base rental goes to the fleet operator minus 1% TDS).

---

## 3. Dynamic Commission & Platform Revenue Engine

The platform revenue engine evaluates commissions based on partner category, promotional tiers, and administrative rule overrides stored in `admin_commission_rules`.

### 3.1 Commission Architecture & Formulae

| Parameter | Accommodation Marketplace | Commercial Vehicle Marketplace |
| :--- | :--- | :--- |
| **Default Commission Rate** | **8.00%** of gross room tariff (admin configurable 5%–15%) | **0.00%** Promotional Launch (admin configurable 0%–10%) |
| **Platform Convenience Fee** | ₹99.00 to ₹199.00 guest fee on select instant bookings | ₹0.00 |
| **GST on Commission** | 18.00% on platform commission fee | 18.00% on platform commission fee (₹0 during 0% promo) |
| **Section 194-O TDS** | 1.00% deducted on gross host payable | 1.00% deducted on gross provider payable |
| **Escrow Hold Duration** | 24 Hours post confirmed check-in | 24 Hours post vehicle return & clean inspection sign-off |

### 3.2 Detailed Calculation Walkthrough (Concrete Indian Scenario)

#### Scenario A: 3-Night Luxury Haveli Booking in Jaipur, Rajasthan
- **Stay Tariff**: ₹8,000.00 per night $\times$ 3 nights = ₹24,000.00 (`2400000` paise).
- **Cleaning Fee**: ₹1,500.00 (`150000` paise).
- **Total Room Value**: ₹25,500.00 (`2550000` paise).
- **Per-Night Effective Tariff**: ₹25,500 / 3 = ₹8,500.00 > ₹7,500.00 $\rightarrow$ **GST Rate = 18%**.
- **GST Section 9(5)**: 18% of ₹25,500.00 = ₹4,590.00 (`459000` paise).
  - Intra-state (Rajasthan Host $\leftrightarrow$ Rajasthan Guest): CGST 9% (₹2,295.00) + SGST 9% (₹2,295.00).
  - Inter-state (Rajasthan Host $\leftrightarrow$ Maharashtra Guest): IGST 18% (₹4,590.00).
- **Total Guest Payable**: ₹25,500.00 + ₹4,590.00 = **₹30,090.00** (`3009000` paise).
- **Platform Commission (8%)**: 8% of ₹25,500.00 = ₹2,040.00 (`204000` paise).
- **GST on Commission (18%)**: 18% of ₹2,040.00 = ₹367.20 (`36720` paise).
- **Total Platform Revenue**: ₹2,040.00 + ₹367.20 = ₹2,407.20 (`240720` paise).
- **Host Gross Payout**: ₹25,500.00 - ₹2,040.00 - ₹367.20 = ₹23,092.80 (`2309280` paise).
- **Section 194-O TDS (1% of Gross ₹25,500.00)**: ₹255.00 (`25500` paise).
- **Host Net Bank Payout**: ₹23,092.80 - ₹255.00 = **₹22,837.80** (`2283780` paise).

#### Scenario B: 4-Day Royal Enfield Himalayan Rental in North Goa
- **Rental Tariff**: ₹1,200.00 per day $\times$ 4 days = ₹4,800.00 (`480000` paise).
- **Security Deposit**: ₹3,000.00 (`300000` paise) [Refundable Escrow].
- **Platform Commission (0% Promo)**: ₹0.00 (`0` paise).
- **Total Guest Payable**: ₹4,800.00 + ₹3,000.00 = **₹7,800.00** (`780000` paise).
- **Section 194-O TDS (1% of ₹4,800.00)**: ₹48.00 (`4800` paise).
- **Provider Base Payout**: ₹4,800.00 - ₹48.00 = **₹4,752.00** (`475200` paise).
- **Guest Security Deposit Refunded**: **₹3,000.00** (`300000` paise) released 24 hrs post-inspection.

---

## 4. Indian Statutory Tax Compliance Architecture

```mermaid
flowchart LR
    subgraph Inflow ["Guest Transaction Checkout"]
        G[Total Guest Payment] --> T1{Split Components}
        T1 --> B[Base Listing Tariff]
        T1 --> S[Security Deposit]
        T1 --> GST[GST 9(5) CGST/SGST/IGST]
    end

    subgraph TaxEngine ["Indian Tax Engine Module"]
        B --> COM[Platform Commission 8%]
        COM --> CGST_COM[18% GST on Commission]
        B --> TDS[1% Section 194-O TDS]
        GST --> GST_POOL[Quarterly GSTR-3B Liability Pool]
        TDS --> TDS_POOL[Section 194-O Pool: 26Q / Form 16A]
    end

    subgraph Outflow ["Disbursements"]
        B -.-> Payout[Net Host/Operator Payout]
        S --> Escrow[Escrow Hold -> Auto Refund]
    end
```

### 4.1 Income Tax Section 194-O (E-Commerce Facilitator TDS)
- **Statutory Requirement**: Travelgo is mandated under the Indian Income Tax Act 1961 to deduct 1% TDS on the gross amount of sales of goods or provision of services facilitated through its platform.
- **PAN Verification Requirement**:
  - Valid PAN verified: 1% TDS deducted.
  - No PAN / Invalid PAN: Mandatory 5% TDS deduction under Section 206AA.
- **Government Remittance**: Withheld TDS is credited to the Central Government under challan ITNS-281 on or before the 7th of the subsequent month.
- **Compliance Output**: Generates data formatted for quarterly filing of Form 26Q and issuance of Form 16A TDS certificates to hosts/providers.

### 4.2 GST Section 9(5) CGST Act 2017 (ECO Accommodation Liability)
Under Section 9(5) of the CGST Act, electronic commerce operators are deemed suppliers liable to remit GST on hotel and accommodation services provided through their platform by unregistered suppliers.

- **Dynamic Tier Rules**:
  - **Category A**: Equivalent room tariff per unit per day $\le$ ₹7,500.00 $\rightarrow$ **12% GST**.
  - **Category B**: Equivalent room tariff per unit per day > ₹7,500.00 $\rightarrow$ **18% GST**.
- **Place of Supply (POS) Logic**:
  - **Intra-State**: Property State == Guest State of Billing $\rightarrow$ 6% CGST + 6% SGST (or 9% CGST + 9% SGST).
  - **Inter-State**: Property State $\ne$ Guest State of Billing $\rightarrow$ 12% IGST (or 18% IGST).

---

## 5. Razorpay Integration Architecture

### 5.1 End-to-End Payment Flow & State Machine

```mermaid
sequenceDiagram
    autonumber
    participant Guest as Next.js 15 Client
    participant API as Travelgo Backend API
    participant DB as PostgreSQL 16
    participant RZP as Razorpay Payment Gateway
    participant Ledger as Immutable Ledger Engine

    Guest->>API: POST /api/v1/payments/create-order {bookingId}
    API->>DB: Check Redis Lock & Fetch Booking Details
    API->>RZP: POST /v1/orders {amount: paise, currency: INR, receipt, notes}
    RZP-->>API: 200 OK {id: "order_Kj98aX...", status: "created"}
    API->>DB: INSERT pay_orders (id, booking_id, rzp_order_id, status: CREATED)
    API-->>Guest: 200 OK {orderId, amountPaise, keyId, currency}

    Guest->>RZP: Razorpay Standard Checkout SDK Modal (UPI / Card / NetBanking)
    RZP-->>Guest: Payment Success Callback {razorpay_payment_id, signature}
    Guest->>API: POST /api/v1/payments/verify {orderId, paymentId, signature}

    par Client Verification & Server Webhook
        API->>API: Local Timing-Safe HMAC-SHA256 Signature Check
        API->>DB: UPDATE pay_orders SET status = 'AUTHORIZED'
    and Razorpay Async Webhook
        RZP->>API: POST /api/v1/payments/webhook [event: payment.captured]
        API->>API: Timing-Safe MessageDigest.isEqual(HeaderSignature, ComputedHMAC)
        API->>DB: Check UUID Idempotency in pay_webhook_logs
        API->>Ledger: Post Double-Entry Journal (Cash Dr / Escrow Cr)
        API->>DB: UPDATE book_bookings SET status = 'CONFIRMED'
        API-->>RZP: 200 OK {status: "processed"}
    end
```

### 5.2 Razorpay Webhook Verification & Timing-Safe Validation (Java 21)

To protect against timing side-channel attacks, all webhook signature validations use `java.security.MessageDigest.isEqual()` rather than standard string equality.

```java
package com.travellgo.payment.infrastructure.razorpay;

import org.apache.commons.codec.digest.HmacAlgorithms;
import org.apache.commons.codec.digest.HmacUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Service
public class RazorpayWebhookValidator {

    @Value("${travellgo.payment.razorpay.webhook-secret}")
    private String webhookSecret;

    /**
     * Validates Razorpay Webhook payload against X-Razorpay-Signature using constant-time comparison.
     * Prevents timing attacks on HMAC verification.
     *
     * @param payloadRaw The unmodified raw JSON string from HTTP request body
     * @param signatureHeader The value of 'X-Razorpay-Signature' header
     * @return true if signature is valid; false otherwise
     */
    public boolean isValidSignature(String payloadRaw, String signatureHeader) {
        if (payloadRaw == null || signatureHeader == null || signatureHeader.isBlank()) {
            return false;
        }

        byte[] expectedHash = new HmacUtils(HmacAlgorithms.HMAC_SHA_256, webhookSecret)
                .hmac(payloadRaw.getBytes(StandardCharsets.UTF_8));
        
        String calculatedHex = org.apache.commons.codec.binary.Hex.encodeHexString(expectedHash);
        byte[] calculatedBytes = calculatedHex.getBytes(StandardCharsets.UTF_8);
        byte[] receivedBytes = signatureHeader.getBytes(StandardCharsets.UTF_8);

        // Constant-time array comparison
        return MessageDigest.isEqual(calculatedBytes, receivedBytes);
    }
}
```

### 5.3 Idempotency Strategy (`X-Idempotency-Key`)
Every financial state change mutation endpoint enforces an `X-Idempotency-Key: <UUIDv4>` HTTP header.
1. Backend checks Redis: `SET payment:idempotency:{uuid} "IN_PROGRESS" NX EX 120`.
2. If key exists, request returns HTTP 409 Conflict or cached replay response.
3. Upon database commit, idempotency key is stored in `pay_webhook_logs` or `pay_transactions` table with full response payload.

---

## 6. Escrow & Digital Handover Mechanics

### 6.1 Two-Stage Escrow Release Timeline

```
[Booking Time]  --->  [Check-in / Pickup]  --->  [24 Hours Post-Check-in]  --->  [Checkout / Return]  --->  [24 Hours Post-Return]
      |                       |                            |                            |                           |
Guest Pays 100%        Check-in PIN Validated       Base Payout Released        Digital Inspection Form      Security Deposit Released
(In Escrow)            Inspection Photos Logged     to Host/Provider Ledger     (4-Side Photos + Fuel/KM)     Back to Guest Source Bank
```

### 6.2 Vehicle Digital Handover & Return Protocol
To eliminate provider-renter disputes and enable zero-trust escrow releases, the platform enforces a mobile digital inspection protocol:
1. **Pickup Protocol**:
   - Provider & Renter present at hub.
   - Provider app uploads 4 geofenced, timestamped photos: (1) Front, (2) Back, (3) Left Side, (4) Right Side.
   - Odometer reading integer and Fuel percentage integer (0–100%) recorded.
   - Renter enters single-use 6-digit Handover PIN sent via Fast2SMS.
2. **Return Protocol**:
   - Vehicle returned to designated hub.
   - 4-side return photos taken and compared against pickup photos.
   - New odometer reading (checking against free kilometer allowance).
   - Fuel level checked: If below pickup level, automated fuel charge computed.
   - If clean: Host submits "ACCEPT_CLEAN"; Redis triggers scheduled escrow release for security deposit refund within 24 hours.
   - If damage claimed: Provider must raise dispute within 6 hours with photo evidence; deposit escrow is frozen pending Admin Dispute Resolution.

---

## 7. Immutable Double-Entry Ledger Schema & Chart of Accounts

### 7.1 Chart of Accounts (COA) Matrix

| Account Code | Account Name | Account Type | Normal Balance | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **1010** | `RAZORPAY_GATEWAY_CLEARING` | Asset | Debit | Funds held in transit by payment gateway |
| **1020** | `HDFC_OPERATING_ESCROW_BANK` | Asset | Debit | Physical nodal escrow account in scheduled commercial bank |
| **2010** | `GUEST_ESCROW_LIABILITY_STAYS` | Liability | Credit | Customer funds held for accommodation hosts |
| **2020** | `GUEST_ESCROW_LIABILITY_VEHICLES`| Liability | Credit | Customer funds held for commercial vehicle operators |
| **2030** | `GUEST_SECURITY_DEPOSIT_ESCROW` | Liability | Credit | Refundable vehicle deposits held in escrow |
| **2040** | `HOST_PAYABLE_LEDGER` | Liability | Credit | Host payout balance awaiting bank transfer |
| **2050** | `VEHICLE_PROVIDER_PAYABLE_LEDGER`| Liability | Credit | Operator payout balance awaiting bank transfer |
| **2060** | `TDS_SECTION_194O_PAYABLE` | Liability | Credit | Government tax withheld for Form 26Q remittance |
| **2070** | `GST_SECTION_9_5_PAYABLE` | Liability | Credit | ECO accommodation GST withheld for GSTR-3B |
| **2080** | `GST_ON_COMMISSION_PAYABLE` | Liability | Credit | Platform 18% GST collected on commission |
| **4010** | `COMMISSION_REVENUE_STAYS` | Revenue | Credit | Earned platform accommodation commission (8%) |
| **4020** | `COMMISSION_REVENUE_VEHICLES` | Revenue | Credit | Earned platform vehicle commission |
| **4030** | `PLATFORM_CONVENIENCE_FEE` | Revenue | Credit | Booking convenience fees collected |

### 7.2 Double-Entry Journal Matrix for All Business Events

```
EVENT 1: Guest Pays for Haveli Stay (₹30,090.00 Total = ₹25,500 Stay + ₹4,590 GST 9(5))
   DR  1010  RAZORPAY_GATEWAY_CLEARING             ₹30,090.00  (3009000 paise)
       CR  2010  GUEST_ESCROW_LIABILITY_STAYS          ₹25,500.00  (2550000 paise)
       CR  2070  GST_SECTION_9_5_PAYABLE                ₹4,590.00  ( 459000 paise)

EVENT 2: Check-in + 24 Hours: Escrow Released & Commission Realized
   DR  2010  GUEST_ESCROW_LIABILITY_STAYS          ₹25,500.00  (2550000 paise)
       CR  4010  COMMISSION_REVENUE_STAYS               ₹2,040.00  ( 204000 paise - 8% Commission)
       CR  2080  GST_ON_COMMISSION_PAYABLE                ₹367.20  (  36720 paise - 18% GST on Comm)
       CR  2060  TDS_SECTION_194O_PAYABLE                 ₹255.00  (  25500 paise - 1% TDS on Gross)
       CR  2040  HOST_PAYABLE_LEDGER                   ₹22,837.80  (2283780 paise - Net Host Payout)

EVENT 3: Host Payout Transfer Dispatched via Bank Payout API
   DR  2040  HOST_PAYABLE_LEDGER                   ₹22,837.80  (2283780 paise)
       CR  1020  HDFC_OPERATING_ESCROW_BANK            ₹22,837.80  (2283780 paise)

EVENT 4: Guest Pays for Scooter Rental + Security Deposit (₹4,800 Rental + ₹3,000 Deposit)
   DR  1010  RAZORPAY_GATEWAY_CLEARING              ₹7,800.00  ( 780000 paise)
       CR  2020  GUEST_ESCROW_LIABILITY_VEHICLES        ₹4,800.00  ( 480000 paise)
       CR  2030  GUEST_SECURITY_DEPOSIT_ESCROW          ₹3,000.00  ( 300000 paise)

EVENT 5: Scooter Returned Clean: Security Deposit Refunded to Guest
   DR  2030  GUEST_SECURITY_DEPOSIT_ESCROW          ₹3,000.00  ( 300000 paise)
       CR  1010  RAZORPAY_GATEWAY_CLEARING (Refund)     ₹3,000.00  ( 300000 paise)

EVENT 6: Scooter Operator Payout Released (0% Promo, 1% TDS)
   DR  2020  GUEST_ESCROW_LIABILITY_VEHICLES        ₹4,800.00  ( 480000 paise)
       CR  2060  TDS_SECTION_194O_PAYABLE                  ₹48.00  (   4800 paise)
       CR  2050  VEHICLE_PROVIDER_PAYABLE_LEDGER        ₹4,752.00  ( 475200 paise)
```

---

## 8. Database DDL: Financial & Ledger Tables

```sql
-- PostgreSQL 16 Migration: V4__payment_and_ledger.sql

-- 1. Enum Types for Financial Engine
CREATE TYPE pay_transaction_type AS ENUM (
    'PAYMENT_CAPTURE',
    'ESCROW_HOLD',
    'ESCROW_RELEASE',
    'SECURITY_DEPOSIT_HOLD',
    'SECURITY_DEPOSIT_REFUND',
    'SECURITY_DEPOSIT_DEDUCTION',
    'HOST_PAYOUT',
    'PROVIDER_PAYOUT',
    'TDS_DEDUCTION',
    'GST_REMITTANCE',
    'REFUND_CANCELLATION'
);

CREATE TYPE pay_order_status AS ENUM (
    'CREATED',
    'ATTEMPTED',
    'PAID',
    'FAILED',
    'EXPIRED',
    'REFUNDED'
);

CREATE TYPE pay_payout_status AS ENUM (
    'PENDING_ELIGIBILITY',
    'SCHEDULED',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'ON_HOLD'
);

-- 2. Razorpay Orders Tracking
CREATE TABLE pay_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    rzp_order_id VARCHAR(64) NOT NULL UNIQUE,
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    status pay_order_status NOT NULL DEFAULT 'CREATED',
    receipt_reference VARCHAR(64) NOT NULL UNIQUE,
    attempts INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_orders_booking ON pay_orders(booking_id);
CREATE INDEX idx_pay_orders_rzp_order ON pay_orders(rzp_order_id);

-- 3. Payment Gateway Webhook Log & Idempotency Store
CREATE TABLE pay_webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR(128) NOT NULL UNIQUE,
    event_type VARCHAR(64) NOT NULL,
    rzp_payment_id VARCHAR(64),
    rzp_order_id VARCHAR(64),
    payload_json JSONB NOT NULL,
    is_processed BOOLEAN NOT NULL DEFAULT FALSE,
    processed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_webhook_event ON pay_webhook_logs(event_id);
CREATE INDEX idx_pay_webhook_payment ON pay_webhook_logs(rzp_payment_id);

-- 4. Chart of Accounts (COA)
CREATE TABLE pay_ledger_accounts (
    account_code VARCHAR(16) PRIMARY KEY,
    account_name VARCHAR(128) NOT NULL,
    account_type VARCHAR(32) NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
    normal_balance VARCHAR(6) NOT NULL CHECK (normal_balance IN ('DEBIT', 'CREDIT')),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Ledger Journal Batches (Transaction Groups)
CREATE TABLE pay_ledger_journals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_type pay_transaction_type NOT NULL,
    reference_id UUID NOT NULL, -- references booking_id, payout_id, or refund_id
    idempotency_key VARCHAR(128) NOT NULL UNIQUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_journals_ref ON pay_ledger_journals(reference_id);

-- 6. Immutable Double-Entry Ledger Lines
CREATE TABLE pay_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_id UUID NOT NULL REFERENCES pay_ledger_journals(id) ON DELETE RESTRICT,
    account_code VARCHAR(16) NOT NULL REFERENCES pay_ledger_accounts(account_code) ON DELETE RESTRICT,
    debit_paise BIGINT NOT NULL DEFAULT 0 CHECK (debit_paise >= 0),
    credit_paise BIGINT NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ledger_debit_or_credit CHECK (
        (debit_paise > 0 AND credit_paise = 0) OR
        (credit_paise > 0 AND debit_paise = 0)
    )
);

CREATE INDEX idx_pay_entries_journal ON pay_ledger_entries(journal_id);
CREATE INDEX idx_pay_entries_account ON pay_ledger_entries(account_code);
CREATE INDEX idx_pay_entries_created ON pay_ledger_entries(created_at);

-- 7. Partner Payout Schedules (Escrow Release Queue)
CREATE TABLE pay_partner_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    partner_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE RESTRICT,
    payout_type VARCHAR(32) NOT NULL CHECK (payout_type IN ('HOST_STAY', 'VEHICLE_PROVIDER', 'SECURITY_DEPOSIT_REFUND')),
    gross_amount_paise BIGINT NOT NULL CHECK (gross_amount_paise > 0),
    commission_amount_paise BIGINT NOT NULL DEFAULT 0,
    commission_gst_paise BIGINT NOT NULL DEFAULT 0,
    tds_amount_paise BIGINT NOT NULL DEFAULT 0,
    net_payout_paise BIGINT NOT NULL CHECK (net_payout_paise >= 0),
    eligible_at TIMESTAMPTZ NOT NULL, -- check-in + 24h OR vehicle return + 24h
    status pay_payout_status NOT NULL DEFAULT 'PENDING_ELIGIBILITY',
    rzp_payout_id VARCHAR(64),
    failure_reason TEXT,
    dispatched_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_payouts_eligible ON pay_partner_payouts(status, eligible_at);
CREATE INDEX idx_pay_payouts_partner ON pay_partner_payouts(partner_id);
```

---

## 9. Core Implementation: Escrow Release Scheduled Job

```java
package com.travellgo.payment.application.scheduler;

import com.travellgo.payment.application.service.LedgerPostingService;
import com.travellgo.payment.domain.entity.PartnerPayout;
import com.travellgo.payment.domain.enums.PayoutStatus;
import com.travellgo.payment.infrastructure.repository.PartnerPayoutRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class EscrowReleaseScheduledTask {

    private final PartnerPayoutRepository payoutRepository;
    private final LedgerPostingService ledgerPostingService;
    private final RedissonClient redissonClient;

    private static final String LOCK_KEY = "lock:scheduler:escrow-release";

    /**
     * Executes every 15 minutes to inspect eligible payouts past their 24-hour escrow lock.
     * Uses Redisson distributed lock to ensure only one instance of the modular monolith executes the batch.
     */
    @Scheduled(cron = "0 0/15 * * * *")
    public void processEligibleEscrowReleases() {
        RLock lock = redissonClient.getLock(LOCK_KEY);
        try {
            if (!lock.tryLock(10, 600, TimeUnit.SECONDS)) {
                log.info("Another cluster node is currently processing escrow releases. Skipping tick.");
                return;
            }

            Instant now = Instant.now();
            List<PartnerPayout> eligiblePayouts = payoutRepository
                    .findAllByStatusAndEligibleAtBefore(PayoutStatus.PENDING_ELIGIBILITY, now);

            log.info("Found {} eligible escrow releases ready for dispatch.", eligiblePayouts.size());

            for (PartnerPayout payout : eligiblePayouts) {
                try {
                    processSinglePayout(payout);
                } catch (Exception ex) {
                    log.error("Failed processing escrow release for payout ID: {}", payout.getId(), ex);
                }
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Escrow release scheduler thread interrupted", e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }

    @Transactional
    public void processSinglePayout(PartnerPayout payout) {
        // 1. Move to SCHEDULED
        payout.setStatus(PayoutStatus.SCHEDULED);
        payoutRepository.save(payout);

        // 2. Post Immutable Ledger Entries for Escrow Release & Liability Realization
        ledgerPostingService.postEscrowRelease(payout);

        // 3. Mark completed and dispatch notification
        payout.setStatus(PayoutStatus.COMPLETED);
        payout.setDispatchedAt(Instant.now());
        payoutRepository.save(payout);

        log.info("Escrow successfully released for Payout ID: {}, Net Amount: ₹{}",
                payout.getId(), payout.getNetPayoutPaise() / 100.0);
    }
}
```

---

## 10. Audit, Reconciliation & Edge Cases

1. **Host No-Show / Cancellation**:
   - If host cancels, full 100% of guest payment (including GST) is refunded immediately.
   - Host receives an automated cancellation penalty debited against future payouts.
2. **Guest Late Cancellation**:
   - Stays: Cancellation < 48 hours results in forfeit of first night tariff. Remaining nights refunded.
   - Forfeited night is treated as taxable cancellation charge under GST laws.
3. **Daily Bank Settlement Reconciliation**:
   - Automated midnight cron job pulls Razorpay Settlement Reports via API (`/v1/settlements`).
   - Compares gross gateway clearing entries with nodal bank credits down to the paise.
   - Any variance > ₹0.00 raises an automated P1 Alert in the Admin Finance Portal.
