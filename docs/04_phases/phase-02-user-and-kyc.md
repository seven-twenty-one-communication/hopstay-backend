# Phase 02: User Profile, KYC Verification & Host Onboarding

**Status**: `READY_FOR_DEV`  
**Phase ID**: `PHASE-02`  
**Target Completion**: Sprint 2  
**Document Reference**: `PHASE-02-USER-AND-KYC`  
**Module Scope**: `com.travellgo.user`, Document Encryption Engine, MinIO/S3 Secure Vault, Admin Verification  

---

## 1. Objective

Implement a compliant, secure user profile and Indian Know-Your-Customer (KYC) onboarding pipeline for Guests, Stays Hosts, and Commercial Vehicle Rental Providers. The system enforces strict compliance with Indian regulatory mandates: UIDAI Aadhaar masking (storage of only last 4 digits `XXXXXXXX1234`), Income Tax Department PAN validation (verifying individual or corporate status via 4th character `P`, `C`, etc.), AES-256-GCM field-level encryption for sensitive payout banking details (Bank Account Number & IFSC), UPI Virtual Payment Address (VPA) verification, and presigned private S3 upload pipelines for KYC document proofs.

---

## 2. Scope

### In-Scope
* **User Profile Engine**:
  * Guest personal details (legal full name, avatar, bio, emergency contact, preferred languages).
  * Profile completion state tracking.
* **Host & Vehicle Provider KYC Verification Subsystem**:
  * Government ID verification (Aadhaar Card, Permanent Account Number [PAN]).
  * Vehicle Operator Trade Licensing: Commercial RTO Permit (`Rent a Cab Scheme 1989` / `Rent a Motorcycle Scheme 1997`), GSTIN verification.
  * Presigned private S3 upload URLs for KYC documents (`image/jpeg`, `image/png`, `application/pdf`) with strict bucket quarantine.
* **Sensitive Financial Payout Configuration**:
  * Direct Bank Transfer: Account holder name, bank account number encrypted via AES-256-GCM, and Reserve Bank of India (RBI) IFSC code validation (`^[A-Z]{4}0[A-Z0-9]{6}$`).
  * UPI VPA (`username@bank` format) support for instant micro-payouts.
* **Admin Verification Workflow & Domain Events**:
  * Admin manual review interface for verifying submitted KYC documents.
  * State transitions: `DRAFT` -> `SUBMITTED` -> `UNDER_REVIEW` -> `VERIFIED` / `REJECTED`.
  * Dispatching `HostVerificationApprovedEvent` and `VehicleProviderVerificationApprovedEvent`.
* **Database Migration**: Flyway script `V3__create_user_tables.sql` managing `user_profiles`, `user_kyc_verifications`, `user_payout_accounts`, and `user_kyc_audit_logs`.

### Out-of-Scope
* Real-time automated DigiLocker API integration (mocked / manual verification pipeline for MVP; DigiLocker hooks prepared for Phase 2.5).
* Actual payout disbursement processing (covered in Phase 07 / Payment & Ledger Engine).
* Property listing creation (covered in Phase 03).

---

## 3. Prerequisites

* **Phase 00 & Phase 01**: Base multi-module kernel compiled; authentication tokens operational; `auth_users` table created.
* **Flyway `V1__extensions.sql`**: Active `pgcrypto` extension for database-level digests and AES encryption helper functions.
* **MinIO / AWS S3 Configured**: Bucket `travellgo-kyc-documents` provisioned with private, non-public access policies.
* **Encryption Key**: Environment variable `KYC_ENCRYPTION_SECRET` (256-bit AES key) configured in application secrets.

---

## 4. Business Logic & Rules

### 4.1 UIDAI Aadhaar Masking & Compliance
1. **Zero Full Aadhaar Storage**: Under UIDAI regulations and the Aadhaar Act 2016, storing full 12-digit Aadhaar numbers in plain text is strictly illegal and subject to severe penal liability.
2. **Client-Side & Service Masking**: The frontend and backend validation layers immediately mask Aadhaar inputs to only retain the last 4 digits (e.g., `XXXXXXXX7890`).
3. **Storage Format**: Stored strictly in column `aadhaar_last_four` (`VARCHAR(4)`). Full Aadhaar is NEVER written to logs, caches, or database columns.
4. **Document Scans**: Scanned Aadhaar photo uploads must be watermarked or host must be prompted to upload Masked Aadhaar (e-Aadhaar).

