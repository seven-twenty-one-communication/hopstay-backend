# Phase 2: User & KYC Module Documentation

> **TravellGo Modular Monolith**  
> User profiles, Indian regulatory host KYC verification (Aadhaar masking, PAN, GSTIN), encrypted bank/UPI payout accounts, and AWS S3 presigned document uploads.

---

## 1. Objective

The primary objective of **Phase 2** is to build the profile, regulatory compliance, and host payout management infrastructure for **TravellGo**. Because TravellGo operates as an Indian marketplace facilitating financial transactions between guests and hosts, it must comply with Indian statutory requirements including UIDAI Aadhaar masking guidelines, Income Tax PAN rules (Section 194-O TDS), and RBI payment settlement mandates.

This module delivers:
- User profile lifecycle management (one-to-one with `auth_users`), automatically initialized upon `UserRegisteredEvent` using Spring's in-process event bus.
- Host KYC verification engine managing Aadhaar (last 4 digits only per UIDAI compliance), PAN card validation, and optional GSTIN.
- Secure payout account repository supporting Indian Bank Accounts (IFSC + Account Number encrypted via AES-256-GCM) and UPI VPAs.
- S3 presigned URL generator for secure document uploads (Aadhaar front/back, PAN card image) direct from client to S3 bucket `travellgo-kyc-documents`.
- Host KYC verification workflow (`PENDING` → `UNDER_REVIEW` → `VERIFIED` or `REJECTED`) with administrator audit notes and automated `HostVerificationApprovedEvent` publishing.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
- **Profile Management**: CRUD operations for guest and host profiles (name, avatar, bio, date of birth with 18+ age validation, gender, language, address, Indian 6-digit pincode).
- **Auto-Initialization via Events**: Spring `@EventListener` subscribed to `UserRegisteredEvent` creating an initial `user_profiles` record immediately upon user creation.
- **Regulatory KYC Processing**:
  - Aadhaar acceptance: Client passes 12 digits, backend strictly persists only masked format `XXXXXXXX1234`.
  - PAN verification format check (`^[A-Z]{5}[0-9]{4}[A-Z]$` where 4th character must be 'P' for individual hosts).
  - GSTIN format check (`^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`).
  - S3 Presigned PUT URLs for KYC document uploads with 15-minute expiration.
- **Payout Accounts**:
  - Bank Accounts: Account holder name, bank name, IFSC code validation (`^[A-Z]{4}0[A-Z0-9]{6}$`), AES-256-GCM encrypted account number storage.
  - UPI Accounts: UPI VPA validation (`^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$`).
  - Primary payout designation rule (only one primary payout method per host).
- **Admin Moderation & Events**:
  - Admin endpoints to review pending KYC submissions, approve, or reject with reason notes.
  - Publishing `HostVerificationApprovedEvent` to enable property listing publishing in Phase 3.

### Out-of-Scope
- Property listing creation (Phase 3).
- Real-time automated NSDL PAN API / UIDAI OTP verification (managed as simulated admin review or future vendor webhook).
- Escrow payout execution and TDS deduction logic (managed in Phase 6: Payment Module).

---

## 3. Prerequisites (Phase Dependencies)

- **Phase 0 & 1 Completed**: `auth_users` table operational, JWT authentication active, and `UserRegisteredEvent` being dispatched.
- Flyway migrations `V1` and `V2` executed.
- MinIO or AWS S3 running with `travellgo-kyc-documents` bucket created.
- Encryption key configured in environment: `ENCRYPTION_SECRET_KEY` (32 bytes Base64-encoded for AES-256-GCM).

---

## 4. Business Logic & Rules

### 4.1. Automatic Profile Initialization (Modular Monolith Pattern)
When a user registers in the `auth` module:
1. `AuthService` publishes `UserRegisteredEvent(userId, phoneNumber, email, role, registeredAt)`.
2. `UserProfileListener` in the `user` module receives the event via `@EventListener`.
3. It immediately persists a default profile in `user_profiles` with `user_id = event.userId()`, `full_name = "User " + phone.substring(phone.length() - 4)`, and `preferred_language = "en"`.
4. Executes within the local Spring container without network latency.

