# Phase 00: Architecture Foundation & Common Kernel

**Status**: `COMPLETED`  
**Phase ID**: `PHASE-00`  
**Target Completion**: Sprint 0 (Foundation)  
**Document Reference**: `PHASE-00-FOUNDATION`  
**Module Scope**: `travellgo-common`, `travellgo-app`, Infrastructure Containers, Database Extensions  

---

## 1. Objective

Establish the production-grade foundational scaffolding for the **Indian Travelgo** modular monolith platform. This includes multi-module Maven build architecture, local containerized infrastructure (PostgreSQL 16 with PostGIS, Redis 7, MinIO S3-compatible object storage), base persistence auditing entity models, unified API response encapsulation, global RFC-7807 problem details error handling, Indian currency (`paise`) and mobile number utilities, Flyway database extension migrations, Spring Boot 3.4.x Actuator health probes, and OpenAPI 3.0 (Swagger UI) documentation.

---

## 2. Scope

### In-Scope
* **Multi-Module Maven Structure**: `backend/pom.xml` (root parent aggregator), `backend/common` (reusable cross-cutting domain kernel), and `backend/app` (monolithic application bootstrapper and domain slice modules).
* **Containerized Infrastructure**: Docker Compose orchestration for:
  * PostgreSQL 16 with PostGIS 3.4 (`postgis/postgis:16-3.4`), `pgcrypto`, and `pg_trgm` extensions enabled.
  * Redis 7 (`redis:7-alpine`) for Redlock distributed locking, rate limiting, and prompt caching.
  * MinIO (`quay.io/minio/minio:latest`) with automated bucket provisioning (`travellgo-property-photos`, `travellgo-kyc-documents`, `travellgo-reviews`).
* **Common Kernel Library (`com.travellgo.common`)**:
  * `BaseAuditEntity`: Mapped superclass with UUID v4 primary keys, UTC timestamp auditing, optimistic locking `@Version`, and soft deletion flags.
  * `ApiResponse<T>` & `PageResponse<T>`: Standardized response envelopes with metadata, timestamp, and trace identifiers.
  * `ErrorResponse` & `GlobalExceptionHandler`: Centralized exception interceptor translating standard and business exceptions into structured error payloads.
  * `MoneyUtil`: Zero-drift monetary engine representing Indian Rupee amounts as `BIGINT` paise with Indian numbering system formatting (Lakhs and Crores: `₹1,25,000.00`).
  * `PhoneUtil`: Strict Indian E.164 phone number normalization and regex validation (`+91[6-9]\d{9}`).
  * `AppConstants`: System-wide constants, regex patterns, headers, and pagination defaults.
* **Database Extension Migration**: Flyway `V1__extensions.sql` enabling `postgis`, `pgcrypto`, and `pg_trgm`.
* **Observability & Documentation**: Spring Boot Actuator endpoints (`/actuator/health`, `/actuator/info`, `/actuator/metrics`) and SpringDoc OpenAPI 3.0 Swagger UI integration (`/swagger-ui.html`, `/v3/api-docs`).

### Out-of-Scope
* Business domain business logic (Auth, User KYC, Listings, Booking, Handover, Ledger, Payments).
* Production Kubernetes Helm charts and CI/CD deployment pipelines (managed in separate DevOps blueprints).
* Third-party SMS gateway credentials (Fast2SMS DLT credentials wired as placeholder environment variables in Phase 00).

---

## 3. Prerequisites

* **Java Development Kit**: Eclipse Temurin OpenJDK 21 LTS installed and set as default `JAVA_HOME`.
* **Build System**: Apache Maven 3.9+ or Maven Wrapper (`mvnw`).
* **Container Runtime**: Docker Desktop 4.28+ with Docker Compose v2 enabled and virtualization active.
* **IDE**: IntelliJ IDEA 2024.x or VS Code with Spring Boot Extension Pack and Lombok annotation processing enabled.

---

## 4. Business Logic & Rules

