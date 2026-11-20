# Phase 1: Auth Module Documentation

> **TravellGo Modular Monolith**  
> User authentication, Indian mobile OTP verification, JWT token lifecycle, Spring Security 6 lockdown, and in-process registration event publishing.

---

## 1. Objective

The primary objective of **Phase 1** is to engineer the core identity and security layer for **TravellGo**. As an Indian accommodation and travel marketplace, TravellGo supports both password-based authentication and mobile OTP (SMS-based) passwordless login. This module handles:
- Secure user registration and login supporting both email/password and Indian mobile OTP verification.
- Enterprise-grade JWT token infrastructure: short-lived access tokens (15-minute TTL) with claims (`sub`, `role`, `email`, `phone`) and long-lived rotating refresh tokens (7-day TTL) stored hashed with automatic token theft detection.
- SMS OTP verification engine generating cryptographically secure 6-digit OTPs, SHA-256 hashed in PostgreSQL and rate-limited via Redis.
- Spring Security 6 filter chain lockdown with custom `JwtAuthenticationFilter`, making `/api/v1/auth/**` the only public auth surface while securing all internal monolith APIs.
- Cross-module decoupling via in-process Spring `ApplicationEventPublisher`: publishing `UserRegisteredEvent` upon registration to trigger automatic user profile creation in the `user` module and welcome SMS in the `notification` module without HTTP or message queues.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
- **Identity & Roles**: User roles (`GUEST`, `HOST`, `ADMIN`) modeled via PostgreSQL `auth_user_role` enum and Spring Security `GrantedAuthority`.
- **Database Schema**: Flyway migration `V2__create_auth_tables.sql` defining `auth_users`, `auth_refresh_tokens`, and `auth_otp_verifications`.
- **Authentication Flows**:
  - Email/Password and Mobile/Password registration and login.
  - Indian mobile OTP generation, SMS dispatch integration (Fast2SMS DLT simulated/real), and OTP verification.
  - Passwordless login via verified mobile OTP.
- **JWT & Session Security**:
  - HMAC-SHA256 (HS256) JWT access token issuance and signature verification.
  - Refresh token rotation (RTR) on `/api/v1/auth/token/refresh`.
  - Token reuse/theft detection (revoking all active refresh tokens for the user if a previously invalidated refresh token is presented).
  - Explicit logout invalidating the active refresh token.
- **Spring In-Process Events**:
  - `UserRegisteredEvent` published inside the local transaction.
- **Spring Security 6 Configuration**:
  - Stateless session management (`SessionCreationPolicy.STATELESS`).
  - Custom `JwtAuthenticationFilter` verifying tokens from the `Authorization: Bearer <token>` header.
  - Custom `CustomUserDetailsService` resolving principals from `auth_users`.
  - `AuthenticationEntryPoint` returning RFC 7807 compliant 401 Unauthorized JSON.
  - `AccessDeniedHandler` returning RFC 7807 compliant 403 Forbidden JSON.

### Out-of-Scope
- User profile data editing (managed in Phase 2: User Module).
- Host KYC verification (managed in Phase 2: User Module).
- Social login (OAuth2 Google/Apple) — deferred to future phase.
- Distributed message brokers (Kafka/RabbitMQ) — strictly prohibited by the modular monolith architecture.

---

## 3. Prerequisites (Phase Dependencies)

- **Phase 0 Completed**: Root Maven build functioning, `common` module accessible, Docker Compose running PostgreSQL 16 PostGIS, Redis 7, and Flyway baseline `V1__extensions.sql` applied.
- Redis 7 instance active on port `6379` for OTP rate limiting.
- Environment variables populated in `.env`: `JWT_SECRET` (minimum 256 bits / 32 chars), `JWT_ACCESS_EXPIRATION_MS=900000` (15 mins), `JWT_REFRESH_EXPIRATION_MS=604800000` (7 days), and `FAST2SMS_API_KEY`.

---

## 4. Business Logic & Rules

### 4.1. Indian Mobile Phone Rules
- Every user must supply a valid Indian mobile number formatted in E.164: `^\+91[6-9]\d{9}$`.
- Numbers starting with 0-5 are strictly rejected (TRAI mobile numbering plan compliance).
- The phone number is the primary unique identifier in the marketplace.

