# Phase 0: Project Setup & Infrastructure Documentation

> **TravellGo Modular Monolith**  
> Foundational Maven multi-module architecture, shared kernel, containerized infrastructure, and database bootstrap.

---

## 1. Objective

The primary objective of **Phase 0** is to establish a rock-solid, production-grade foundation for the **TravellGo** modular monolith backend and local development infrastructure. This phase delivers:
- A Maven multi-module repository separating shared kernel utilities (`common`) from the core modular monolith application (`app`).
- Containerized infrastructure definitions via Docker Compose providing PostgreSQL 16 (with PostGIS, pgcrypto, pg_trgm), Redis 7, and MinIO (S3-compatible local object storage).
- Complete common shared abstractions including standardized API envelopes (`ApiResponse<T>`, `PageResponse<T>`), RFC 7807 problem details (`ErrorResponse`), global exception handling, JPA base audit entities with optimistic locking (`BaseAuditEntity`), currency conversion utilities (`MoneyUtil` for paise ↔ INR), and Indian phone validation helpers (`PhoneUtil`).
- Baseline Spring Boot 3.4.x configuration with profiles (`dev`, `prod`), Flyway database migration baseline with required PostgreSQL extensions, permissive security filter chain (to be secured in Phase 1), CORS settings for Next.js 15, SpringDoc OpenAPI (Swagger 3), and Spring Boot Actuator health checks.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
- **Parent Maven Project**: Root `pom.xml` managing Java 21 LTS, Spring Boot 3.4.x BOM, dependencies, compiler plugins, and module definitions (`common`, `app`).
- **Common Module (`com.travellgo.common`)**:
  - `ApiResponse<T>`: Unified API response envelope with timestamp, status, payload, and trace ID.
  - `ErrorResponse`: RFC 7807 compliant problem details structure (type, title, status, detail, instance, errors map).
  - `PageResponse<T>`: Standardized pagination metadata (page number, page size, total elements, total pages, isLast).
  - `BaseAuditEntity`: JPA `@MappedSuperclass` with `id` (UUID generated via `gen_random_uuid()`), `createdAt`, `updatedAt`, and `@Version` for optimistic locking.
  - `GlobalExceptionHandler`: `@RestControllerAdvice` translating validation errors, standard Spring exceptions, and custom business exceptions into `ErrorResponse`.
  - `MoneyUtil`: Paise ↔ Rupee conversion utility (1 INR = 100 paise; format: `₹4,500.00`).
  - `PhoneUtil`: Strict Indian E.164 phone number parser, formatter, and regex validator (`^\+91[6-9]\d{9}$`).
  - Constants: Application-wide constants (regex patterns, date-time formats, header names, Indian state lists).
- **Monolith Application Module (`com.travellgo.app`)**:
  - `TravellgoApplication.java`: Spring Boot main class with `@SpringBootApplication` and `@EnableJpaAuditing`.
  - Spring Boot configurations: `CorsConfig` (allowing `http://localhost:3000`), `SwaggerConfig` (OpenAPI 3.0 specification), `SecurityConfig` (permissive placeholder filter chain), `RedisConfig` (RedisTemplate & CacheManager), `S3ClientConfig` (MinIO/AWS S3 SDK client).
  - Application profiles: `application.yml` (base), `application-dev.yml` (local Docker Compose targets), `application-prod.yml` (environment variable based).
  - Flyway migration script `V1__extensions.sql` enabling `postgis`, `pgcrypto`, and `pg_trgm`.
- **Infrastructure & Environment**:
  - `docker-compose.yml`: PostgreSQL 16 PostGIS (`postgis/postgis:16-3.4`), Redis 7 (`redis:7-alpine`), MinIO (`minio/minio:RELEASE.2024-05-10T01-41-38Z`), and MinIO bucket auto-provisioner.
  - `.env.example`: Comprehensive environment template documenting all database, Redis, S3, JWT, Razorpay, Fast2SMS, and Gemini AI variables.
  - `.gitignore`: Standard Java, Maven, IDE, OS, and Docker ignores.
  - Actuator: Configured `/actuator/health` and `/actuator/info`.

