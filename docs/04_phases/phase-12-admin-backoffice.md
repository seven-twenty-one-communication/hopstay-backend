# Phase 12: Admin Backoffice, KYC Desk & Financial Audit Portal

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-12-ADMIN-OFFICE`  
**Target Milestone**: Governance, Compliance & Trust Operations  
**Author**: Principal Software Architect & Backoffice Engineering Lead  

---

## 1. Objective

Engineer and deploy the comprehensive Administrative Backoffice portal (`/(admin)` route group) and backend governance infrastructure for Indian Travelgo. The backoffice serves as the platform’s regulatory command center, providing internal compliance officers, financial auditors, and trust-and-safety personnel with: (1) a multi-tier KYC verification desk for hosts and commercial vehicle fleet operators (verifying PAN, masked Aadhaar `XXXXXXXX1234`, trade licenses, and yellow-plate commercial RCs); (2) inventory listing moderation queues; (3) real-time system-wide booking supervision; (4) double-entry financial ledger reconciliation desks (trial balance, GST liability schedules, TDS remittance registers); (5) security deposit dispute arbitration; and (6) an immutable, append-only administrative audit log (`admin_audit_logs`).

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Role-Based Admin Access Control (RBAC)**: Fine-grained permissions (`ROLE_SUPER_ADMIN`, `ROLE_COMPLIANCE_OFFICER`, `ROLE_FINANCIAL_AUDITOR`, `ROLE_SUPPORT_AGENT`).
* **KYC Approval Desk**:
  * **Host KYC**: Verification of PAN, Aadhaar (strictly masked `XXXXXXXX1234`), property ownership proof / electricity bill / lease agreement.
  * **Vehicle Fleet Provider KYC**: Verification of Rent a Cab Scheme 1989 / Rent a Motorcycle Scheme 1997 licenses, commercial yellow-plate RC, commercial fitness certificate, and comprehensive insurance.
* **Listing Moderation Queue**: Review of newly submitted accommodations and vehicles, photo quality auditing, house rule verification, and approval/rejection workflows with structured feedback notes.
* **Double-Entry Financial Ledger Auditing**:
  * Real-time calculation of trial balance ($\sum \text{Debits} == \sum \text{Credits}$).
  * Monthly GST Output Liability schedule (Section 9(5) CGST/SGST/IGST breakdown) for statutory GSTR-3B filings.
  * Quarterly Section 194-O TDS remittance schedule for Form 26Q tax filing.
* **Dispute Arbitration Desk**: Resolution workflows for vehicle return damage claims and guest accommodation disputes; manual override authority for escrow hold release or partial deposit forfeiture.
* **Append-Only Audit Logging (`admin_audit_logs`)**: Cryptographic event logging tracking every backoffice action, actor ID, client IP, timestamp, and before/after JSON diffs.

### Out-of-Scope
* Direct API integration with the Income Tax Department Traces portal for filing Form 26Q (system generates exportable CSV/Excel registers for chartered accountants).
* Third-party ERP migration (Phase 12 uses the built-in double-entry general ledger).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 01–03**: Authentication module with Role-Based Access Control and Spring Security 6.
* **Phase 07**: Financial core, escrow ledger (`pay_escrow_holds`, `pay_ledger_entries`), and GST invoices.
* **Phase 08**: Host onboarding and payout profile data.
* **Phase 09–10**: Vehicle marketplace inventory, commercial RC verification data, and digital handover inspection records.

---

## 4. Business Logic & Rules

### 4.1 KYC Compliance Engine
1. **UIDAI Aadhaar Privacy Mandate**: Storing raw 12-digit Aadhaar numbers is strictly illegal under UIDAI regulations. The platform only accepts masked Aadhaar copies where only the last 4 digits are visible (`XXXXXXXX1234`). Admin reviewers must immediately reject any document displaying an unmasked 12-digit Aadhaar.
2. **Commercial Fleet Validation**: Fleet providers must hold an active license under *Rent a Cab Scheme 1989* or *Rent a Motorcycle Scheme 1997*. Every listed vehicle's RC must explicitly show commercial transport classification. Any private white-plate vehicle listing must be rejected.
3. **PAN Verification**: All hosts and providers must submit a valid Indian PAN matching their bank account title to comply with Section 194-O TDS provisions.

### 4.2 Financial Ledger Audit & Trial Balance Invariant
* The platform ledger must maintain zero-imbalance at all times:
$$\sum_{\text{all entries}} \text{debit\_paise} - \sum_{\text{all entries}} \text{credit\_paise} \equiv 0$$
* Any divergence indicates a severe concurrency or database corruption incident, triggering an automated P1 security alert and locking automated escrow payouts.

### 4.3 Dispute Arbitration Protocol
* When a vehicle damage claim is lodged:
  * Security deposit escrow is locked in `DISPUTED` state.
  * Admin arbitrator examines: (1) Pickup photos, (2) Return photos, (3) Provider repair estimate, (4) Guest statement.
  * Arbitrator issues a binding settlement:
    * **Full Forfeiture**: Deposit paid to provider; compensating ledger entry recorded.
    * **Partial Forfeiture**: e.g., ₹2,000 repair cost deducted, remainder refunded to guest.
    * **Claim Dismissed**: 100% deposit refunded to guest via Razorpay.

### 4.4 Append-Only Audit Logging
* All admin mutations (status changes, dispute settlements, payout approvals) must record an immutable entry in `admin_audit_logs`. Database triggers prevent updates or deletes on this table.

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Migration Script: `V10__create_admin_tables.sql`

```sql
-- ============================================================================
-- Migration: V10__create_admin_tables.sql
-- Description: Admin Backoffice, KYC Approvals, Audit Logs, and Dispute Management
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE kyc_entity_type_enum AS ENUM ('HOST_ACCOMMODATION', 'VEHICLE_PROVIDER');
CREATE TYPE kyc_decision_status_enum AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ADDITIONAL_INFO_REQUESTED');
CREATE TYPE dispute_category_enum AS ENUM ('VEHICLE_DAMAGE', 'VEHICLE_FUEL_LATE', 'PROPERTY_CLEANLINESS', 'HOST_CANCELLATION', 'GUEST_NO_SHOW');
CREATE TYPE dispute_status_enum AS ENUM ('OPEN', 'INVESTIGATING', 'RESOLVED_GUEST_FAVORED', 'RESOLVED_HOST_FAVORED', 'RESOLVED_SPLIT');