### 4.2 PAN (Permanent Account Number) Validation
1. The PAN string is standardized to 10 uppercase alphanumeric characters (`^[A-Z]{5}[0-9]{4}[A-Z]{1}$`).
2. **Entity Type Enforcement (4th Character)**:
   * For Individual Homestay Hosts: 4th character must be `'P'` (Personal / Individual).
   * For Commercial Stays / Vehicle Rental Companies: 4th character can be `'C'` (Company), `'F'` (Firm/Partnership), or `'H'` (HUF).
3. PAN is mandatory for all Hosts and Providers to fulfill Indian Income Tax Section 194-O (1% TDS withholding).

### 4.3 Payout Account Encryption & Security
1. **AES-256-GCM Encryption**: Bank Account numbers are encrypted using an initialization vector (IV) and authenticated encryption (GCM) prior to insertion into `user_payout_accounts.account_number_encrypted`.
2. **IFSC Verification**: Must match RBI format: 4 alphabetic characters representing bank name, 5th character '0' (reserved), followed by 6 alphanumeric branch characters (`^[A-Z]{4}0[A-Z0-9]{6}$`).
3. **Primary Account Constraint**: A user can register multiple payout accounts, but exactly one must be flagged as `is_primary = true`.

### 4.4 Verification State Machine & Domain Events
```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED: User submits ID, PAN & Proofs
    SUBMITTED --> UNDER_REVIEW: Admin starts verification
    UNDER_REVIEW --> VERIFIED: Admin approves KYC
    UNDER_REVIEW --> REJECTED: Admin rejects with reason
    REJECTED --> SUBMITTED: User corrects & resubmits
    VERIFIED --> SUSPENDED: Fraud or legal dispute
```
Upon status transitioning to `VERIFIED`, the system publishes `HostVerificationApprovedEvent(UUID userId, String hostType)` which assigns `ROLE_HOST` or `ROLE_VEHICLE_PROVIDER` to `auth_user_roles`.

---

## 5. Database Changes

### 5.1 Flyway Migration: `V3__create_user_tables.sql`