### Out-of-Scope
- Business domain modules (`auth`, `user`, `property`, `search`, `booking`, `payment`, `review`, `notification`, `admin`, `explore`).
- User authentication and JWT filters (deferred to Phase 1).
- Frontend Next.js application development (Next.js project setup and phase-specific pages are tracked starting Phase 1).
- Cloud deployment pipelines and Kubernetes manifests.

---

## 3. Prerequisites (Phase Dependencies)

- **JDK 21 LTS** installed and configured (`JAVA_HOME` pointing to Java 21).
- **Apache Maven 3.9+** installed (`mvn -version`).
- **Docker Engine 24+** and **Docker Compose v2+** installed and running on host machine.
- Local ports `5432` (PostgreSQL), `6379` (Redis), `9000`/`9001` (MinIO API & Console), and `8080` (Backend Spring Boot) available.

---

## 4. Business Logic & Rules

Even at infrastructure and shared kernel setup, strict business rules are enforced across all modular monolith components:

1. **Monolith Boundary Rules**:
   - Single Spring Boot runnable JAR.
   - All modules package under `com.travellgo.<module>`.
   - Common classes must be generic and domain-agnostic. No module-specific business entities or business repositories can reside in `common`.
   - In-memory event dispatching (`ApplicationEventPublisher`) must be utilized for cross-module decoupling instead of external message brokers (no Kafka or RabbitMQ).
2. **Money Precision & Currency**:
   - **Rule**: All monetary values are represented and stored as **paise** (`BIGINT` / `Long`). 1 Indian Rupee (INR) = 100 paise.
   - Example: ₹1,500.00 = `150000` paise. ₹7,500.00 = `750000` paise.
   - Division or floating-point calculations for prices are strictly forbidden in entity representations to avoid IEEE 754 rounding errors.
   - `MoneyUtil.toRupees(Long paise)` returns `BigDecimal` with 2 decimal places.
   - `MoneyUtil.formatINR(Long paise)` outputs formatted Indian currency strings (e.g., `₹1,25,000.00`).
3. **Phone Number Formatting**:
   - **Rule**: All phone numbers must conform strictly to India's E.164 telecommunications standard.
   - Format: `+91` followed by 10 digits starting with `6`, `7`, `8`, or `9` (`^\+91[6-9]\d{9}$`).
   - `PhoneUtil.normalize(String rawPhone)` strips spaces, hyphens, and leading zero, prepending `+91` if a 10-digit valid Indian mobile number is supplied.
4. **Primary Key Strategy**:
   - Every database entity uses a UUID v4 generated via PostgreSQL `gen_random_uuid()` as primary key.
   - Stored as native PostgreSQL `UUID` column type and Java `java.util.UUID`.
5. **Auditing & Optimistic Locking**:
   - Every entity inherits `BaseAuditEntity`:
     - `id`: UUID (Primary Key).
     - `createdAt`: `Instant` / `TIMESTAMPTZ` (non-updatable UTC).
     - `updatedAt`: `Instant` / `TIMESTAMPTZ` (auto-updated UTC).
     - `version`: `Long` annotated with `@Version` for JPA optimistic concurrency control preventing dirty writes.
6. **API Response Standardization**:
   - Success responses wrap payloads in `ApiResponse<T>`:
     ```json
     {
       "success": true,
       "message": "Operation completed successfully",
       "data": { ... },
       "timestamp": "2026-11-20T17:30:00.000Z",
       "traceId": "c0a80101-9345-4e78-98e3-0cfa0b32b910"
     }
     ```
   - Errors follow RFC 7807 Problem Details:
     ```json
     {
       "type": "https://api.travellgo.com/errors/validation-failed",
       "title": "Validation Failed",
       "status": 400,
       "detail": "Invalid fields in request payload",
       "instance": "/api/v1/users",
       "timestamp": "2026-11-20T17:30:00.000Z",
       "errors": {
         "phoneNumber": "Phone number must match Indian E.164 format (+91XXXXXXXXXX)"
       }
     }
     ```

