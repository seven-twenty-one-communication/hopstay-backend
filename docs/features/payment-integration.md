# Feature Specification: Payment Integration, Reconciliation & Refunds

**Feature ID:** `FEAT-07`  
**Status:** Proposed / Phase 07 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** Checkout Payment Sheet, `Trips` Tab -> Booking Receipt & Refund Tracker, Host Earnings (`Profile` -> `Host Dashboard` -> `Payouts`)  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Payment & Ledger Architecture](../01_architecture/PAYMENT-AND-LEDGER.md) | [Phase 07 Payments & Escrow](../04_phases/phase-07-payments-and-escrow.md) | [Booking Management](booking-management.md)

---

## 1. Feature Overview & Financial Rules

The Payment Integration module handles INR (`₹`) payment collection (UPI, Cards, NetBanking, Wallets via Indian Payment Gateway such as Razorpay), server-side webhook verification, auditable internal double-entry ledger recording, and refund processing.

### Mandatory Financial & Trust Rules
1. **Frontend Callback Is Never Proof of Payment:** Gateway SDK `onSuccess` callbacks only trigger a backend verification/polling state (`"Confirming your payment..."`). Booking confirmation occurs **exclusively** after server-side signature verification and/or trusted gateway webhook validation (`payment.captured` / verified order status).
2. **Do Not Represent Settlement as Legal Escrow Unless Verified:** Until specific gateway escrow/nodal products and legal treatments are verified, TravelGo tracks funds using supported gateway settlements plus an auditable double-entry internal ledger (`pay_ledger_entries`) — never misrepresenting standard gateway settlement as regulated escrow in UI copy.
3. **All Monetary Values in Paise (`BIGINT`):** Zero floating-point arithmetic anywhere in DTOs, webhooks, refunds, or ledger calculations.
4. **Idempotent Webhooks & Retries:** Every payment creation, capture, webhook event (`gatewayEventId`), and refund operation is idempotent to safely absorb duplicate webhooks or flaky Indian mobile networks.
5. **Late Payment / Expiry Race Protection:** If a gateway payment succeeds *after* the 10-minute booking hold expired and another user booked the dates, the backend MUST NOT double-book; it marks the late payment for **automatic full refund** and notifies the traveller clearly.
6. **Tax & Commission Separation:** Ledger entries separate gross booking amount, taxes/GST, proposed platform accommodation commission (currently proposed 8% — **still to be finalized**), and host payable. (Local rental vendors currently have `0%` initial platform commission — [Local Services](local-services.md)).

---

## 2. User Journeys (Mermaid Diagrams)

### 2.1 Successful Payment & Server-Verified Booking Confirmation

```mermaid
flowchart TD
    A["Booking Hold Created (HOLD_PENDING_PAYMENT, 10-min TTL)"] --> B["Frontend calls POST /api/v1/payments/orders (bookingId, Idempotency-Key)"]
    B --> C["Backend creates Gateway Order (INR paise) & stores Payment record (INITIATED)"]
    C --> D["Open Gateway Checkout (UPI Intent / QR / Card / NetBanking)"]
    D --> E["Traveller completes UPI PIN / 3DS OTP in Bank/UPI App"]
    E --> F["Gateway returns client callback + dispatches async Server Webhook (payment.captured)"]
    F --> G["Frontend enters 'Verifying Payment...' Spinner State (NO success screen yet)"]
    G --> H["Frontend calls POST /api/v1/payments/verify AND/OR polls GET /api/v1/bookings/{bookingId} every 2s"]
    H --> I{"Backend Verification (Signature + Gateway API + Hold Valid?)"}
    I -- "Hold Expired & Dates Taken by Another Guest" --> I1["Backend marks Booking EXPIRED_LATE_PAYMENT & triggers Automatic Full Refund -> Show Honest Late-Payment Refund Screen"]
    I -- "Verification Pending (Webhook delayed)" --> H
    I -- "Verified & Hold Valid" --> J["Atomic DB Transaction: Payment -> CAPTURED, Ledger Entries Posted, Booking -> CONFIRMED (or AWAITING_HOST_APPROVAL)"]
    J --> K["Return Verified Status to Client -> Display Booking Confirmation & Downloadable INR Receipt"]
```