### 4.2. UIDAI Aadhaar Compliance Rule
- **Mandate**: Storing full 12-digit Aadhaar numbers in plaintext is a criminal offense under the Aadhaar Act (UIDAI guidelines).
- **TravellGo Implementation**:
  - The API endpoint accepts a 12-digit Aadhaar string during submission for initial validation.
  - The backend sanitizes and extracts only the last 4 digits.
  - The database column `aadhaar_number_masked` stores exclusively `XXXXXXXX1234`. The full number is immediately purged from memory.

### 4.3. Indian Tax & Financial Validations
- **Permanent Account Number (PAN)**:
  - Regex: `^[A-Z]{5}[0-9]{4}[A-Z]$`
  - 4th character must be `P` (Individual) for homestay / villa hosts.
- **GSTIN (Goods and Services Tax Identification Number)**:
  - Optional for small hosts whose annual turnover is below the ₹20 Lakh threshold (₹10 Lakh in special category states).
  - When provided, must match 15-character standard: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`.
- **IFSC Code**:
  - Must match RBI IFSC specification: `^[A-Z]{4}0[A-Z0-9]{6}$` (4 letters bank code, fifth character `0`, 6 alphanumeric branch code).
- **UPI VPA**:
  - Must conform to Indian NPCI standard: `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$` (e.g., `aarav@oksbi`, `priya.verma@icici`).

### 4.4. AES-256-GCM Bank Account Encryption
- Bank account numbers are considered Highly Confidential PII.
- Stored as ciphertext with an initialization vector (IV) and authentication tag using **AES/GCM/NoPadding** with a 256-bit key.
- Payout service decrypts in-memory solely during disbursement scheduling.

### 4.5. Host KYC State Machine
```mermaid
stateDiagram-v2
    [*] --> PENDING: Host Submits KYC Docs
    PENDING --> UNDER_REVIEW: Admin Opens Submission
    UNDER_REVIEW --> VERIFIED: Admin Approves
    UNDER_REVIEW --> REJECTED: Admin Rejects (Reason Provided)
    REJECTED --> PENDING: Host Re-submits Corrected Docs
    VERIFIED --> [*]: Host Can Publish Listings
```
- A host cannot activate or publish a property listing until their KYC status is `VERIFIED`.
- When an admin approves KYC, `HostVerificationApprovedEvent` is published:
```java
public record HostVerificationApprovedEvent(
    UUID userId,
    UUID adminUserId,
    Instant approvedAt
) {}
```

### 4.6. S3 Presigned Document Uploads
- Direct client-to-S3 uploads protect backend servers from high memory overhead and bandwidth consumption.
- Backend issues a Presigned PUT URL targeting `travellgo-kyc-documents/hosts/{userId}/{documentType}_{timestamp}.pdf`.
- URL expires in **15 minutes** (900 seconds).

---

## 5. Database Changes (DDL, Flyway migration names, indexes)

### Migration File: `V3__create_user_tables.sql`

```sql
-- ============================================================================
-- Migration: V3__create_user_tables.sql
-- Description: Create User Module Tables, Enums, and Indexes
-- Module: user (com.travellgo.user)
-- ============================================================================

-- 1. Create Enums
CREATE TYPE user_verification_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED');
CREATE TYPE user_account_type AS ENUM ('BANK', 'UPI');

-- 2. Create User Profiles Table
CREATE TABLE user_profiles (
    user_id             UUID            PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
    full_name           VARCHAR(100)    NOT NULL,
    display_name        VARCHAR(50),
    avatar_url          VARCHAR(500),
    bio                 TEXT,
    date_of_birth       DATE,
    gender              VARCHAR(20),
    preferred_language  VARCHAR(5)      NOT NULL DEFAULT 'en',
    address_line        VARCHAR(255),
    city                VARCHAR(100),
    state               VARCHAR(100),
    pincode             VARCHAR(6),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Indian pincode validation (6 numeric digits)
    CONSTRAINT chk_user_profiles_pincode
        CHECK (pincode IS NULL OR pincode ~ '^\d{6}$'),

    -- Minimum age 18 years
    CONSTRAINT chk_user_profiles_dob
        CHECK (date_of_birth IS NULL OR date_of_birth <= CURRENT_DATE - INTERVAL '18 years')
);