1. **Currency Representation Standard**:
   * Floating-point types (`float`, `double`) and plain floating `BigDecimal` are strictly prohibited for database monetary persistence to avoid rounding drift.
   * All prices, tariffs, security deposits, discounts, cleaning fees, taxes, and ledger balances MUST be stored as `BIGINT` representing **paise** (1 INR = 100 paise).
   * Display conversions must adhere to the Indian numbering system: ₹1,00,000 is 1 Lakh (stored as `10000000` paise) and ₹1,00,00,000 is 1 Crore (stored as `1000000000` paise).
2. **Indian Phone Number Standard**:
   * All Indian mobile numbers must be stored in standard E.164 format: `+91` country code followed by 10 digits starting with digits 6, 7, 8, or 9 (`^\+91[6-9]\d{9}$`).
   * Leading zeroes (e.g., `09876543210`) or local 10-digit formats (e.g., `9876543210`) must be sanitized and normalized upon ingress.
3. **Auditing & Entity Lifecycle**:
   * Every database entity MUST inherit from `BaseAuditEntity` unless explicitly designed as an immutable append-only ledger entry.
   * Primary keys are generated using UUID v4 (`UUID` type in Java, native `UUID` in PostgreSQL).
   * Soft deletes are tracked using `deleted_at` (`TIMESTAMPTZ`); active records have `deleted_at IS NULL`.
   * Optimistic concurrency control is enforced on mutable tables via `@Version Long version`.
4. **Unified API Envelope**:
   * All HTTP 2xx successful responses must be wrapped in `ApiResponse<T>` with `success: true`, ISO-8601 UTC timestamp, and correlation ID.
   * All HTTP 4xx/5xx failure responses must be wrapped in `ErrorResponse` containing a machine-readable `errorCode`, human-readable `message`, request `path`, and contextual field validation errors.

---

## 5. Database Changes

### 5.1 Flyway Migration: `V1__extensions.sql`

```sql
-- ============================================================================
-- Migration: V1__extensions.sql
-- Description: Enable PostgreSQL Extensions for Geo-Spatial, Crypto, and Trigram Search
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Author: TravellGo Core Architecture Team
-- ============================================================================

-- 1. PostGIS Extension: Geospatial calculations (ST_DWithin, ST_Distance, ST_MakePoint)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. pgcrypto Extension: UUID generation and cryptographic functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 3. pg_trgm Extension: Trigram fuzzy string matching for autocomplete and discovery
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Verify extension installation
DO $$
BEGIN
    RAISE NOTICE 'PostGIS version: %', PostGIS_Full_Version();
END $$;
```

---

## 6. Backend Tasks (Implementation Checklist)

- [x] Configure root parent `pom.xml` with Spring Boot 3.4.x dependency management, Java 21 compiler target, and module declarations (`common`, `app`).
- [x] Create `backend/common` module with dependencies:
  - Spring Boot Starter Validation
  - Spring Boot Starter Data JPA
  - Lombok
  - Jackson Databind
  - Commons Lang3
- [x] Create `backend/app` module with dependencies:
  - Spring Boot Starter Web
  - Spring Boot Starter Data JPA
  - Spring Boot Starter Data Redis
  - Spring Boot Starter Security
  - Spring Boot Starter Actuator
  - Spring Boot Starter WebClient
  - Flyway Core & Flyway Database PostgreSQL
  - PostgreSQL Driver (`org.postgresql:postgresql`)
  - Hibernate Spatial (`org.hibernate.orm:hibernate-spatial`)
  - SpringDoc OpenAPI UI (`org.springdoc:springdoc-openapi-starter-webmvc-ui:2.8.0`)
  - AWS Java SDK v2 S3 (`software.amazon.awssdk:s3:2.29.15`)
  - Redisson Spring Boot Starter (`org.redisson:redisson-spring-boot-starter:3.38.0`)
- [x] Implement common entities and DTOs in `com.travellgo.common`:
  - `BaseAuditEntity.java` with `@MappedSuperclass`, `@Id UUID id`, `@CreatedDate`, `@LastModifiedDate`, `@Version Long version`, and `Boolean isDeleted`.
  - `ApiResponse.java` and `ApiResponse.ApiResponseBuilder`.
  - `ErrorResponse.java` with field-level error detail maps.
  - `PageResponse.java` with page number, page size, total elements, total pages, and content list.