### 2.2 Failed, Cancelled, or Timed-Out Payment Flow

```mermaid
flowchart TD
    A["Traveller inside Gateway Checkout (UPI / Card / NetBanking)"] --> B{"Failure Scenario"}
    B -- "User Dismisses / Cancels Payment Sheet" --> C["Payment remains INITIATED/ABANDONED; Hold still active until 10-min TTL"]
    B -- "Bank Decline / Wrong UPI PIN / Insufficient Funds" --> D["Gateway returns Error Code; Backend records Payment -> FAILED with sanitized reason"]
    B -- "Mobile Network Drop During UPI Redirect" --> E["Frontend polls GET /api/v1/payments/orders/{orderId}/status for up to 30s"]

    E --> F{"Backend Reconciliation Result"}
    F -- "Actually Captured at Gateway!" --> G["Trigger Confirmation Path (do NOT ask user to pay twice!)"]
    F -- "Still Pending at Bank" --> H["Show 'Payment Pending Verification' in Trips tab; lock duplicate Pay click until resolved or expired"]
    F -- "Confirmed Failed" --> D

    C --> I{"Is 10-min Booking Hold Still Active?"}
    D --> I
    I -- "Yes (TTL Remaining > 0)" --> J["Show Clear Failure Card (#F36B45 accent) with Remaining Hold Timer + 'Retry with UPI / Another Method' CTA"]
    J --> K["Traveller Retries -> Reuses active hold or creates fresh order attempt"]
    I -- "No (10-min Hold Expired)" --> L["Backend releases calendar dates -> Booking marked EXPIRED; Show 'Hold Expired — Check Availability Again' CTA"]
```

---

## 3. Supported Indian Payment Methods & UX

- **UPI (Primary):** GPay, PhonePe, Paytm, BHIM UPI Intent on mobile; Dynamic UPI QR & VPA entry on desktop web.
- **Cards:** RuPay, Visa, Mastercard (Credit/Debit) with RBI-compliant 3DS/tokenization handled strictly inside PCI-DSS-compliant gateway SDK (TravelGo never stores raw card PAN/CVV).
- **NetBanking & Wallets:** Major Indian banks (HDFC, ICICI, SBI, Axis, Kotak).
- **Visual Polish:** Checkout payment summary uses `#F7F4EF` Warm Cream card with `#172B3A` bold INR total (`₹10,640`) and `#F36B45` `Pay ₹10,640` CTA. Verification spinner clearly reads *"Verifying payment with your bank — please do not press back"*.

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`POST /api/v1/payments/orders`** — *Proposed API Contract (Not Yet Implemented)*
   - Creates a gateway order for an active `HOLD_PENDING_PAYMENT` booking; enforces `Idempotency-Key` and server-calculated `amountPaise`.
2. **`POST /api/v1/payments/verify`** — *Proposed API Contract (Not Yet Implemented)*
   - Validates gateway signature (`HMAC-SHA256`), queries gateway payment status if needed, posts double-entry ledger records, and transitions booking state.
3. **`POST /api/v1/payments/webhooks/razorpay`** — *Proposed API Contract (Not Yet Implemented)*
   - Public webhook endpoint secured by raw-body HMAC signature verification and `gatewayEventId` deduplication table; handles `payment.captured`, `payment.failed`, `refund.processed`.
4. **`GET /api/v1/payments/orders/{orderId}/status`** — *Proposed API Contract (Not Yet Implemented)*
   - Safe reconciliation endpoint used after mobile UPI app switch or network interruption.

---

## 5. Acceptance Criteria

1. Frontend never displays `"Booking Confirmed"` until the backend explicitly returns confirmed booking state post-verification.
2. Duplicate webhook deliveries for the same `gatewayEventId` produce no duplicate ledger entries, bookings, or refunds.
3. If a network drop occurs during UPI redirect, polling reconciles true gateway status before allowing a second payment attempt, preventing accidental double charges.
4. A late payment arriving after hold expiry when dates are already claimed triggers an automatic full refund and informs the traveller transparently.
5. All payment amounts across APIs, webhooks, and ledger rows are stored and computed in integer paise (`BIGINT`).