-- 2. Partner KYC Document Verification Desk
CREATE TABLE admin_kyc_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    entity_type kyc_entity_type_enum NOT NULL,
    pan_number VARCHAR(10) NOT NULL,
    masked_aadhaar_last4 VARCHAR(4),
    pan_doc_url VARCHAR(512) NOT NULL,
    address_proof_doc_url VARCHAR(512) NOT NULL,
    commercial_permit_doc_url VARCHAR(512),             -- Required for vehicle providers
    trade_license_doc_url VARCHAR(512),
    status kyc_decision_status_enum NOT NULL DEFAULT 'PENDING_REVIEW',
    rejection_reason TEXT,
    reviewed_by_admin_id UUID REFERENCES auth_users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_kyc_status ON admin_kyc_verifications(status, entity_type);
CREATE INDEX idx_admin_kyc_partner ON admin_kyc_verifications(partner_user_id);

-- 3. Dispute Arbitration Desk
CREATE TABLE admin_disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispute_ticket_number VARCHAR(32) NOT NULL UNIQUE, -- e.g., DSP-202611-0042
    booking_id UUID NOT NULL,
    booking_type VARCHAR(20) NOT NULL,                 -- 'ACCOMMODATION' or 'VEHICLE'
    raised_by_user_id UUID NOT NULL REFERENCES auth_users(id),
    respondent_user_id UUID NOT NULL REFERENCES auth_users(id),
    category dispute_category_enum NOT NULL,
    dispute_amount_paise BIGINT NOT NULL CHECK (dispute_amount_paise >= 0),
    description TEXT NOT NULL,
    guest_evidence_urls TEXT[] DEFAULT '{}',
    partner_evidence_urls TEXT[] DEFAULT '{}',
    status dispute_status_enum NOT NULL DEFAULT 'OPEN',
    arbitrator_decision_notes TEXT,
    refund_to_guest_paise BIGINT NOT NULL DEFAULT 0,
    payout_to_partner_paise BIGINT NOT NULL DEFAULT 0,
    resolved_by_admin_id UUID REFERENCES auth_users(id),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_disputes_booking ON admin_disputes(booking_id, booking_type);
CREATE INDEX idx_admin_disputes_status ON admin_disputes(status);

-- 4. Immutable Administrative Audit Log
CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID NOT NULL REFERENCES auth_users(id),
    action VARCHAR(80) NOT NULL,                       -- e.g., 'KYC_APPROVED', 'LISTING_PUBLISHED', 'DISPUTE_SETTLED'
    target_entity_type VARCHAR(50) NOT NULL,           -- e.g., 'PROPERTY', 'VEHICLE', 'KYC', 'ESCROW_HOLD'
    target_entity_id UUID NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    before_state JSONB,
    after_state JSONB,
    justification TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_audit_target ON admin_audit_logs(target_entity_type, target_entity_id);