```sql
-- ============================================================================
-- Migration: V3__create_user_tables.sql
-- Description: User Profiles, KYC Verifications, Payout Accounts, and Audit
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Module: user-module
-- ============================================================================

-- 1. Table: user_profiles
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    display_name VARCHAR(120),
    avatar_url VARCHAR(500),
    bio TEXT,
    date_of_birth DATE,
    gender VARCHAR(20), -- MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(15),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(50) NOT NULL DEFAULT 'India',
    preferred_language VARCHAR(20) NOT NULL DEFAULT 'en',
    is_host_registered BOOLEAN NOT NULL DEFAULT FALSE,
    is_provider_registered BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_user_profiles_user ON user_profiles (user_id);
CREATE INDEX idx_user_profiles_name ON user_profiles (first_name, last_name);

-- 2. Table: user_kyc_verifications
CREATE TABLE user_kyc_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE,
    kyc_type VARCHAR(30) NOT NULL, -- INDIVIDUAL_HOST, COMMERCIAL_VEHICLE_OPERATOR, GUEST_IDENTITY
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, UNDER_REVIEW, VERIFIED, REJECTED, SUSPENDED
    
    -- Identity Data
    pan_number VARCHAR(10),
    pan_document_url VARCHAR(500),
    pan_verified BOOLEAN NOT NULL DEFAULT FALSE,
    
    aadhaar_last_four VARCHAR(4),
    aadhaar_document_url VARCHAR(500),
    aadhaar_verified BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Commercial Licensing (Mandatory for Vehicle Operators)
    business_legal_name VARCHAR(200),
    trade_license_number VARCHAR(100),
    trade_license_document_url VARCHAR(500),
    gstin VARCHAR(15),
    rto_commercial_permit_number VARCHAR(100), -- Rent a Cab 1989 / Rent a Motorcycle 1997
    rto_permit_document_url VARCHAR(500),
    
    -- Verification Workflow Tracking
    submitted_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES auth_users(id),
    rejection_reason TEXT,
    admin_notes TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    
    CONSTRAINT chk_aadhaar_last_four CHECK (aadhaar_last_four IS NULL OR aadhaar_last_four ~ '^[0-9]{4}$')
);

CREATE INDEX idx_user_kyc_user ON user_kyc_verifications (user_id);
CREATE INDEX idx_user_kyc_status ON user_kyc_verifications (status);

-- 3. Table: user_payout_accounts
CREATE TABLE user_payout_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    account_type VARCHAR(20) NOT NULL, -- BANK_ACCOUNT, UPI
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Bank Transfer Details
    beneficiary_name VARCHAR(150),
    bank_name VARCHAR(100),
    ifsc_code VARCHAR(11),
    account_number_encrypted TEXT, -- AES-256-GCM encrypted payload
    account_number_last_four VARCHAR(4),
    
    -- UPI Transfer Details
    upi_vpa VARCHAR(100),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    
    CONSTRAINT chk_payout_data CHECK (
        (account_type = 'BANK_ACCOUNT' AND ifsc_code IS NOT NULL AND account_number_encrypted IS NOT NULL) OR
        (account_type = 'UPI' AND upi_vpa IS NOT NULL)
    )
);

CREATE INDEX idx_user_payout_user ON user_payout_accounts (user_id) WHERE deleted_at IS NULL;

-- 4. Table: user_kyc_audit_logs
CREATE TABLE user_kyc_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kyc_id UUID NOT NULL REFERENCES user_kyc_verifications(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL, -- SUBMITTED, REVIEW_STARTED, APPROVED, REJECTED, FIELD_UPDATED
    actor_id UUID NOT NULL REFERENCES auth_users(id),
    actor_role VARCHAR(50) NOT NULL,
    previous_status VARCHAR(30),
    new_status VARCHAR(30),
    remarks TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_kyc_audit_kyc ON user_kyc_audit_logs (kyc_id, created_at DESC);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement JPA Entities in `com.travellgo.user.domain.entity`:
  - `UserProfile.java`
  - `UserKycVerification.java`
  - `UserPayoutAccount.java`
  - `UserKycAuditLog.java`
- [ ] Implement Encryption Service `com.travellgo.user.service.AesEncryptionService`:
  - Encrypt and decrypt strings using AES-256-GCM with secure random 12-byte IV and 128-bit authentication tag.
- [ ] Implement S3 Presigned URL Service `com.travellgo.user.service.S3PresignedUrlService`:
  - `generateKycUploadUrl(UUID userId, String documentType, String fileExtension)`
  - Restrict Content-Type to `image/jpeg`, `image/png`, `application/pdf`.
  - Max upload size: 10MB. Presigned URL TTL: 15 minutes.
- [ ] Implement Event Listeners:
  - `UserRegisteredEventListener`: Auto-creates skeleton `UserProfile` upon receiving `UserRegisteredEvent`.
- [ ] Implement KYC Submission & Review Service `UserKycService`:
  - Validate PAN structure and 4th character entity type.
  - Mask Aadhaar into 4 digits.
  - State machine transitions with role verification.
  - Dispatch `HostVerificationApprovedEvent` when Admin marks status `VERIFIED`.
- [ ] Implement Payout Account Service `PayoutAccountService`:
  - Enforce single `is_primary = true` constraint across user accounts.
  - Encrypt account numbers and retain last-4 digits for UI display.
- [ ] Implement REST Controllers:
  - `UserProfileController`: Profile read/update endpoints (`GET/PUT /api/v1/users/profile`).
  - `UserKycController`: KYC flow endpoints (`GET/POST /api/v1/users/kyc`, `POST /api/v1/users/kyc/presigned-url`).
  - `PayoutAccountController`: Manage bank accounts and UPI (`GET/POST/DELETE /api/v1/users/payout-accounts`).
  - `AdminKycController`: Admin verification queue (`GET /api/v1/admin/kyc/pending`, `PUT /api/v1/admin/kyc/{id}/review`).

---

## 7. Frontend Tasks (Next.js 15 KYC & Host Onboarding)

- [ ] Route Group `(host)/onboarding/`:
  - Step 1: Host Type Selection (Homestay/Villa Host vs Licensed Vehicle Provider).
  - Step 2: Personal & Identity Information (PAN, Aadhaar last-4).
  - Step 3: Document Uploads (Direct-to-S3 presigned file uploader with upload progress bar).
  - Step 4: Commercial RTO Permit upload (conditional for Vehicle Providers).
  - Step 5: Bank Account & UPI Setup with instant IFSC branch name lookup.
  - Step 6: Review & Submit.
- [ ] Profile Settings `(guest)/profile/`:
  - Avatar crop & upload component, legal name, emergency contact details.
- [ ] Admin Portal `(admin)/kyc/`:
  - KYC verification queue table with status filters (`SUBMITTED`, `UNDER_REVIEW`).
  - Split-screen review modal: Document viewer (PDF/Image) on left, extracted identity details and approval/rejection action buttons on right.

---

## 8. API Contracts

### 8.1 Request Presigned Upload URL for KYC Document
* **Method**: `POST`
* **Path**: `/api/v1/users/kyc/presigned-url`
* **Access**: Authenticated (Any registered user)
* **Request Body**:
```json
{
  "documentType": "PAN_CARD",
  "fileName": "pan_card_front.jpg",
  "mimeType": "image/jpeg"
}
```
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Presigned upload URL generated. Direct upload valid for 15 minutes.",
  "data": {
    "uploadUrl": "http://localhost:9000/travellgo-kyc-documents/user_12e45678/pan_card_front_91823.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256...",
    "fileKey": "user_12e45678/pan_card_front_91823.jpg",
    "expiresInSeconds": 900
  },
  "timestamp": "2026-11-23T17:50:00Z"
}
```