### 4.2. Password Policy
- Passwords must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one numeric digit.
- Encrypted using **BCrypt** with work factor (strength) **12**.
- Password hash can be `NULL` for pure OTP-only users who never set a password.

### 4.3. OTP Engine & Rate Limiting
- **Generation**: 6-digit numeric string generated using `java.security.SecureRandom` (range: `100000` to `999999`).
- **Storage**: The plain OTP is never stored in plaintext. It is hashed using **SHA-256** before saving to `auth_otp_verifications`.
- **TTL**: OTP expires in **5 minutes** (300 seconds).
- **Attempts**: Maximum **3 failed verification attempts** per OTP record. Upon 3 failed attempts, the OTP record is invalidated (`is_used = true`).
- **Redis Rate Limiting**:
  - Key format: `rate_limit:otp:send:<phone_number>`
  - Maximum **5 OTP requests per phone number per hour**. Exceeding returns `429 Too Many Requests`.
  - Cooldown: Must wait 60 seconds between consecutive OTP requests for the same number.

### 4.4. JWT & Refresh Token Lifecycle
- **Access Token**:
  - Expiry: 15 minutes (`900` seconds).
  - Claims:
    - `sub`: User ID (`UUID`)
    - `email`: User email (or null)
    - `phone`: User phone number (`+91XXXXXXXXXX`)
    - `role`: User role (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_ADMIN`)
    - `iat`: Issued at timestamp
    - `exp`: Expiration timestamp
- **Refresh Token**:
  - Expiry: 7 days (`604,800` seconds).
  - Format: High-entropy UUID v4 string issued to the client.
  - Database Storage: `auth_refresh_tokens` stores `SHA-256(refreshToken)` to protect against database leak compromise.
- **Refresh Token Rotation (RTR)**:
  - When the client calls `/api/v1/auth/token/refresh`, the presented refresh token is verified and immediately marked `is_revoked = true`.
  - A brand new refresh token and access token pair are returned to the client.
- **Token Theft Detection**:
  - If a refresh token is presented that is already marked `is_revoked = true`, an anomaly is flagged.
  - **Action**: Immediately revoke **ALL** refresh tokens for that user ID. Force full re-authentication across all sessions.

### 4.5. In-Process Event Publishing (Monolith Pattern)
Upon successful registration, `AuthService` publishes `UserRegisteredEvent` using Spring's `ApplicationEventPublisher`:
```java
public record UserRegisteredEvent(
    UUID userId,
    String phoneNumber,
    String email,
    String role,
    Instant registeredAt
) {}
```
- The `user` module listens via `@EventListener` (or `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`) to create the initial `user_profiles` row.
- The `notification` module listens to trigger the welcome SMS notification via Fast2SMS DLT template.
- Zero network hops, zero Kafka broker overhead.

---

## 5. Database Changes (DDL, Flyway migration names, indexes)

### Migration File: `V2__create_auth_tables.sql`

```sql
-- ============================================================================
-- Migration: V2__create_auth_tables.sql
-- Description: Create Auth Module Tables, Enums, and Indexes
-- Module: auth (com.travellgo.auth)
-- ============================================================================

-- 1. Create User Role Enum
CREATE TYPE auth_user_role AS ENUM ('GUEST', 'HOST', 'ADMIN');

-- 2. Create Users Table
CREATE TABLE auth_users (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number    VARCHAR(15)     UNIQUE NOT NULL,
    email           VARCHAR(255)    UNIQUE,
    password_hash   VARCHAR(255),
    role            auth_user_role  NOT NULL DEFAULT 'GUEST',
    is_verified     BOOLEAN         NOT NULL DEFAULT false,
    is_active       BOOLEAN         NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Indian phone number validation
    CONSTRAINT chk_auth_users_phone
        CHECK (phone_number ~ '^\+91[6-9]\d{9}$'),

    -- Email must be lowercase if present
    CONSTRAINT chk_auth_users_email_lower
        CHECK (email IS NULL OR email = LOWER(email))
);

COMMENT ON TABLE auth_users IS 'Central identity table — one row per registered user in TravellGo';
COMMENT ON COLUMN auth_users.phone_number IS 'E.164 format: +919876543210';
COMMENT ON COLUMN auth_users.password_hash IS 'BCrypt 12 hash. NULL for OTP-only registered users';
COMMENT ON COLUMN auth_users.is_verified IS 'True once mobile number verified via OTP';
COMMENT ON COLUMN auth_users.is_active IS 'False if user account suspended or deactivated';

-- 3. Create Refresh Tokens Table
CREATE TABLE auth_refresh_tokens (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID            NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255)    NOT NULL,
    device_info     VARCHAR(255),
    expires_at      TIMESTAMPTZ     NOT NULL,
    is_revoked      BOOLEAN         NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_refresh_tokens_expiry
        CHECK (expires_at > created_at)
);