CREATE INDEX idx_admin_audit_admin ON admin_audit_logs(admin_user_id, created_at DESC);

-- Trigger to make admin_audit_logs append-only
CREATE OR REPLACE FUNCTION trg_prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Updates or deletes on admin_audit_logs are strictly prohibited for regulatory audit integrity.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_admin_audit_immutable
BEFORE UPDATE OR DELETE ON admin_audit_logs
FOR EACH ROW EXECUTE FUNCTION trg_prevent_audit_log_mutation();
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **RBAC Security Guard**: Configure Spring Security filter chain to ensure all `/api/v1/admin/**` endpoints mandate `hasRole('ADMIN')` or specific administrative authority.
- [ ] **KYC Verification Service**:
  - Implement `AdminKycService.reviewKyc(UUID kycId, KycReviewDto review)`:
  - Validate reviewer authorization.
  - On approval, set partner profile `is_verified = true` and publish `PartnerKycVerifiedEvent`.
  - Log action in `admin_audit_logs`.
- [ ] **Listing Moderation Service**:
  - Implement moderation workflows for accommodation properties (`prop_properties`) and vehicles (`veh_vehicles`).
  - Provide rejection reason enums ("Non-commercial plate", "Aadhaar unmasked", "Insufficient photo count").
- [ ] **Financial Ledger Audit Service**:
  - Implement `AdminFinancialService.getTrialBalance()`:
  - Execute aggregate SQL: `SELECT account_type, SUM(debit_paise) AS total_debit, SUM(credit_paise) AS total_credit FROM pay_ledger_entries GROUP BY account_type;`
  - Assert that grand total debits equal grand total credits.
  - Generate GST Section 9(5) liability schedules (CGST/SGST/IGST breakdown by state code).
  - Generate Section 194-O TDS schedule with PAN itemization.
- [ ] **Dispute Arbitration Service**:
  - Implement `AdminDisputeService.settleDispute(UUID disputeId, DisputeSettlementDto dto)`:
  - Release or refund escrow holds based on arbitrator decision.
  - Record balancing entries in ledger.
- [ ] **Audit Interceptor**:
  - Implement Spring AOP `@AuditedAction` aspect automatically capturing current admin ID, client IP, HTTP user agent, entity state snapshot, and persisting to `admin_audit_logs`.

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Admin Layout & Navigation (`/(admin)/layout.tsx`)**:
  - Secure enterprise sidebar: "Overview", "KYC Verification Desk", "Listing Moderation", "Booking Supervision", "Financial Audit & GST", "Dispute Resolution", "Audit Logs".
  - Admin session timeout badge (auto-logout after 15 minutes of inactivity).
- [ ] **KYC Verification Desk (`/(admin)/kyc/page.tsx`)**:
  - Split-pane review interface: Left pane shows partner profile, trade license, and PAN; Right pane embeds high-res document viewer with zoom/rotate.
  - One-click actions: "Approve KYC", "Reject (Reason)", "Request Re-upload".
- [ ] **Financial Audit Portal (`/(admin)/finance/page.tsx`)**:
  - Real-time Trial Balance status badge: Green "BALANCED (₹0.00 Variance)" or Red "UNBALANCED ALERT".
  - GST Monthly Schedule download: Export CSV ready for GSTR-3B matching with State Codes, Taxable Value, CGST, SGST, IGST.
  - Section 194-O TDS withholding report download.
- [ ] **Dispute Arbitration Workspace (`/(admin)/disputes/[id]/page.tsx`)**:
  - Side-by-side vehicle handover inspection photo inspector: Initial pickup photos vs. Return damage photos.
  - Settlement disbursement calculator with slider to apportion security deposit between guest refund and host payout.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Fetch Financial Trial Balance Audit