- [x] Implement utility classes in `com.travellgo.common.util`:
  - `MoneyUtil.java` (`toPaise`, `toRupees`, `formatInr`, `calculatePercentagePaise`).
  - `PhoneUtil.java` (`formatE164`, `isValidIndianMobile`, `maskPhoneNumber`).
- [x] Implement `GlobalExceptionHandler.java` handling:
  - `MethodArgumentNotValidException` (HTTP 400 with field validation errors)
  - `ConstraintViolationException` (HTTP 400)
  - `ResourceNotFoundException` (HTTP 404)
  - `ConflictException` (HTTP 409)
  - `UnauthorizedException` (HTTP 401)
  - `ForbiddenException` (HTTP 403)
  - `BusinessException` (HTTP 422 Unprocessable Entity)
  - Generic `Exception.class` (HTTP 500 Internal Server Error)
- [x] Configure `docker-compose.yml` with health checks and MinIO initialization script.
- [x] Create configuration classes in `com.travellgo.config`:
  - `CorsConfig.java` (allowed origins, headers, credentials).
  - `RedisConfig.java` (Jackson2JsonRedisSerializer, connection factory).
  - `SwaggerConfig.java` (OpenAPI metadata, Bearer token security scheme).
  - `S3ClientConfig.java` (AWS S3 Client pointing to MinIO endpoint in dev).
  - `SecurityConfig.java` (Permit all `/actuator/**`, `/swagger-ui/**`, `/v3/api-docs/**`).
- [x] Configure `application.yml`, `application-dev.yml`, and `application-prod.yml`.
- [x] Verify multi-module Maven build with `mvn clean compile` and `mvn test`.

---

## 7. Frontend Tasks (Next.js 15 Foundations)

- [ ] Initialize Next.js 15 project with TypeScript, Tailwind CSS, and App Router inside `frontend/`.
- [ ] Configure directory route groups:
  - `frontend/src/app/(auth)/`
  - `frontend/src/app/(guest)/`
  - `frontend/src/app/(host)/`
  - `frontend/src/app/(provider)/`
  - `frontend/src/app/(admin)/`
- [ ] Implement typed API client wrapper (`frontend/src/lib/api-client.ts`) with Axios or Fetch, handling standard `ApiResponse<T>` and `ErrorResponse`.
- [ ] Implement Indian currency formatter utility in TypeScript (`formatInr(paise: number): string`).
- [ ] Implement Indian phone number validator utility in TypeScript (`isValidIndianPhone(phone: string): boolean`).
- [ ] Configure Tailwind theme with Indian Travelgo brand colors (Emerald green `#059669`, Warm Amber `#D97706`, Slate `#0F172A`).
- [ ] Set up Shadcn UI component library primitives (Button, Input, Dialog, Dropdown, Card, Toast).

---

## 8. API Contracts

### 8.1 Health Probe Endpoint
* **Method**: `GET`
* **Path**: `/actuator/health`
* **Response Status**: `200 OK`
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "PostgreSQL",
        "validationQuery": "isValid()"
      }
    },
    "diskSpace": {
      "status": "UP",
      "details": {
        "total": 512000000000,
        "free": 320000000000,
        "threshold": 10485760
      }
    },
    "ping": {
      "status": "UP"
    },
    "redis": {
      "status": "UP",
      "details": {
        "version": "7.2.4"
      }
    }
  }
}
```

### 8.2 Standard Success Response Format (`ApiResponse<T>`)
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    "systemName": "Indian Travelgo Core",
    "version": "1.0.0-SNAPSHOT",
    "activeProfile": "dev"
  },
  "timestamp": "2026-11-23T17:30:00Z",
  "correlationId": "c4b8e21a-4d2b-426b-80df-8e0b2e8f192b"
}
```