COMMENT ON TABLE user_profiles IS 'User profile data — one-to-one relationship with auth_users';
COMMENT ON COLUMN user_profiles.preferred_language IS 'ISO 639-1 code: en, hi, ta, te, bn, mr, gu, etc.';

-- 3. Create Host Verifications (KYC) Table
CREATE TABLE user_host_verifications (
    id                      UUID                        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID                        NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    aadhaar_number_masked   VARCHAR(16),
    aadhaar_doc_url         VARCHAR(500),
    pan_number              VARCHAR(10),
    pan_doc_url             VARCHAR(500),
    gstin                   VARCHAR(15),
    verification_status     user_verification_status    NOT NULL DEFAULT 'PENDING',
    admin_notes             TEXT,
    verified_by             UUID                        REFERENCES auth_users(id),
    verified_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),

    -- Only one KYC record per host user
    CONSTRAINT uq_user_host_verifications_user UNIQUE (user_id),

    -- Masked Aadhaar format: XXXXXXXX1234
    CONSTRAINT chk_user_host_aadhaar_masked
        CHECK (aadhaar_number_masked IS NULL OR aadhaar_number_masked ~ '^X{8}\d{4}$'),

    -- PAN format: ABCDE1234F (Individual 4th char 'P')
    CONSTRAINT chk_user_host_pan
        CHECK (pan_number IS NULL OR pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),

    -- GSTIN format: 2 digits state + 10 char PAN + 1 entity + 1 Z + 1 check digit
    CONSTRAINT chk_user_host_gstin
        CHECK (gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$')
);

COMMENT ON TABLE user_host_verifications IS 'KYC verification data for hosts. Aadhaar stored masked per UIDAI rules';
COMMENT ON COLUMN user_host_verifications.aadhaar_number_masked IS 'Only last 4 digits stored: XXXXXXXX1234';

