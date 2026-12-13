# Phase 01: Authentication & Identity Management

**Status**: `IN_PROGRESS`  
**Phase ID**: `PHASE-01`  
**Target Completion**: Sprint 1  
**Document Reference**: `PHASE-01-AUTH-IDENTITY`  
**Module Scope**: `com.hopstay.auth`, Spring Security 6, PostgreSQL OTP challenges, Amazon SES SMTP, 2Factor SMS API

> **Implementation status:** Phase 01 is in progress. The original proposal below is historical and includes unimplemented password, Redis OTP, Fast2SMS, and OAuth features. The implemented OTP contract uses `POST /api/v1/auth/otp/request` and `/api/v1/auth/otp/verify`; email is sent only through SES SMTP and phone OTP only through 2Factor. Configure provider credentials and the HopStay sender ID/template before live delivery. See `docs/03_api/API-DOCUMENTATION.md` for current request shapes.
>
> Provider registration requirements and the post-development live-delivery checklist are documented in [`docs/05_operations/OTP-PROVIDER-SETUP-AND-POST-DEV-TESTING.md`](../05_operations/OTP-PROVIDER-SETUP-AND-POST-DEV-TESTING.md).

---

## 1. Objective

Implement an enterprise-grade, dual-channel authentication and identity subsystem for the **HopStay** platform. The subsystem must provide friction-free onboarding tailored to the Indian market, supporting both traditional email/password credentials and fast, passwordless Indian mobile OTP (One-Time Password) verification compliant with Telecom Regulatory Authority of India (TRAI) DLT guidelines. The session architecture utilizes short-lived 15-minute cryptographically signed JWT access tokens paired with 7-day stateful, rotating refresh tokens stored in PostgreSQL and tracked in Redis with automated theft/reuse detection and cascading revocation.

---

## 2. Scope

### In-Scope
* **Dual Authentication Channels**:
  * Email + Argon2id / BCrypt password registration and login with email verification.
  * Indian Mobile Number (`+91[6-9]\d{9}`) passwordless login and registration via 6-digit cryptographic OTP.
* **SMS and Email OTP Delivery**:
  * Email delivery through Spring `JavaMailSender` and Amazon SES SMTP; SMTP credentials are supplied through environment variables and are not AWS IAM credentials.
  * Indian phone delivery through the 2Factor REST API using the registered HopStay sender ID and DLT template name.
  * OTP challenges are stored as keyed hashes in PostgreSQL, expire after 5 minutes, allow at most 5 verification attempts, and enforce a 60-second resend cooldown and per-target/IP rate limits.