* **Endpoint**: `GET /api/v1/admin/finance/trial-balance`
* **Headers**: `Authorization: Bearer <jwt_admin>`
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "TRIAL_BALANCE_COMPUTED",
  "data": {
    "isBalanced": true,
    "netImbalancePaise": 0,
    "totalDebitPaise": 1542000000,
    "totalDebitFormatted": "₹1,54,20,000.00",
    "totalCreditPaise": 1542000000,
    "totalCreditFormatted": "₹1,54,20,000.00",
    "accounts": [
      {
        "accountType": "ASSET_ESCROW_BANK",
        "debitPaise": 1542000000,
        "creditPaise": 820000000,
        "netBalancePaise": 722000000,
        "netBalanceFormatted": "₹72,20,000.00"
      },
      {
        "accountType": "LIABILITY_ESCROW_HOST",
        "debitPaise": 750000000,
        "creditPaise": 1250000000,
        "netBalancePaise": -500000000,
        "netBalanceFormatted": "₹50,00,000.00"
      },
      {
        "accountType": "LIABILITY_GST_CGST_PAYABLE",
        "debitPaise": 0,
        "creditPaise": 48500000,
        "netBalancePaise": -48500000,
        "netBalanceFormatted": "₹4,85,000.00"
      },
      {
        "accountType": "LIABILITY_TDS_194O_PAYABLE",
        "debitPaise": 0,
        "creditPaise": 12500000,
        "netBalancePaise": -12500000,
        "netBalanceFormatted": "₹1,25,000.00"
      }
    ]
  }
}
```

### 8.2 Resolve Security Deposit Dispute
* **Endpoint**: `POST /api/v1/admin/disputes/{disputeId}/settle`
* **Headers**: `Authorization: Bearer <jwt_admin>`
* **Request Payload**:
```json
{
  "decision": "RESOLVED_SPLIT",
  "refundToGuestPaise": 150000,
  "payoutToPartnerPaise": 100000,
  "justification": "Return inspection verified minor rear bumper crack on Honda Activa. Repair quote estimated at ₹1,000. Deducting ₹1,000 from ₹2,500 deposit; releasing ₹1,500 back to traveler."
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "DISPUTE_SETTLED",
  "message": "Dispute resolved. Escrow released and balancing ledger entries posted.",
  "data": {
    "disputeTicketNumber": "DSP-202611-0042",
    "status": "RESOLVED_SPLIT",
    "refundTransactionId": "TXN-20261125-9018",
    "partnerPayoutTransactionId": "TXN-20261125-9019"
  }
}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `maskedAadhaarLast4` | String (4 digits) | Regex: `^[0-9]{4}$` | `422 UNPROCESSABLE: Only last 4 digits allowed` |
| `refundToGuestPaise` + `payoutToPartnerPaise` | `BIGINT` | Sum must equal the total disputed deposit amount | `400 BAD_REQUEST: Settlement sum mismatch` |
| `justification` | String | Minimum 20 characters explaining arbitration rationale | `400 BAD_REQUEST: Justification required` |
| `ipAddress` | String (IPv4/IPv6) | Must be populated from client request context | `400 BAD_REQUEST: Client IP missing` |

---

## 10. Security Requirements

1. **Immutable Audit Trail**: Application database credentials have no `UPDATE` or `DELETE` privileges on `admin_audit_logs`. The database trigger immediately raises an exception upon any mutation attempt.
2. **Strict Aadhaar Masking Policy**: If an admin uploads or verifies an unmasked Aadhaar, system flags a compliance violation. The backend enforces that only `masked_aadhaar_last4` is persisted.
3. **Dual-Approval for Large Settlements**: Any dispute resolution or manual escrow release exceeding ₹50,000 (5,000,000 paise) requires approval from two separate admin accounts (`ROLE_SUPER_ADMIN`).

---

## 11. Testing Strategy

* **Unit Tests**:
  * Trial balance calculator: Verify error thrown if test ledger entries have uneven debits/credits.
  * Dispute settlement math: Assert that split amounts equal total deposit hold.
* **Integration Tests**:
  * KYC approval flow: Partner registers $\to$ Admin approves $\to$ Partner profile `is_verified` becomes `true` $\to$ Audit log entry created.
  * Audit log immutability: Directly attempt an `UPDATE admin_audit_logs` in a test transaction and verify SQL exception is thrown.

---

## 12. Acceptance Criteria

1. Administrative access is restricted strictly to accounts possessing `ROLE_ADMIN` with short session timeouts.
2. KYC desk allows approving or rejecting host and vehicle operator documents with structured notes.
3. Trial balance verification guarantees that total ledger debits and credits match to the exact paise.
4. Security deposit disputes allow arbitrators to review pickup/return inspection photos and split/release funds.
5. Every administrative decision writes an immutable, append-only record to `admin_audit_logs`.

---

## 13. Completion Checklist

- [ ] Flyway script `V10__create_admin_tables.sql` applied with PostgreSQL immutable audit trigger.
- [ ] Admin RBAC security filter chains configured and tested.
- [ ] KYC document viewer implemented with encrypted image handling.
- [ ] Trial balance audit endpoint deployed and verified against test financial transactions.
- [ ] Next.js 15 administrative portal (`/(admin)`) deployed with responsive layout and security guards.