-- 4. Create Payout Accounts Table
CREATE TABLE user_payout_accounts (
    id                      UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID                NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    account_type            user_account_type   NOT NULL,
    account_holder_name     VARCHAR(100)        NOT NULL,
    bank_name               VARCHAR(100),
    account_number_enc      TEXT,
    ifsc_code               VARCHAR(11),
    upi_vpa                 VARCHAR(100),
    is_primary              BOOLEAN             NOT NULL DEFAULT false,
    is_verified             BOOLEAN             NOT NULL DEFAULT false,
    created_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

    -- Bank accounts require IFSC and encrypted account number
    CONSTRAINT chk_user_payout_bank
        CHECK (account_type != 'BANK' OR (ifsc_code IS NOT NULL AND account_number_enc IS NOT NULL)),

    -- UPI accounts require UPI ID
    CONSTRAINT chk_user_payout_upi
        CHECK (account_type != 'UPI' OR upi_vpa IS NOT NULL),

    -- IFSC format: 4 letters + 0 + 6 alphanumeric
    CONSTRAINT chk_user_payout_ifsc
        CHECK (ifsc_code IS NULL OR ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$')
);

COMMENT ON TABLE user_payout_accounts IS 'Bank and UPI payout accounts for hosts. Bank account numbers are AES-256 encrypted';
COMMENT ON COLUMN user_payout_accounts.account_number_enc IS 'AES-256-GCM encrypted bank account number';

-- ============================================================================
-- Indexes for User Module
-- ============================================================================

-- Fast lookup for host payout methods
CREATE INDEX idx_user_payout_user
    ON user_payout_accounts (user_id);

-- Enforce at most one primary payout method per user via partial unique index
CREATE UNIQUE INDEX uq_user_payout_primary
    ON user_payout_accounts (user_id)
    WHERE is_primary = true;

-- Admin queue query for pending KYC submissions
CREATE INDEX idx_user_host_kyc_status
    ON user_host_verifications (verification_status)
    WHERE verification_status IN ('PENDING', 'UNDER_REVIEW');
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Repositories**:
  - [ ] Create `UserProfile` entity mapped to `user_profiles`.
  - [ ] Create `HostVerification` entity mapped to `user_host_verifications`.
  - [ ] Create `PayoutAccount` entity mapped to `user_payout_accounts`.
  - [ ] Create `UserProfileRepository`, `HostVerificationRepository`, `PayoutAccountRepository`.
- [ ] **Encryption & Storage Utilities**:
  - [ ] Implement `AesGcmEncryptionUtil` for AES-256-GCM encryption/decryption of bank account numbers.
  - [ ] Implement `S3StorageService` with `generatePresignedUploadUrl(String bucket, String key, Duration ttl)`.
- [ ] **In-Process Event Listeners**:
  - [ ] Implement `UserProfileEventListener` with `@EventListener` listening to `UserRegisteredEvent` and saving default `UserProfile`.
- [ ] **Service Layer**:
  - [ ] Implement `UserProfileService` (get profile, update profile, upload avatar presigned URL).
  - [ ] Implement `HostKycService` (submit KYC, mask Aadhaar, request doc upload URLs, get KYC status).
  - [ ] Implement `PayoutAccountService` (add bank account, add UPI, set primary account, delete account).
  - [ ] Implement `AdminKycService` (list pending submissions, update status to `UNDER_REVIEW`, `VERIFIED`, or `REJECTED`, publish `HostVerificationApprovedEvent`).
- [ ] **Controller Layer (10 Endpoints)**:
  - [ ] `UserProfileController`:
    - `GET /api/v1/users/profile`
    - `PUT /api/v1/users/profile`
    - `POST /api/v1/users/profile/avatar-upload-url`
  - [ ] `HostKycController`:
    - `POST /api/v1/users/kyc/submit`
    - `GET /api/v1/users/kyc/status`
    - `POST /api/v1/users/kyc/document-upload-url`
  - [ ] `PayoutAccountController`:
    - `POST /api/v1/users/payout-accounts`
    - `GET /api/v1/users/payout-accounts`
    - `PUT /api/v1/users/payout-accounts/{id}/primary`
    - `DELETE /api/v1/users/payout-accounts/{id}`
  - [ ] `AdminKycController`:
    - `GET /api/v1/admin/kyc/pending`
    - `POST /api/v1/admin/kyc/{userId}/verify`
    - `POST /api/v1/admin/kyc/{userId}/reject`
- [ ] **Flyway**:
  - [ ] Execute and verify `V3__create_user_tables.sql`.

---

## 7. Frontend Tasks (Which pages in the Next.js 15 app)

1. `/(guest)/profile/page.tsx`:
   - Guest profile overview, avatar upload widget, personal info form (Full Name, Date of Birth, Gender, Address, City, State, Pincode).
2. `/(host)/dashboard/kyc/page.tsx`:
   - Host KYC onboarding step-by-step wizard:
     - Step 1: Aadhaar number (12 digits input, auto-masks previous 8 upon blur) & front/back document upload dropzone.
     - Step 2: PAN Card number & document photo upload.
     - Step 3: Optional GSTIN input.
     - Status tracker component: `PENDING`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED` (with admin notes alert).
3. `/(host)/dashboard/payout-settings/page.tsx`:
   - Payout methods list (Bank cards & UPI badges).
   - "Add Bank Account" modal: Account Holder, Bank Name, IFSC Code (with auto bank branch lookup), Account Number, Confirm Account Number.
   - "Add UPI" modal: UPI VPA input.
   - Radio selector to toggle "Primary Payout Method".
4. `/(admin)/kyc-moderation/page.tsx`:
   - Admin KYC verification queue data table: User ID, Full Name, Phone, Submission Date, Actions ("Review", "Approve", "Reject").
   - Review modal displaying uploaded PAN/Aadhaar documents with zoom controls and rejection reason input.

---

## 8. API Contracts (Endpoints, Request/Response JSON)

### Endpoint 1: Get Current User Profile
- **Route**: `GET /api/v1/users/profile`
- **Access**: Authenticated (`GUEST`, `HOST`, `ADMIN`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "fullName": "Aarav Sharma",
    "displayName": "Aarav",
    "avatarUrl": "https://travellgo-media.s3.ap-south-1.amazonaws.com/avatars/aarav.jpg",
    "bio": "Heritage traveler and nature enthusiast exploring homestays across Rajasthan and Himachal.",
    "dateOfBirth": "1994-08-15",
    "gender": "MALE",
    "preferredLanguage": "hi",
    "addressLine": "Flat 402, Royal Palms, Civil Lines",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302006",
    "createdAt": "2026-11-20T17:45:00Z"
  },
  "timestamp": "2026-11-20T18:00:00.000Z",
  "traceId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"
}
```

### Endpoint 2: Update User Profile
- **Route**: `PUT /api/v1/users/profile`
- **Access**: Authenticated
- **Request Body**:
```json
{
  "fullName": "Aarav Sharma",
  "displayName": "Aarav S.",
  "bio": "Explorer of Indian culture and mountain retreats.",
  "dateOfBirth": "1994-08-15",
  "gender": "MALE",
  "preferredLanguage": "en",
  "addressLine": "Flat 402, Royal Palms, Civil Lines",
  "city": "Jaipur",
  "state": "Rajasthan",
  "pincode": "302006"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "User profile updated successfully",
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "fullName": "Aarav Sharma",
    "displayName": "Aarav S.",
    "updatedAt": "2026-11-20T18:02:00Z"
  },
  "timestamp": "2026-11-20T18:02:00.000Z",
  "traceId": "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e"
}
```

### Endpoint 3: Request KYC Document Upload Presigned URL
- **Route**: `POST /api/v1/users/kyc/document-upload-url`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "documentType": "AADHAAR_FRONT",
  "fileName": "aadhaar_front.pdf",
  "contentType": "application/pdf"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Presigned upload URL generated successfully",
  "data": {
    "uploadUrl": "https://travellgo-kyc-documents.s3.ap-south-1.amazonaws.com/hosts/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d/aadhaar_front_1795280000.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256...",
    "fileKey": "hosts/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d/aadhaar_front_1795280000.pdf",
    "expiresInSeconds": 900
  },
  "timestamp": "2026-11-20T18:05:00.000Z",
  "traceId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f"
}
```

### Endpoint 4: Submit Host KYC Verification
- **Route**: `POST /api/v1/users/kyc/submit`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "aadhaarNumber": "548291034821",
  "aadhaarDocUrl": "https://travellgo-kyc-documents.s3.ap-south-1.amazonaws.com/hosts/9b1deb4d/aadhaar.pdf",
  "panNumber": "ABCPS1234F",
  "panDocUrl": "https://travellgo-kyc-documents.s3.ap-south-1.amazonaws.com/hosts/9b1deb4d/pan.pdf",
  "gstin": "08ABCPS1234F1Z5"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "KYC submission received and is pending verification",
  "data": {
    "verificationId": "1c2d3e4f-5a6b-7c8d-9e0f-1a2b3c4d5e6f",
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "aadhaarMasked": "XXXXXXXX4821",
    "panNumber": "ABCPS1234F",
    "gstin": "08ABCPS1234F1Z5",
    "status": "PENDING",
    "submittedAt": "2026-11-20T18:07:00Z"
  },
  "timestamp": "2026-11-20T18:07:00.000Z",
  "traceId": "d4e5f6a7-b8c9-0d1e-2f3a-4b5c6d7e8f9a"
}
```