* **Token Session Management**:
  * 15-minute stateless JWT access tokens signed with HMAC-SHA512 (`HS512`) containing claims: `userId`, `email`, `phone`, `roles` (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_VEHICLE_PROVIDER`, `ROLE_ADMIN`), and `tokenFamilyId`.
  * 7-day stateful rotating refresh tokens stored in `auth_refresh_tokens`.
  * Token family reuse/theft detection: If an expired or already-rotated refresh token is presented, revoke the entire token family immediately and force re-authentication.
* **Spring Security 6 Architecture**:
  * Custom `JwtAuthenticationFilter` intercepting `Bearer` authorization headers.
  * Role-based access control (RBAC) and URL authorization rules.
  * In-process domain event: Publishing `UserRegisteredEvent` via Spring `ApplicationEventPublisher`.
* **Database Migration**: Flyway script `V2__create_auth_tables.sql` managing `auth_users`, `auth_roles`, `auth_user_roles`, `auth_refresh_tokens`, and `auth_otp_logs`.

### Out-of-Scope
* User profiles, Aadhaar/PAN KYC document uploads, and payout bank accounts (deferred to Phase 02: User & KYC).
* OAuth2 Social Login (Google / Apple Sign-In scheduled for post-MVP iteration).
* Multi-factor hardware security keys (FIDO2/WebAuthn).

---

## 3. Prerequisites

* **Phase 00 Foundation**: Multi-module Maven setup compiled; PostgreSQL 16 PostGIS, Redis 7, and MinIO running.
* **Flyway `V1__extensions.sql`**: Executed successfully (`pgcrypto` active for UUID and digest operations).
* **Common Kernel**: `ApiResponse`, `ErrorResponse`, `PhoneUtil`, and `BaseAuditEntity` accessible via Maven dependency.
* **Configuration Secrets**: Environment variables configured in `.env`:
  * `JWT_SECRET_KEY` (Min 64-char hex / 512-bit key)
  * `SES_SMTP_HOST`, `SES_SMTP_PORT`, `SES_SMTP_USERNAME`, `SES_SMTP_PASSWORD`, and `OTP_EMAIL_FROM` (SES SMTP endpoint, dedicated SMTP credentials, and verified sender address)
  * `TWOFACTOR_API_KEY`, `TWOFACTOR_SENDER_ID`, and `TWOFACTOR_OTP_TEMPLATE` (2Factor account credentials and registered HopStay SMS settings)

---

## 4. Business Logic & Rules

### 4.1 Mobile OTP Lifecycle & TRAI DLT Rules
1. **Phone Normalization**: Any entered phone number must pass through `PhoneUtil.formatE164()` before processing.
2. **OTP Generation**: Cryptographically secure 6-digit numeric token (`SecureRandom`) generated and stored only as an HMAC hash in the PostgreSQL challenge record for 300 seconds (5 minutes).
3. **Throttling & Abuse Prevention**:
   * Per-target and per-IP rate limits are enforced from OTP challenge records; resend cooldown is 60 seconds.
   * Verification attempts are counted against each challenge; invalidate the challenge after 5 failures.
4. **2Factor DLT Payload**: SMS uses the configured HopStay sender ID and registered template name. The six-digit code is sent as the `VAR1` template parameter using the 2Factor transactional SMS endpoint.

### 4.2 Refresh Token Rotation & Theft Detection
1. When a client authenticates, a new `token_family_id` (UUID) is created alongside the initial refresh token.
2. When refreshing (`POST /api/v1/auth/refresh`), the supplied refresh token is verified against `auth_refresh_tokens`:
   * If the token is valid, active, and not revoked:
     * Mark current refresh token as `is_used = true`.
     * Issue a new JWT access token (15-min) and a new refresh token (7-day) within the **same** `token_family_id`.
   * **Theft Detection Trigger**: If a token with `is_used = true` is presented again (indicating token compromise or network replay):
     * Flag security alert log: `CRITICAL_AUTH_TOKEN_THEFT_DETECTED`.
     * Execute cascading revocation: `UPDATE auth_refresh_tokens SET is_revoked = TRUE WHERE token_family_id = :familyId`.
     * Invalidate associated Redis session keys.
     * Return HTTP 401 Unauthorized with error code `TOKEN_THEFT_DETECTED`.

### 4.3 In-Process Domain Events
Upon successful registration (either via mobile OTP or email verification), the authentication module publishes:
```java
public record UserRegisteredEvent(
    UUID userId,
    String mobileNumber,
    String email,
    String preferredRole,
    Instant registeredAt
) {}
```
The User module listens asynchronously via `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` to provision initial profile records.

---

## 5. Database Changes

### 5.1 Flyway Migration: `V2__create_auth_tables.sql`

```sql
-- ============================================================================
-- Migration: V2__create_auth_tables.sql
-- Description: Create Identity, Roles, Credentials, and Refresh Token Tables
-- Target Database: PostgreSQL 16 (hopstay_db)
-- Module: auth-module
-- ============================================================================

-- 1. Table: auth_roles
CREATE TABLE auth_roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed System Roles
INSERT INTO auth_roles (name, description) VALUES
('ROLE_GUEST', 'Default traveller role with permissions to search, book stays and vehicles'),
('ROLE_HOST', 'Accommodation provider with listing management and host earnings access'),
('ROLE_VEHICLE_PROVIDER', 'Licensed commercial vehicle rental vendor'),
('ROLE_ADMIN', 'Platform administrator with full governance, kyc approval and ledger oversight')
ON CONFLICT (name) DO NOTHING;

-- 2. Table: auth_users
CREATE TABLE auth_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number VARCHAR(15) UNIQUE,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    is_mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    lock_reason VARCHAR(255),
    failed_login_attempts INT NOT NULL DEFAULT 0,
    last_login_at TIMESTAMPTZ,
    last_login_ip VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT chk_auth_users_identity CHECK (mobile_number IS NOT NULL OR email IS NOT NULL)
);