COMMENT ON TABLE auth_refresh_tokens IS 'Hashed refresh tokens — one per device session for JWT rotation';
COMMENT ON COLUMN auth_refresh_tokens.token_hash IS 'SHA-256 hash of the UUID refresh token';
COMMENT ON COLUMN auth_refresh_tokens.device_info IS 'User-Agent or device identifier for session identification';

-- 4. Create OTP Verifications Table
CREATE TABLE auth_otp_verifications (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number    VARCHAR(15)     NOT NULL,
    otp_hash        VARCHAR(255)    NOT NULL,
    expires_at      TIMESTAMPTZ     NOT NULL,
    is_used         BOOLEAN         NOT NULL DEFAULT false,
    attempt_count   INT             NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_otp_phone
        CHECK (phone_number ~ '^\+91[6-9]\d{9}$'),

    CONSTRAINT chk_auth_otp_max_attempts
        CHECK (attempt_count <= 5)
);

COMMENT ON TABLE auth_otp_verifications IS 'OTP records with brute-force protection (max 3 attempts enforced in app, 5 at DB)';
COMMENT ON COLUMN auth_otp_verifications.otp_hash IS 'SHA-256 hash of the 6-digit OTP';

-- ============================================================================
-- Indexes for Auth Module
-- ============================================================================

-- Fast lookup by phone number for login & OTP verification
CREATE INDEX idx_auth_users_phone
    ON auth_users (phone_number);

-- Fast lookup by email for email login
CREATE INDEX idx_auth_users_email
    ON auth_users (email)
    WHERE email IS NOT NULL;

-- Fast token hash lookup during refresh rotation
CREATE INDEX idx_auth_refresh_tokens_lookup
    ON auth_refresh_tokens (token_hash)
    WHERE is_revoked = false;

-- Cleanup query for expired refresh tokens
CREATE INDEX idx_auth_refresh_tokens_cleanup
    ON auth_refresh_tokens (expires_at)
    WHERE is_revoked = true OR expires_at < NOW();

-- Active OTP verification lookup by phone number
CREATE INDEX idx_auth_otp_lookup
    ON auth_otp_verifications (phone_number, created_at DESC)
    WHERE is_used = false;
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Repositories**:
  - [ ] Create `AuthUserRole` enum (`GUEST`, `HOST`, `ADMIN`).
  - [ ] Create `User` entity mapped to `auth_users` extending `BaseAuditEntity`.
  - [ ] Create `RefreshToken` entity mapped to `auth_refresh_tokens`.
  - [ ] Create `OtpVerification` entity mapped to `auth_otp_verifications`.
  - [ ] Create `UserRepository` with methods `findByPhoneNumber`, `findByEmail`, `existsByPhoneNumber`, `existsByEmail`.
  - [ ] Create `RefreshTokenRepository` with `findByTokenHash`, `revokeAllByUserId`.
  - [ ] Create `OtpVerificationRepository` with `findLatestActiveByPhoneNumber`.