### Endpoint 5: Get KYC Status
- **Route**: `GET /api/v1/users/kyc/status`
- **Access**: Authenticated (`HOST`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "KYC status retrieved",
  "data": {
    "status": "VERIFIED",
    "aadhaarMasked": "XXXXXXXX4821",
    "panNumber": "ABCPS1234F",
    "gstin": "08ABCPS1234F1Z5",
    "adminNotes": null,
    "verifiedAt": "2026-11-20T18:15:00Z"
  },
  "timestamp": "2026-11-20T18:16:00.000Z",
  "traceId": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b"
}
```

### Endpoint 6: Add Host Payout Account (Bank)
- **Route**: `POST /api/v1/users/payout-accounts`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "accountType": "BANK",
  "accountHolderName": "Aarav Sharma",
  "bankName": "State Bank of India",
  "accountNumber": "204859103948",
  "ifscCode": "SBIN0001234",
  "isPrimary": true
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "Bank payout account added successfully",
  "data": {
    "id": "e7f8a9b0-c1d2-3e4f-5a6b-7c8d9e0f1a2b",
    "accountType": "BANK",
    "accountHolderName": "Aarav Sharma",
    "bankName": "State Bank of India",
    "accountNumberMasked": "••••••••3948",
    "ifscCode": "SBIN0001234",
    "isPrimary": true,
    "isVerified": false,
    "createdAt": "2026-11-20T18:20:00Z"
  },
  "timestamp": "2026-11-20T18:20:00.000Z",
  "traceId": "f6a7b8c9-d0e1-2f3a-4b5c-6d7e8f9a0b1c"
}
```