---

## 5. Database Changes (DDL, Flyway migration names, indexes)

### Migration File: `V1__extensions.sql`

```sql
-- ============================================================================
-- Migration: V1__extensions.sql
-- Description: Enable PostgreSQL Extensions for Geo-Spatial, Crypto, and Trigram Search
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Author: TravellGo Core Architecture Team
-- ============================================================================

-- 1. PostGIS Extension: Used for geo-spatial distance, bounding box & location calculations
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. pgcrypto Extension: Used for UUID generation (gen_random_uuid) and AES-256 encryption functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 3. pg_trgm Extension: Used for trigram fuzzy string matching in location & listing autocomplete
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Verify extension registration
DO $$
BEGIN
    RAISE NOTICE 'PostgreSQL Extensions postgis, pgcrypto, and pg_trgm successfully verified.';
END $$;
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Root Project Configuration**:
  - [ ] Create root `pom.xml` with `<packaging>pom</packaging>` and modules `<module>common</module>`, `<module>app</module>`.
  - [ ] Define Spring Boot 3.4.0 as parent / dependency management BOM.
  - [ ] Configure Java compiler plugin for Java 21 LTS (`-parameters` flag enabled).
- [ ] **Common Module (`common`)**:
  - [ ] Create `common/pom.xml` with dependencies: `spring-boot-starter-validation`, `spring-boot-starter-data-jpa`, `jackson-databind`, `lombok`.
  - [ ] Implement `ApiResponse<T>` with builder pattern and static factory methods (`success`, `created`, `empty`).
  - [ ] Implement `ErrorResponse` following RFC 7807 problem details specification.
  - [ ] Implement `PageResponse<T>` supporting Spring Data `Page<T>` mapping.
  - [ ] Implement `BaseAuditEntity` (`@MappedSuperclass`, `@EntityListeners(AuditingEntityListener.class)`).
  - [ ] Implement `GlobalExceptionHandler` with `@ExceptionHandler` for `MethodArgumentNotValidException`, `ConstraintViolationException`, `ResourceNotFoundException`, `BusinessException`, `OptimisticLockException`, and fallback `Exception`.
  - [ ] Implement `MoneyUtil` with `paiseToRupees`, `rupeesToPaise`, and Indian number formatters.
  - [ ] Implement `PhoneUtil` with Indian mobile number regex validation and normalizer.
  - [ ] Implement custom exceptions: `ResourceNotFoundException`, `BadRequestException`, `ConflictException`, `UnauthorizedException`, `ForbiddenException`.
- [ ] **App Module (`app`)**:
  - [ ] Create `app/pom.xml` with dependencies on `common`, `spring-boot-starter-web`, `spring-boot-starter-security`, `spring-boot-starter-data-jpa`, `spring-boot-starter-data-redis`, `spring-boot-starter-actuator`, `springdoc-openapi-starter-webmvc-ui:2.8.0`, `postgresql`, `flyway-core`, `flyway-database-postgresql`, `software.amazon.awssdk:s3:2.29.x`.
  - [ ] Create `TravellgoApplication.java` with `@SpringBootApplication` and `@EnableJpaAuditing`.
  - [ ] Create `db/migration/V1__extensions.sql` under `app/src/main/resources`.
  - [ ] Implement `SecurityConfig.java` permitting `/**` as a placeholder for Phase 0.
  - [ ] Implement `CorsConfig.java` allowing `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` from `http://localhost:3000` with `Allow-Credentials: true`.
  - [ ] Implement `SwaggerConfig.java` configuring OpenAPI metadata, server URLs, and Bearer JWT scheme.
  - [ ] Implement `RedisConfig.java` configuring `RedisTemplate<String, Object>` with Jackson2JsonRedisSerializer.
  - [ ] Implement `S3ClientConfig.java` supporting local MinIO endpoint override when `cloud.aws.s3.endpoint` is present.
- [ ] **Configuration Files**:
  - [ ] Create `application.yml` with base Spring, Flyway, JPA, and Jackson configurations.
  - [ ] Create `application-dev.yml` targeting Docker Compose PostgreSQL (`localhost:5432`), Redis (`localhost:6379`), and MinIO (`http://localhost:9000`).
  - [ ] Create `application-prod.yml` reading environment variables for RDS, ElastiCache, S3, and secrets.
  - [ ] Create `.env.example` documenting all configuration keys.
  - [ ] Create `docker-compose.yml` defining `postgres`, `redis`, `minio`, and `minio-create-buckets`.
  - [ ] Create `.gitignore`.
- [ ] **Verification**:
  - [ ] Execute `docker-compose up -d` and verify all containers become healthy.
  - [ ] Execute `mvn clean install` and verify both `common` and `app` compile without warnings.
  - [ ] Start `TravellgoApplication` and verify Flyway executes `V1__extensions.sql`.
  - [ ] Verify `/actuator/health` returns `{"status":"UP"}`.
  - [ ] Verify `/swagger-ui.html` loads the Swagger documentation portal.

---

## 7. Frontend Tasks (Which pages in the Next.js 15 app)

*Phase 0 is dedicated to backend core and infrastructure bootstrap.*  
The frontend tasks for Phase 0 establish the Next.js 15 repository foundation:
- Initialize Next.js 15 App Router project in `c:\Apoorv_Project_Data\travellgo\frontend` with TypeScript and Tailwind CSS.
- Configure `shadcn/ui` component library with `New York` style and `Slate` base color.
- Configure Axios API client instance with `baseURL: http://localhost:8080/api/v1` and interceptors for JWT injection and standard error unwrapping.
- Configure root layout `app/layout.tsx` with TanStack React Query `QueryClientProvider` and `Toaster`.
- Verification placeholder page at `app/page.tsx` displaying TravellGo system health check indicator.

---

## 8. API Contracts (Endpoints, Request/Response JSON)

Phase 0 provides baseline infrastructure health and documentation endpoints:

### Endpoint 1: Actuator Health Check
- **Route**: `GET /actuator/health`
- **Access**: Public
- **Response `200 OK`**:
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
        "total": 510996848640,
        "free": 321876414464,
        "threshold": 10485760,
        "path": "C:\\Apoorv_Project_Data\\travellgo\\backend",
        "exists": true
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

### Endpoint 2: OpenAPI Documentation
- **Route**: `GET /v3/api-docs`
- **Access**: Public
- **Response `200 OK`**: OpenAPI 3.0.1 specification JSON object containing info, paths, components, and securitySchemes (`bearerAuth`).

---

## 9. Validation Rules (Field Constraints Table)

| Field / Object | Rule / Constraint | Error Message |
|:---|:---|:---|
| Indian Phone Number | `^\+91[6-9]\d{9}$` | "Phone number must be a valid 10-digit Indian mobile number prefixed with +91" |
| Amount in Paise | `> 0` and non-null | "Monetary amount in paise must be a positive integer" |
| Currency Code | Must equal `"INR"` | "Only INR currency is supported" |
| Entity UUID | Valid UUID v4 format | "Identifier must be a valid RFC 4122 UUID" |
| Optimistic Version | Not null on update | "Entity version mismatch detected (concurrent update)" |
| Page Number | `>= 0` (zero-indexed) | "Page index must not be less than zero" |
| Page Size | `1 <= size <= 100` | "Page size must be between 1 and 100" |

---

## 10. Security Requirements

1. **Permissive Phase 0 Filter**:
   - `SecurityConfig` permits all requests (`requestMatchers("/**").permitAll()`) solely during Phase 0 to allow verifying container connectivity, health checks, and Swagger UI.
   - Strict JWT authentication and role-based endpoint lockdown is enacted in Phase 1 (`phase-01-auth-module.md`).
2. **CORS Restrictions**:
   - Allowed Origins: `http://localhost:3000` (Next.js development server).
   - Allowed Methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
   - Allowed Headers: `Authorization`, `Content-Type`, `X-Requested-With`, `Accept`, `Origin`, `Access-Control-Request-Method`, `Access-Control-Request-Headers`.
   - Allow Credentials: `true`.
   - Max Age: `3600` seconds.
3. **Sensitive Variable Safeguards**:
   - Production secrets (`DB_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, `RAZORPAY_KEY_SECRET`, `AWS_SECRET_ACCESS_KEY`) must never be committed to Git.
   - `.env.example` contains placeholder strings only. `.env` is ignored by `.gitignore`.

---

## 11. Testing Strategy

1. **Unit Testing**:
   - `MoneyUtilTest`: Verify rupee-to-paise conversion, paise-to-rupee formatting (`450000L` → `₹4,500.00`), negative handling, and rounding guardrails.
   - `PhoneUtilTest`: Test valid Indian numbers (`+919876543210`, `+917000123456`) and invalid inputs (`0987654321`, `+915123456789`, `+14155552671`).
   - `GlobalExceptionHandlerTest`: Mock controllers to verify RFC 7807 problem details formatting and HTTP status code mappings.
2. **Integration Testing**:
   - Use **Testcontainers** for PostgreSQL 16 PostGIS and Redis 7 in Spring Boot integration tests.
   - Verify Spring Data JPA repository wiring and `@EnableJpaAuditing` auto-populating `createdAt` and `updatedAt`.
   - Verify Flyway auto-migration runs cleanly on container startup.
3. **Smoke Testing**:
   - Execute `docker-compose up -d`.
   - Run `curl -s http://localhost:8080/actuator/health` to confirm system state is `UP`.
   - Check MinIO health at `http://localhost:9000/minio/health/live`.

---

## 12. Acceptance Criteria

1. `docker-compose up -d` successfully starts:
   - PostgreSQL 16 on `localhost:5432` with PostGIS, pgcrypto, and pg_trgm installed.
   - Redis 7 on `localhost:6379`.
   - MinIO S3 on `localhost:9000` (API) and `localhost:9001` (Web Console) with pre-created buckets: `travellgo-property-photos`, `travellgo-kyc-documents`, `travellgo-reviews`.
2. Parent Maven project builds clean with `mvn clean install -DskipTests` producing executable monolith JAR in `app/target/app-0.0.1-SNAPSHOT.jar`.
3. Application starts on port `8080` without errors or missing bean exceptions under the `dev` profile.
4. Flyway executes `V1__extensions.sql` and `flyway_schema_history` table records success.
5. `GET http://localhost:8080/actuator/health` returns HTTP 200 with `{"status":"UP"}`.
6. `GET http://localhost:8080/swagger-ui/index.html` renders interactive Swagger API interface.

---

## 13. Completion Checklist

- [ ] Parent `pom.xml` configured with Spring Boot 3.4.x and Java 21 LTS
- [ ] `common` Maven module created with shared utilities and base classes
- [ ] `app` Maven module created with Spring Boot main entry point
- [ ] `ApiResponse<T>` and `ErrorResponse` (RFC 7807) implemented
- [ ] `BaseAuditEntity` implemented with UUID PK and `@Version`
- [ ] `MoneyUtil` and `PhoneUtil` implemented with thorough unit tests
- [ ] `docker-compose.yml` defined and tested with PostgreSQL PostGIS, Redis 7, MinIO
- [ ] `.env.example` file documented with all configuration variables
- [ ] Flyway script `V1__extensions.sql` tested on PostgreSQL 16
- [ ] Spring Security, CORS, Swagger, and Redis configurations written
- [ ] Spring Boot Actuator health endpoint verified
- [ ] Phase 0 sign-off complete; ready for Phase 1 (Auth Module)