-- Indexes on auth_users
CREATE INDEX idx_auth_users_mobile ON auth_users (mobile_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_auth_users_email ON auth_users (email) WHERE deleted_at IS NULL;
CREATE INDEX idx_auth_users_active_locked ON auth_users (is_active, is_locked) WHERE deleted_at IS NULL;

-- 3. Table: auth_user_roles (Many-to-Many Bridge)
CREATE TABLE auth_user_roles (
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES auth_roles(id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assigned_by UUID,
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_auth_user_roles_user ON auth_user_roles (user_id);
CREATE INDEX idx_auth_user_roles_role ON auth_user_roles (role_id);

-- 4. Table: auth_refresh_tokens
CREATE TABLE auth_refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    token_family_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE, -- SHA-256 digest of the raw refresh token
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revocation_reason VARCHAR(255),
    user_agent VARCHAR(512),
    ip_address VARCHAR(45),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_refresh_tokens_family ON auth_refresh_tokens (token_family_id);
CREATE INDEX idx_auth_refresh_tokens_hash ON auth_refresh_tokens (token_hash);
CREATE INDEX idx_auth_refresh_tokens_user ON auth_refresh_tokens (user_id, is_revoked, expires_at);

-- 5. Table: auth_otp_logs (Audit Trail for Regulatory & DLT Reconciliation)
CREATE TABLE auth_otp_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number VARCHAR(15) NOT NULL,
    otp_channel VARCHAR(20) NOT NULL DEFAULT 'FAST2SMS_DLT',
    dlt_template_id VARCHAR(50),
    gateway_message_id VARCHAR(100),
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'INITIATED',
    ip_address VARCHAR(45),
    attempt_count INT NOT NULL DEFAULT 0,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMPTZ
);

CREATE INDEX idx_auth_otp_logs_mobile_created ON auth_otp_logs (mobile_number, created_at DESC);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] Implement JPA Entities in `com.hopstay.auth.domain.entity`:
  - `AuthUser.java` (extending `BaseAuditEntity`)
  - `AuthRole.java`
  - `AuthRefreshToken.java`
  - `AuthOtpLog.java`
- [ ] Implement Spring Data Repositories:
  - `AuthUserRepository.java` (`findByMobileNumber`, `findByEmail`, `existsByMobileNumber`)
  - `AuthRefreshTokenRepository.java` (`findByTokenHash`, `revokeByFamilyId`)
  - `AuthOtpLogRepository.java`
- [ ] Implement Redis-backed OTP Service `OtpService.java`:
  - `sendMobileOtp(String mobileNumber, String ipAddress)`
  - `verifyMobileOtp(String mobileNumber, String otpCode)`
  - Redis keys: `otp:verify:{phone}`, `otp:cooldown:{phone}`, `otp:rate:{phone}`, `otp:attempts:{phone}`
- [ ] Implement `Fast2SmsClient.java` using Spring `WebClient`:
  - Non-blocking HTTP POST to Fast2SMS Quick SMS / DLT route.
  - JSON payload formatting with variables, authorization bearer, and error handling.
- [ ] Implement Token Infrastructure:
  - `JwtTokenProvider.java`: Generates 15-min JWT, signs with `HS512`, validates claims, extracts authorities.
  - `RefreshTokenService.java`: Generates 64-char cryptographically random tokens, hashes with SHA-256 before storage, handles family rotation and theft revocation.
- [ ] Configure Spring Security 6 in `SecurityConfig.java`:
  - Enforce `SessionCreationPolicy.STATELESS`.
  - Wire `JwtAuthenticationFilter` before `UsernamePasswordAuthenticationFilter`.
  - Expose `/api/v1/auth/**` as public endpoints.
  - Require `ROLE_HOST` for `/api/v1/host/**`, `ROLE_VEHICLE_PROVIDER` for `/api/v1/provider/**`, `ROLE_ADMIN` for `/api/v1/admin/**`.
- [ ] Implement REST Controllers in `com.hopstay.auth.controller`:
  - `AuthController.java`:
    - `POST /api/v1/auth/otp/send`
    - `POST /api/v1/auth/otp/verify`
    - `POST /api/v1/auth/register` (Email + Password)
    - `POST /api/v1/auth/login` (Email + Password)
    - `POST /api/v1/auth/refresh` (Token exchange)
    - `POST /api/v1/auth/logout` (Revoke token family)
- [ ] Implement Domain Event Publisher:
  - Publish `UserRegisteredEvent` upon first successful mobile or email verification.

---

## 7. Frontend Tasks (Next.js 15 Auth Group)

- [ ] Create route group `frontend/src/app/(auth)/`:
  - `(auth)/login/page.tsx`: Dual-tab login component (Tab 1: Mobile OTP, Tab 2: Email & Password).
  - `(auth)/register/page.tsx`: Role selector onboarding (Guest vs Host vs Vehicle Provider).
  - `(auth)/forgot-password/page.tsx`: Password recovery workflow.
- [ ] Develop interactive UI Components:
  - `OtpInputGroup.tsx`: 6-digit auto-advancing, paste-enabled OTP pin input box.
  - `OtpTimer.tsx`: 60-second countdown timer with "Resend OTP" reactivation.
  - `PhoneInputWithCountry.tsx`: Fixed `+91` prefix with 10-digit validation and format masking.
- [ ] Auth State Management (`zustand` or React Context):
  - Store JWT access token in memory (never in localStorage to prevent XSS).
  - Store refresh token in `HttpOnly`, `SameSite=Strict`, `Secure` cookie.
  - Configure Axios response interceptor for automatic transparent token refresh on HTTP 401.

---

## 8. API Contracts

### 8.1 Send Mobile OTP
* **Method**: `POST`
* **Path**: `/api/v1/auth/otp/send`
* **Access**: Public
* **Request Body**:
```json
{
  "mobileNumber": "+919876543210"
}
```
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Verification OTP sent successfully to +91 98****3210",
  "data": {
    "mobileNumber": "+919876543210",
    "cooldownSeconds": 60,
    "expiresInSeconds": 300
  },
  "timestamp": "2026-11-23T17:35:00Z",
  "correlationId": "b18f4a10-41da-458f-b98a-7848f32145aa"
}
```

### 8.2 Verify Mobile OTP & Authenticate
* **Method**: `POST`
* **Path**: `/api/v1/auth/otp/verify`
* **Access**: Public
* **Request Body**:
```json
{
  "mobileNumber": "+919876543210",
  "otpCode": "749201",
  "preferredRole": "ROLE_GUEST"
}
```
* **Response Status**: `200 OK` (Sets `refreshToken` in `Set-Cookie` header)
```json
{
  "success": true,
  "message": "Authentication successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMmU0NTY3OC1lODliLTEyZDMtYTQ1Ni00MjY2MTQxNzQwMDAiLCJtb2JpbGUiOiIrOTE5ODc2NTQzMjEwIiwicm9sZXMiOlsiUk9MRV9HVUVTVCJdLCJleHAiOjE3MDAwMDA5MDB9...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "12e45678-e89b-12d3-a456-426614174000",
      "mobileNumber": "+919876543210",
      "email": null,
      "roles": ["ROLE_GUEST"],
      "isProfileComplete": false
    }
  },
  "timestamp": "2026-11-23T17:35:30Z",
  "correlationId": "f9a21b8c-52bb-4ef2-921d-7201e51b329c"
}
```

### 8.3 Rotate Refresh Token
* **Method**: `POST`
* **Path**: `/api/v1/auth/refresh`
* **Headers**: Cookie `refreshToken=rt_sec_9f81a7b...` OR JSON body:
```json
{
  "refreshToken": "rt_live_d8192a54b38f498c8e192a83746cba92"
}
```
* **Response Status**: `200 OK`
```json
{
  "success": true,
  "message": "Token renewed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "refreshToken": "rt_live_0281baf893ca716e382910fa83cba410"
  },
  "timestamp": "2026-11-23T17:40:00Z"
}
```

### 8.4 Token Theft Detection Failure
* **Method**: `POST`
* **Path**: `/api/v1/auth/refresh`
* **Response Status**: `401 Unauthorized`
```json
{
  "success": false,
  "errorCode": "TOKEN_THEFT_DETECTED",
  "message": "Security Alert: Revoked or previously consumed refresh token presented. All active sessions for this device family have been terminated.",
  "status": 401,
  "path": "/api/v1/auth/refresh",
  "timestamp": "2026-11-23T17:41:12Z"
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Condition | Error Code |
| :--- | :--- | :--- | :--- |
| `mobileNumber` | Required, Indian E.164 | `^\+91[6-9]\d{9}$` | `INVALID_MOBILE_NUMBER` |
| `otpCode` | Exactly 6 numeric digits | `^\d{6}$` | `INVALID_OTP_FORMAT` |
| `email` | Standard RFC 5322 format | `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` | `INVALID_EMAIL_FORMAT` |
| `password` | Min 8 chars, 1 upper, 1 lower, 1 digit, 1 special | `^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$` | `WEAK_PASSWORD` |
| `refreshToken` | Non-blank string | Length between 32 and 128 characters | `INVALID_REFRESH_TOKEN` |

---

## 10. Security Requirements

1. **Password Hashing**: Passwords stored using `Argon2id` or BCrypt with minimum strength factor 12.
2. **Refresh Token Storage**: Refresh tokens are stored in the database exclusively as SHA-256 hashes (`token_hash = sha256(raw_token)`). Even with read access to `auth_refresh_tokens`, tokens cannot be forged.
3. **Session Cookie Directives**: In web responses, refresh tokens are set via `Set-Cookie` with `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`.
4. **Fast2SMS Secret Sanitization**: The SMS gateway key must never appear in logs or stack traces. Mask in `WebClient` request/response filters.
5. **Brute Force Defense**: Maximum 5 failed login attempts per email/IP per 15 minutes before temporary lock.

---

## 11. Testing Strategy

* **Unit Tests**:
  * `JwtTokenProviderTest`: Verify token generation, expiration enforcement, and signature tamper rejection.
  * `RefreshTokenServiceTest`: Simulate normal rotation and test token family revocation when a reused token is submitted.
  * `PhoneUtilTest`: Assert handling of `+919876543210`, `09876543210`, and `9876543210`.
* **Integration Tests (Testcontainers)**:
  * `AuthControllerIntegrationTest`:
    * Request OTP -> Redis receives key -> Verify OTP with correct code -> Returns JWT and sets Refresh Token.
    * Verify OTP with incorrect code -> Fails -> 3rd failure locks key.
    * Replay used refresh token -> Entire family marked revoked in `auth_refresh_tokens`.
* **Mock Gateway**: Wire `MockWebServer` to simulate Fast2SMS DLT responses (HTTP 200 with `request_id`).

---

## 12. Acceptance Criteria

1. [ ] Flyway migration `V2__create_auth_tables.sql` creates tables and seeds default roles (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_VEHICLE_PROVIDER`, `ROLE_ADMIN`).
2. [ ] Submitting a valid Indian mobile number to `/api/v1/auth/otp/send` generates a 6-digit OTP in Redis with 5-min TTL and triggers DLT SMS.
3. [ ] Resending OTP within 60 seconds returns HTTP 429 with remaining cooldown seconds.
4. [ ] Submitting valid OTP creates a new user (if first time) and returns a 15-minute JWT access token with role claims.
5. [ ] Submitting a valid refresh token generates a new JWT and rotates the refresh token.
6. [ ] Reusing an old refresh token invalidates all tokens in the family and returns HTTP 401 `TOKEN_THEFT_DETECTED`.
7. [ ] `UserRegisteredEvent` is successfully dispatched and caught by downstream listener.

---

## 13. Completion Checklist

- [ ] `V2__create_auth_tables.sql` script written and tested against PostgreSQL 16.
- [ ] JPA entities, repositories, and DTOs compiled in `com.hopstay.auth`.
- [ ] Fast2SMS DLT client implemented and error handled.
- [ ] Redis OTP cooldown and attempt counter operational.
- [ ] JWT provider and rotating refresh token engine verified with automated tests.
- [ ] Spring Security filter chain configured with RBAC.
- [ ] Next.js 15 auth pages and OTP input component verified in browser.
- [ ] Phase 01 reviewed and approved.