### 8.2 Submit KYC for Individual Stay Host
* **Method**: `POST`
* **Path**: `/api/v1/users/kyc/submit`
* **Access**: Authenticated
* **Request Body**:
```json
{
  "kycType": "INDIVIDUAL_HOST",
  "panNumber": "ABCDE1234F",
  "panDocumentKey": "user_12e45678/pan_card_front_91823.jpg",
  "aadhaarLastFour": "7890",
  "aadhaarDocumentKey": "user_12e45678/masked_aadhaar_83712.pdf",
  "payoutAccount": {
    "accountType": "BANK_ACCOUNT",
    "beneficiaryName": "Apoorv Sharma",
    "bankName": "HDFC Bank",
    "ifscCode": "HDFC0001234",
    "accountNumber": "50100234567890"
  }
}
```
* **Response Status**: `201 Created`
```json
{
  "success": true,
  "message": "KYC application submitted successfully. Verification takes 24-48 business hours.",
  "data": {
    "kycId": "7a91b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
    "status": "SUBMITTED",
    "submittedAt": "2026-11-23T17:55:00Z",
    "panNumber": "ABCDE1234F",
    "aadhaarLastFour": "7890",
    "payoutAccountId": "9c8b7a6f-5e4d-3c2b-1a0f-9e8d7c6b5a4f"
  },
  "timestamp": "2026-11-23T17:55:01Z"
}
```

### 8.3 Admin KYC Review & Approval
* **Method**: `PUT`
* **Path**: `/api/v1/admin/kyc/{kycId}/review`
* **Access**: Restricted (`ROLE_ADMIN`)
* **Request Body**:
```json
{
  "status": "VERIFIED",
  "adminNotes": "Identity verified against PAN records. Payout account validated.",
  "rejectionReason": null
}
```
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "KYC application approved. Host role granted.",
  "data": {
    "kycId": "7a91b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
    "userId": "12e45678-e89b-12d3-a456-426614174000",
    "status": "VERIFIED",
    "assignedRoles": ["ROLE_GUEST", "ROLE_HOST"],
    "reviewedAt": "2026-11-23T18:00:00Z"
  },
  "timestamp": "2026-11-23T18:00:01Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `panNumber` | 10 chars, 5 letters, 4 digits, 1 letter | `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` | `INVALID_PAN_FORMAT` |