### Endpoint 7: Add Host Payout Account (UPI)
- **Route**: `POST /api/v1/users/payout-accounts`
- **Access**: Authenticated (`HOST`)
- **Request Body**:
```json
{
  "accountType": "UPI",
  "accountHolderName": "Aarav Sharma",
  "upiVpa": "aarav.sharma@oksbi",
  "isPrimary": false
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "UPI payout account added successfully",
  "data": {
    "id": "f8a9b0c1-d2e3-4f5a-6b7c-8d9e0f1a2b3c",
    "accountType": "UPI",
    "accountHolderName": "Aarav Sharma",
    "upiVpa": "aarav.sharma@oksbi",
    "isPrimary": false,
    "isVerified": true,
    "createdAt": "2026-11-20T18:22:00Z"
  },
  "timestamp": "2026-11-20T18:22:00.000Z",
  "traceId": "07a8b9c0-d1e2-3f4a-5b6c-7d8e9f0a1b2c"
}
```

### Endpoint 8: List Payout Accounts
- **Route**: `GET /api/v1/users/payout-accounts`
- **Access**: Authenticated (`HOST`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Payout accounts retrieved",
  "data": [
    {
      "id": "e7f8a9b0-c1d2-3e4f-5a6b-7c8d9e0f1a2b",
      "accountType": "BANK",
      "accountHolderName": "Aarav Sharma",
      "bankName": "State Bank of India",
      "accountNumberMasked": "••••••••3948",
      "ifscCode": "SBIN0001234",
      "isPrimary": true,
      "isVerified": false
    },
    {
      "id": "f8a9b0c1-d2e3-4f5a-6b7c-8d9e0f1a2b3c",
      "accountType": "UPI",
      "accountHolderName": "Aarav Sharma",
      "upiVpa": "aarav.sharma@oksbi",
      "isPrimary": false,
      "isVerified": true
    }
  ],
  "timestamp": "2026-11-20T18:23:00.000Z",
  "traceId": "18b9c0d1-e2f3-4a5b-6c7d-8e9f0a1b2c3d"
}
```

### Endpoint 9: Set Primary Payout Account
- **Route**: `PUT /api/v1/users/payout-accounts/{id}/primary`
- **Access**: Authenticated (`HOST`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Primary payout account updated",
  "data": {
    "id": "f8a9b0c1-d2e3-4f5a-6b7c-8d9e0f1a2b3c",
    "isPrimary": true
  },
  "timestamp": "2026-11-20T18:24:00.000Z",
  "traceId": "29c0d1e2-f3a4-5b6c-7d8e-9f0a1b2c3d4e"
}
```

### Endpoint 10: Admin Approve Host KYC
- **Route**: `POST /api/v1/admin/kyc/{userId}/verify`
- **Access**: Admin only (`ROLE_ADMIN`)
- **Request Body**:
```json
{
  "adminNotes": "Aadhaar and PAN details verified against submitted documentation. Identity confirmed."
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Host KYC verification approved successfully",
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "status": "VERIFIED",
    "verifiedBy": "00000000-0000-0000-0000-000000000001",
    "verifiedAt": "2026-11-20T18:25:00Z"
  },
  "timestamp": "2026-11-20T18:25:00.000Z",
  "traceId": "3ad1e2f3-a4b5-6c7d-8e9f-0a1b2c3d4e5f"
}
```

---

## 9. Validation Rules (Field Constraints Table)