- [ ] **Security & JWT Components**:
  - [ ] Implement `JwtTokenProvider` generating HS256 tokens, extracting claims, and validating signatures.
  - [ ] Implement `JwtAuthenticationFilter` extending `OncePerRequestFilter`.
  - [ ] Implement `SecurityUser` implementing Spring Security `UserDetails`.
  - [ ] Implement `CustomUserDetailsService` loading user by UUID or Phone.
  - [ ] Implement `RestAuthenticationEntryPoint` and `RestAccessDeniedHandler` rendering `ErrorResponse`.
  - [ ] Configure `SecurityFilterChain` in `SecurityConfig.java`:
    - Permit `/api/v1/auth/**`, `/swagger-ui/**`, `/v3/api-docs/**`, `/actuator/**`.
    - Authenticate all other endpoints (`/api/v1/**`).
- [ ] **Service Layer**:
  - [ ] Implement `AuthService` handling `register`, `loginWithPassword`, `loginWithOtp`, `refreshToken`, `logout`, and `getCurrentUser`.
  - [ ] Implement `OtpService` handling `generateOtp`, SHA-256 hashing, Fast2SMS SMS client call, Redis rate limiter (5/hr), and verification logic with attempt counter.
  - [ ] Define `UserRegisteredEvent` and inject `ApplicationEventPublisher` in `AuthService`.
- [ ] **Controller Layer**:
  - [ ] Implement `AuthController` with endpoints:
    - `POST /api/v1/auth/register`
    - `POST /api/v1/auth/login`
    - `POST /api/v1/auth/otp/send`
    - `POST /api/v1/auth/otp/verify`
    - `POST /api/v1/auth/token/refresh`
    - `POST /api/v1/auth/logout`
    - `GET /api/v1/auth/me`
- [ ] **Flyway**:
  - [ ] Create and verify `V2__create_auth_tables.sql` runs cleanly against PostgreSQL.

---

## 7. Frontend Tasks (Which pages in the Next.js 15 app)

The frontend integrates the auth endpoints across dedicated route groups:
1. `/(guest)/(auth)/login/page.tsx`:
   - Tabbed login interface: "Login with OTP" (Default) and "Login with Password".
   - Phone input with country code fixed to `+91`.
   - 6-digit OTP input using shadcn `InputOTP` component with 60-second countdown timer and "Resend OTP" button.
2. `/(guest)/(auth)/register/page.tsx`:
   - Multi-step registration form: Full name, Phone number, Email (optional), Password, Role selection (`GUEST` or `HOST`).
   - OTP modal verification triggered upon phone entry.
3. `/(guest)/(auth)/forgot-password/page.tsx`:
   - Password reset initiation via OTP verification followed by new password entry.
4. **State Management & Interceptors**:
   - Create `useAuthStore` using Zustand: stores user state, accessToken in memory, and isAuthenticated flag.
   - Configure Axios response interceptor for automatic `401 Unauthorized` handling: queues requests, hits `/api/v1/auth/token/refresh`, updates access token, and retries original requests seamlessly.

---

## 8. API Contracts (Endpoints, Request/Response JSON)

### Endpoint 1: User Registration
- **Route**: `POST /api/v1/auth/register`
- **Access**: Public
- **Request Body**:
```json
{
  "phoneNumber": "+919876543210",
  "email": "aarav.sharma@example.in",
  "password": "Password@123",
  "role": "GUEST"
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "User registered successfully. Please verify mobile OTP.",
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "phoneNumber": "+919876543210",
    "email": "aarav.sharma@example.in",
    "role": "GUEST",
    "isVerified": false,
    "createdAt": "2026-11-20T17:45:00Z"
  },
  "timestamp": "2026-11-20T17:45:00.120Z",
  "traceId": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d"
}
```

### Endpoint 2: User Login (Password)
- **Route**: `POST /api/v1/auth/login`
- **Access**: Public
- **Request Body**:
```json
{
  "identifier": "+919876543210",
  "password": "Password@123",
  "deviceInfo": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Authentication successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjFkZWI0ZC0zYjdkLTRiYWQtOWJkZC0yYjBkN2IzZGNiNmQiLCJyb2xlIjoiUk9MRV9HVUVTVCIsImVtYWlsIjoiYWFyYXYuc2hhcm1hQGV4YW1wbGUuaW4iLCJwaG9uZSI6Iis5MTk4NzY1NDMyMTAiLCJpYXQiOjE3OTUyNzk5MDAsImV4cCI6MTc5NTI4MDgwMH0.zH5lKj8Q1M9X",
    "refreshToken": "4d1b8e4e-0c7f-4f2b-8a3d-9e1b2c3d4e5f",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "phoneNumber": "+919876543210",
      "email": "aarav.sharma@example.in",
      "role": "GUEST",
      "isVerified": true
    }
  },
  "timestamp": "2026-11-20T17:46:00.000Z",
  "traceId": "b1c2d3e4-f5a6-7b8c-9d0e-1f2a3b4c5d6e"
}
```