| `panNumber` (Individual) | 4th character must be 'P' | Fourth character == `'P'` | `PAN_NOT_INDIVIDUAL` |
| `aadhaarLastFour` | Exactly 4 numeric digits | `^[0-9]{4}$` | `INVALID_AADHAAR_LAST_FOUR` |
| `ifscCode` | 11 chars: 4 alpha + '0' + 6 alphanumeric | `^[A-Z]{4}0[A-Z0-9]{6}$` | `INVALID_IFSC_CODE` |
| `accountNumber` | 9 to 18 numeric digits | `^\d{9,18}$` | `INVALID_BANK_ACCOUNT_NUMBER` |
| `upiVpa` | Standard UPI virtual address | `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$` | `INVALID_UPI_VPA` |
| `gstin` | 15 alphanumeric characters (State + PAN + Check) | `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$` | `INVALID_GSTIN_FORMAT` |

---

## 10. Security Requirements

1. **Aadhaar Protection**: Full 12-digit Aadhaar input must never hit backend database columns; rejected at payload validation or immediately truncated/masked.
2. **AES-256-GCM Key Management**: The symmetric encryption key must be loaded via encrypted secrets manager or environment variable; never hardcoded in codebase.
3. **Private S3 Uploads**: All KYC documents reside in an unlisted, private S3 bucket (`travellgo-kyc-documents`). Access for admin review requires a time-bound presigned GET URL (max 15-minute validity).
4. **Audit Trail**: Every status change or inspection of KYC records must be recorded in `user_kyc_audit_logs` with actor ID, IP address, and timestamp.

---

## 11. Testing Strategy

* **Unit Tests**:
  * `AesEncryptionServiceTest`: Encrypt string, assert cipher text differs from original, decrypt and assert exact match.
  * `PanValidatorTest`: Verify individual (`ABCDE1234F`), corporate (`AAACR5001C`), and invalid formats.
  * `IfscValidatorTest`: Validate formats against known Indian banks (SBI, HDFC, ICICI, PNB).
* **Integration Tests**:
  * Submit KYC application -> Assert database persistence and encrypted account payload.
  * Admin approve KYC -> Assert `auth_user_roles` updated with `ROLE_HOST` and `HostVerificationApprovedEvent` received.
  * Attempt to set two accounts as primary -> Assert old account primary flag toggles to false.

---

## 12. Acceptance Criteria

1. [ ] Flyway migration `V3__create_user_tables.sql` executes without error on PostgreSQL 16.
2. [ ] Submitting PAN verifies standard 10-char syntax and correctly checks 4th char `'P'` for individual hosts.
3. [ ] Only last 4 digits of Aadhaar are saved to `aadhaar_last_four`.
4. [ ] Bank account number is stored in database as AES-256-GCM encrypted text and cannot be read in plaintext SQL queries.
5. [ ] Presigned upload URL allows browser to directly stream files to MinIO/S3 without routing multi-megabyte payloads through the Spring Boot app.
6. [ ] Admin review workflow transitions state to `VERIFIED` and adds `ROLE_HOST` or `ROLE_VEHICLE_PROVIDER` to user roles.

---

## 13. Completion Checklist

- [ ] `V3__create_user_tables.sql` migration created and verified.
- [ ] `user-module` JPA entities, repositories, and services compiled.
- [ ] AES-256-GCM field encryption utility implemented and unit tested.
- [ ] MinIO presigned URL generator operational for KYC bucket.
- [ ] Admin KYC approval controller and event publisher tested.
- [ ] Next.js 15 host onboarding wizard and admin verification screen built.
- [ ] Phase 02 reviewed and approved.