### 8.3 Standard Error Response Format (`ErrorResponse`)
```json
{
  "success": false,
  "errorCode": "INVALID_PHONE_NUMBER",
  "message": "The provided mobile number is not a valid Indian 10-digit mobile number.",
  "status": 400,
  "path": "/api/v1/auth/otp/send",
  "timestamp": "2026-11-23T17:30:01Z",
  "errors": {
    "mobileNumber": "Mobile number must be in E.164 format matching +91[6-9]XXXXXXXXX"
  }
}
```

---

## 9. Validation Rules

| Field / Object | Rule / Constraint | Regular Expression / Criteria | Error Code |
| :--- | :--- | :--- | :--- |
| `id` (Entity PK) | Not null, valid UUID v4 | `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$` | `INVALID_UUID` |
| `mobileNumber` | Valid Indian E.164 | `^\+91[6-9]\d{9}$` (e.g. `+919876543210`) | `INVALID_PHONE_NUMBER` |
| `amountPaise` | Non-negative integer | `>= 0`, stored as `Long` / `BIGINT` | `INVALID_CURRENCY_AMOUNT` |
| `page` | 0-indexed integer | `>= 0` | `INVALID_PAGE_NUMBER` |
| `size` | Positive integer | `1 <= size <= 100` (Default: 20) | `INVALID_PAGE_SIZE` |

---

## 10. Security Requirements

1. **CORS Configuration**: Restrict allowed origins to local Next.js client (`http://localhost:3000`) and production domain (`https://travellgo.in`, `https://*.travellgo.in`). Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
2. **Database Credentials**: PostgreSQL username and password must never be committed into source control; use environment variables `POSTGRES_USER` and `POSTGRES_PASSWORD` with default fallback to dev profile.
3. **Public Actuator Endpoints**: In production profiles, `/actuator/env`, `/actuator/beans`, and `/actuator/configprops` must be masked or blocked. Only `/actuator/health` and `/actuator/info` are public.
4. **Header Hardening**: Enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains`.

---

## 11. Testing Strategy

* **Unit Testing (`backend/common`)**:
  * `MoneyUtilTest`: Validate paise to rupee formatting, Lakh/Crore conversions, and percentage splits (e.g., ₹1,25,000.00 is `12500000` paise).
  * `PhoneUtilTest`: Verify 10-digit valid numbers, 11-digit leading zero sanitization, non-Indian number rejections, and Aadhaar-style phone masking (`+91 98****3210`).
* **Integration Testing (`backend/app`)**:
  * `TravellgoApplicationTests`: Verify Spring context loads cleanly with PostgreSQL and Redis containers.
  * Flyway Migration Verification: Ensure `V1__extensions.sql` executes without error on clean PostgreSQL 16 container.
* **Actuator Probes**: Perform smoke test against `http://localhost:8080/actuator/health`.

---

## 12. Acceptance Criteria

1. [x] Running `docker compose up -d` boots PostgreSQL 16 with PostGIS 3.4, Redis 7, and MinIO S3 without error.
2. [x] Running `mvn clean compile` succeeds across both `common` and `app` modules.
3. [x] Flyway automatically executes `V1__extensions.sql`, creating `postgis`, `pgcrypto`, and `pg_trgm` extensions in `travellgo_db`.
4. [x] Accessing `http://localhost:8080/swagger-ui.html` opens the interactive OpenAPI documentation page.
5. [x] Accessing `http://localhost:8080/actuator/health` returns HTTP 200 with status `UP` and database/redis connectivity confirmed.
6. [x] MinIO bucket initialization container automatically verifies or creates `travellgo-property-photos`, `travellgo-kyc-documents`, and `travellgo-reviews` buckets.

---

## 13. Completion Checklist

- [x] Maven multi-module parent and submodules configured.
- [x] Docker Compose file created and verified.
- [x] `V1__extensions.sql` tested on PostgreSQL 16.
- [x] `com.travellgo.common` core classes authored, compiled, and packaged.
- [x] Spring Boot 3.4.x configuration files (`application.yml`, `application-dev.yml`) created.
- [x] Global exception handling and validation pipeline operational.
- [x] Actuator and Swagger UI tested and verified accessible.
- [x] Phase 00 signed off and marked **COMPLETED**.