### Endpoint 3: Send Mobile OTP
- **Route**: `POST /api/v1/auth/otp/send`
- **Access**: Public
- **Request Body**:
```json
{
  "phoneNumber": "+919876543210",
  "purpose": "LOGIN"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "OTP sent successfully via SMS to +919876543210",
  "data": {
    "phoneNumber": "+919876543210",
    "expiresInSeconds": 300,
    "cooldownSeconds": 60
  },
  "timestamp": "2026-11-20T17:47:00.000Z",
  "traceId": "c2d3e4f5-a6b7-8c9d-0e1f-2a3b4c5d6e7f"
}
```

### Endpoint 4: Verify Mobile OTP
- **Route**: `POST /api/v1/auth/otp/verify`
- **Access**: Public
- **Request Body**:
```json
{
  "phoneNumber": "+919876543210",
  "otp": "482910",
  "deviceInfo": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Mobile number verified successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "8f7e6d5c-4b3a-210f-9e8d-7c6b5a4f3e2d",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "phoneNumber": "+919876543210",
      "email": "aarav.sharma@example.in",
      "role": "GUEST",
      "isVerified": true
    }
  },
  "timestamp": "2026-11-20T17:48:00.000Z",
  "traceId": "d3e4f5a6-b7c8-9d0e-1f2a-3b4c5d6e7f8a"
}
```

### Endpoint 5: Refresh JWT Token (Rotation)
- **Route**: `POST /api/v1/auth/token/refresh`
- **Access**: Public
- **Request Body**:
```json
{
  "refreshToken": "8f7e6d5c-4b3a-210f-9e8d-7c6b5a4f3e2d"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Tokens refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
    "tokenType": "Bearer",
    "expiresIn": 900
  },
  "timestamp": "2026-11-20T17:49:00.000Z",
  "traceId": "e4f5a6b7-c8d9-0e1f-2a3b-4c5d6e7f8a9b"
}
```

### Endpoint 6: User Logout
- **Route**: `POST /api/v1/auth/logout`
- **Access**: Authenticated (`Bearer <access_token>`)
- **Request Body**:
```json
{
  "refreshToken": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Logged out successfully. Session invalidated.",
  "data": null,
  "timestamp": "2026-11-20T17:50:00.000Z",
  "traceId": "f5a6b7c8-d9e0-1f2a-3b4c-5d6e7f8a9b0c"
}
```

### Endpoint 7: Get Current User Profile (`/me`)
- **Route**: `GET /api/v1/auth/me`
- **Access**: Authenticated (`Bearer <access_token>`)
- **Response `200 OK`**:
```json
{
  "success": true,
  "message": "Authenticated user details retrieved",
  "data": {
    "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "phoneNumber": "+919876543210",
    "email": "aarav.sharma@example.in",
    "role": "GUEST",
    "isVerified": true,
    "isActive": true,
    "createdAt": "2026-11-20T17:45:00Z"
  },
  "timestamp": "2026-11-20T17:51:00.000Z",
  "traceId": "a6b7c8d9-e0f1-2a3b-4c5d-6e7f8a9b0c1d"
}
```

---

## 9. Validation Rules (Field Constraints Table)

| Field | Type | Validation Rule | Error Message |
|:---|:---|:---|:---|
| `phoneNumber` | String | `^\+91[6-9]\d{9}$` | "Phone number must be a valid 10-digit Indian mobile number prefixed with +91" |
| `email` | String | Valid RFC 5322 email, converted to lowercase | "Email address must be a valid email format" |
| `password` | String | Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number | "Password must be at least 8 characters and contain uppercase, lowercase, and a digit" |
| `role` | Enum | Must be one of `GUEST`, `HOST` | "Role must be either GUEST or HOST" |
| `otp` | String | Exact 6 digits: `^\d{6}$` | "OTP must be a 6-digit numeric code" |
| `refreshToken` | String | Valid UUID string format | "Invalid refresh token format" |
| `deviceInfo` | String | Max 255 chars | "Device info must not exceed 255 characters" |