| Field | Type | Validation Rule | Error Message |
|:---|:---|:---|:---|
| `fullName` | String | Not blank, 2 to 100 characters | "Full name must be between 2 and 100 characters" |
| `dateOfBirth` | LocalDate | Must be at least 18 years prior to current date | "User must be at least 18 years of age" |
| `pincode` | String | `^\d{6}$` | "Indian pincode must be exactly 6 digits" |
| `aadhaarNumber` | String | 12 digits: `^\d{12}$` (Client submission only) | "Aadhaar number must be a valid 12-digit number" |
| `panNumber` | String | `^[A-Z]{5}[0-9]{4}[A-Z]$` | "Invalid PAN format. Must be 5 uppercase letters, 4 digits, 1 letter" |
| `gstin` | String | Optional, or 15-char standard GSTIN pattern | "Invalid Indian GSTIN format" |
| `ifscCode` | String | `^[A-Z]{4}0[A-Z0-9]{6}$` | "Invalid Indian IFSC code format (e.g. SBIN0001234)" |
| `accountNumber` | String | 9 to 18 numeric digits | "Bank account number must be between 9 and 18 digits" |
| `upiVpa` | String | `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$` | "Invalid UPI VPA address (e.g. name@bankhandle)" |

---

## 10. Security Requirements

1. **UIDAI Aadhaar Data Security**:
   - The system never persists full Aadhaar numbers in databases, caches, logs, or backups.
   - Any raw Aadhaar parameter passed in DTOs is immediately masked as `XXXXXXXX` + last 4 digits in memory before persistence.
2. **AES-256-GCM Bank Encryption**:
   - Bank account numbers stored in `user_payout_accounts.account_number_enc` are encrypted with an AES-GCM cipher using a hardware-security-ready 256-bit key from environment configuration.
   - IV (initialization vector) is prepended to the ciphertext byte array.
3. **Role-Based Authorization**:
   - Profile update / read: Principal can only access their own profile (or `ROLE_ADMIN`).
   - KYC submission: Only users with `ROLE_HOST` can submit KYC.
   - Admin KYC verification endpoints (`/api/v1/admin/kyc/**`): Restricted strictly to `ROLE_ADMIN`.

---

## 11. Testing Strategy

1. **Unit Testing**:
   - `UserProfileServiceTest`: Test profile updates and age boundary checks (e.g., exactly 18 years vs 17 years 364 days).
   - `HostKycServiceTest`: Test Aadhaar masking utility ensuring the first 8 digits are replaced with `XXXXXXXX`.
   - `AesGcmEncryptionUtilTest`: Test encryption and decryption round-trip of various Indian bank account numbers.
2. **Integration Testing**:
   - Test `UserRegisteredEvent` triggering profile auto-creation: publish event and verify row exists in `user_profiles`.
   - Test partial unique index `uq_user_payout_primary`: setting a second payout method as primary successfully demotes the prior primary account.
   - Verify S3 presigned URL generation with MinIO test container.

---

## 12. Acceptance Criteria

1. Flyway migration `V3__create_user_tables.sql` creates tables and partial indexes without errors.
2. Registering a user in Phase 1 automatically creates a profile row in `user_profiles` via Spring `@EventListener`.
3. Submitting 12-digit Aadhaar saves strictly as `XXXXXXXX` + last 4 digits; querying the database directly confirms the raw number was never persisted.
4. PAN cards without valid format fail validation with HTTP 400.
5. Bank account number in `user_payout_accounts` is stored encrypted; direct DB query shows ciphertext.
6. Admin verification updates status to `VERIFIED` and publishes `HostVerificationApprovedEvent`.
7. Non-admin users attempting to call `/api/v1/admin/kyc/**` receive HTTP 403 Forbidden.

---

## 13. Completion Checklist

- [ ] `V3__create_user_tables.sql` applied and verified
- [ ] JPA entities `UserProfile`, `HostVerification`, `PayoutAccount` implemented
- [ ] `UserProfileEventListener` wired to `UserRegisteredEvent`
- [ ] `AesGcmEncryptionUtil` implemented and unit tested
- [ ] `S3StorageService` presigned URL generation implemented
- [ ] Profile CRUD endpoints implemented
- [ ] KYC submission, presigned upload, and status endpoints implemented
- [ ] Payout accounts CRUD and primary toggle implemented
- [ ] Admin KYC verification and rejection endpoints implemented
- [ ] `HostVerificationApprovedEvent` defined and published on approval
- [ ] All unit and integration tests passing
- [ ] Phase 2 sign-off complete; ready for Phase 3 (Property & Listing Module)