---

## 10. Security Requirements

1. **Spring Security Configuration**:
   - CSRF disabled (stateless JWT architecture).
   - Session creation policy set to `STATELESS`.
   - Public paths: `/api/v1/auth/**`, `/actuator/health`, `/swagger-ui/**`, `/v3/api-docs/**`.
   - Private paths: All other endpoints require authenticated JWT.
2. **Brute Force & Rate Limiting**:
   - Maximum 5 OTP generations per phone number per hour enforced via Redis counter.
   - Maximum 3 incorrect OTP entries before OTP is permanently revoked.
3. **Token Revocation & Anti-Replay**:
   - Refresh token rotation ensures tokens cannot be reused.
   - If a revoked token is re-submitted, all active refresh tokens for the owning user are immediately marked `is_revoked = true` to protect against token hijacking.
4. **Credential Storage**:
   - User passwords hashed via BCrypt (factor 12).
   - OTP stored strictly as SHA-256 hash.
   - Refresh tokens stored strictly as SHA-256 hash.

---

## 11. Testing Strategy

1. **Unit Tests (JUnit 5 & Mockito)**:
   - `AuthServiceTest`: Test user registration uniqueness, password encryption, OTP generation, token refresh rotation, and token theft revocation triggers.
   - `OtpServiceTest`: Test rate limiter expiration, attempt counting, and SHA-256 hash matching.
   - `JwtTokenProviderTest`: Validate token generation, expiration parsing, claim extraction, and signature tamper rejection.
2. **Integration Tests (`@SpringBootTest`)**:
   - Spin up **Testcontainers** for PostgreSQL and Redis.
   - Execute full registration -> OTP send -> OTP verify -> token refresh -> logout lifecycle.
   - Simulate concurrent refresh requests to verify race-condition handling on token rotation.
   - Verify `UserRegisteredEvent` is received by Mockito `@RecordApplicationEvents` listener.

---

## 12. Acceptance Criteria

1. Flyway migration `V2__create_auth_tables.sql` executes without error creating `auth_users`, `auth_refresh_tokens`, and `auth_otp_verifications`.
2. Valid Indian mobile numbers (`+919876543210`) register successfully; numbers starting with 0-5 or international codes fail validation with HTTP 400.
3. OTP is delivered, hashes into `auth_otp_verifications`, expires in 5 minutes, and revokes after 3 failed attempts.
4. Redis rate-limits OTP generation to 5 per hour per phone number.
5. Successful login issues an HS256 access token (valid for 15 minutes) and a rotating refresh token (valid for 7 days).
6. Presenting a revoked refresh token triggers theft detection and invalidates all existing sessions for that user.
7. Accessing private endpoints (`/api/v1/auth/me`) without `Bearer <token>` yields HTTP 401 with RFC 7807 `ErrorResponse`.
8. `UserRegisteredEvent` publishes synchronously upon registration and logs confirmation.

---

## 13. Completion Checklist

- [ ] `V2__create_auth_tables.sql` created and verified
- [ ] JPA entities `User`, `RefreshToken`, `OtpVerification` created
- [ ] `JwtTokenProvider` and `JwtAuthenticationFilter` implemented
- [ ] `SecurityConfig` updated to enforce lockdown on all non-auth endpoints
- [ ] `OtpService` implemented with Redis rate-limiting and Fast2SMS integration
- [ ] `AuthService` implemented with all 7 auth flows and token rotation
- [ ] `UserRegisteredEvent` created and published
- [ ] `AuthController` implemented with all 7 REST endpoints
- [ ] Unit and integration test suite passing with Testcontainers
- [ ] Swagger documentation verified for all auth endpoints
- [ ] Phase 1 sign-off complete; ready for Phase 2 (User & KYC Module)
