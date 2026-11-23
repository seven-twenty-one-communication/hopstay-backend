# Indian Travelgo — Engineering Coding Standards & Architecture Guidelines
**Platform Tagline**: Stay. Explore. Ride. Discover. All in One Place.  
**Version**: 1.0.0  
**Stack**: Java 21 LTS + Spring Boot 3.4.x | PostgreSQL 16 + PostGIS | Next.js 15 App Router | Redis 7  

---

## 1. Backend Architecture: Java 21 LTS & Spring Boot 3.4.x

### 1.1 Virtual Threads Configuration
All blocking I/O (JDBC, Redis, WebClient, S3) MUST run on Java 21 Virtual Threads.
In `application.yml`:
```yaml
spring:
  threads:
    virtual:
      enabled: true
```
> [!CAUTION]
> **Thread-Pinning Rules**: Never execute `synchronized` blocks around blocking network or database I/O, as this pins the underlying OS carrier thread. Use `java.util.concurrent.locks.ReentrantLock` instead.

### 1.2 Java Records for DTOs & Events
All request DTOs, response DTOs, and domain event payloads MUST be implemented as immutable Java `record` types:
```java
public record CreatePropertyDraftRequest(
    @NotNull(message = "Stay type is mandatory")
    StayType stayType,

    @NotBlank(message = "Property title is mandatory")
    @Size(min = 5, max = 150)
    String title,

    @NotNull(message = "Base price per night is required")
    @Positive(message = "Price must be positive")
    Long basePricePerNightPaise,

    @Valid
    @NotNull(message = "Address details are required")
    AddressDto address
) {}
```

### 1.3 Pattern Matching & Sealed Domain Hierarchies
Domain events and command results MUST utilize sealed interfaces with pattern matching:
```java
public sealed interface BookingResult 
    permits BookingResult.Success, BookingResult.DatesUnavailable, BookingResult.PaymentFailed {

    record Success(UUID bookingId, Long totalAmountPaise, Instant confirmedAt) implements BookingResult {}
    record DatesUnavailable(UUID propertyId, List<LocalDate> unavailableDates) implements BookingResult {}
    record PaymentFailed(String reasonCode, String failureMessage) implements BookingResult {}
}

// Handling in Service / Controller
public ResponseEntity<?> handleBookingResult(BookingResult result) {
    return switch (result) {
        case BookingResult.Success s -> 
            ResponseEntity.ok(ApiResponse.success("Booking confirmed", s));
        case BookingResult.DatesUnavailable u -> 
            ResponseEntity.status(HttpStatus.CONFLICT).body(ApiResponse.error("Dates locked", u));
        case BookingResult.PaymentFailed f -> 
            ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(ApiResponse.error(f.failureMessage(), f));
    };
}
```

---

## 2. Package Structure & Modular Monolith Isolation

### 2.1 Package Convention
Strict domain partitioning is enforced under `com.travellgo`:
```
com.travellgo
├── core/                       # Shared kernel (BaseAuditEntity, ApiResponse, Common Enums)
│   ├── config/
│   ├── exception/
│   └── validation/             # Custom Jakarta validators
├── auth/                       # Module: Authentication & Session
│   ├── domain/
│   ├── repository/
│   ├── service/
│   └── web/
├── user/                       # Module: User Profiles & KYC
├── location/                   # Module: Zero-Cost Location Engine
├── property/                   # Module: Accommodation Marketplace
├── vehicle/                    # Module: Commercial Vehicle Rentals
├── booking/                    # Module: Unified Bookings & State Machine
├── payment/                    # Module: Razorpay & Double-Entry Ledger
├── askme/                      # Module: AI Travel Assistant
└── admin/                      # Module: Backoffice Auditing & Ops
```

### 2.2 In-Process Communication Rules
1. **Synchronous Reads**: Service A may inject Service B's read-only interface directly within the monolith (no HTTP overhead).
2. **Cross-Domain State Mutations**: MUST be decoupled via Spring `ApplicationEventPublisher` and consumed with `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`.
3. **Circular Dependencies**: Strictly prohibited. ArchUnit tests will fail the build if circular package dependencies are detected.

---

## 3. Entity Guidelines & Base Audit Entity

### 3.1 BaseAuditEntity Definition
All JPA entities MUST inherit from `BaseAuditEntity`:
```java
package com.travellgo.core.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "is_deleted", nullable = false)
    private Boolean isDeleted = false;
}
```

### 3.2 DTO Mapping with MapStruct
No entity may be returned directly from `@RestController` endpoints. Use MapStruct:
```java
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface PropertyMapper {
    PropertyDto toDto(PropertyEntity entity);
    PropertyEntity toEntity(CreatePropertyDraftRequest request);
}
```

---

## 4. Custom Jakarta Bean Validators for Indian Context

### 4.1 `@ValidIndianPhone`
Validates standard 10-digit Indian mobile numbers prefixed with optional `+91` or `0`, starting with 6, 7, 8, or 9:
```java
package com.travellgo.core.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;
import java.util.regex.Pattern;

@Documented
@Constraint(validatedBy = ValidIndianPhone.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidIndianPhone {
    String message() default "Invalid Indian phone number. Must match +91[6-9]XXXXXXXXX";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidIndianPhone, String> {
        private static final Pattern PHONE_PATTERN = 
            Pattern.compile("^(?:\\+91|91|0)?[6-9]\\d{9}$");

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value != null && PHONE_PATTERN.matcher(value.trim()).matches();
        }
    }
}
```

### 4.2 `@ValidPanNumber`
Validates Indian Income Tax Permanent Account Number (PAN): 5 letters, 4 digits, 1 letter:
```java
package com.travellgo.core.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;
import java.util.regex.Pattern;

@Documented
@Constraint(validatedBy = ValidPanNumber.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPanNumber {
    String message() default "Invalid PAN format. Must be 5 uppercase letters, 4 digits, and 1 letter (e.g. ABCDE1234F)";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidPanNumber, String> {
        private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{5}[0-9]{4}[A-Z]{1}$");

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value != null && PAN_PATTERN.matcher(value.trim().toUpperCase()).matches();
        }
    }
}
```

### 4.3 `@ValidAadhaarNumber` (with Verhoeff Algorithm & UIDAI Masking Rule)
```java
package com.travellgo.core.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = ValidAadhaarNumber.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidAadhaarNumber {
    String message() default "Invalid 12-digit Aadhaar number checksum";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidAadhaarNumber, String> {
        // Verhoeff multiplication & permutation tables
        private static final int[][] D = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}, {1, 2, 3, 4, 0, 6, 7, 8, 9, 5},
            {2, 3, 4, 0, 1, 7, 8, 9, 5, 6}, {3, 4, 0, 1, 2, 8, 9, 5, 6, 7},
            {4, 0, 1, 2, 3, 9, 5, 6, 7, 8}, {5, 9, 8, 7, 6, 0, 4, 3, 2, 1},
            {6, 5, 9, 8, 7, 1, 0, 4, 3, 2}, {7, 6, 5, 9, 8, 2, 1, 0, 4, 3},
            {8, 7, 6, 5, 9, 3, 2, 1, 0, 4}, {9, 8, 7, 6, 5, 4, 3, 2, 1, 0}
        };
        private static final int[][] P = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}, {1, 5, 7, 6, 2, 8, 3, 0, 9, 4},
            {5, 8, 0, 3, 7, 9, 6, 1, 4, 2}, {8, 9, 1, 6, 0, 4, 3, 5, 2, 7},
            {9, 4, 5, 3, 1, 2, 6, 8, 7, 0}, {4, 2, 8, 6, 5, 7, 3, 9, 0, 1},
            {2, 7, 9, 3, 8, 0, 6, 4, 1, 5}, {7, 0, 4, 6, 9, 1, 3, 2, 5, 8}
        };

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            if (value == null || !value.matches("^[2-9]{1}[0-9]{11}$")) {
                return false;
            }
            int c = 0;
            int[] myArray = new int[value.length()];
            for (int i = 0; i < value.length(); i++) {
                myArray[i] = Character.getNumericValue(value.charAt(i));
            }
            for (int i = 0; i < myArray.length; i++) {
                c = D[c][P[(i % 8)][myArray[myArray.length - i - 1]]];
            }
            return c == 0;
        }
    }
}
```
> [!CAUTION]
> **UIDAI Aadhaar Storage Compliance**: The plain 12-digit Aadhaar number MUST NEVER be stored in plain text in the database. Masking format `XXXXXXXX1234` is mandatory in persistence (`user_aadhaar_masked`), and the raw copy is purged immediately after KYC verification.

### 4.4 `@ValidIfscCode`
Validates Reserve Bank of India IFSC codes (4 letters, 0, 6 alphanumeric characters):
```java
package com.travellgo.core.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;
import java.util.regex.Pattern;

@Documented
@Constraint(validatedBy = ValidIfscCode.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidIfscCode {
    String message() default "Invalid Bank IFSC code (e.g. HDFC0001234)";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidIfscCode, String> {
        private static final Pattern IFSC_PATTERN = Pattern.compile("^[A-Z]{4}0[A-Z0-9]{6}$");

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value != null && IFSC_PATTERN.matcher(value.trim().toUpperCase()).matches();
        }
    }
}
```

### 4.5 `@ValidGstin`
Validates 15-character GST Identification Number:
```java
package com.travellgo.core.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;
import java.util.regex.Pattern;

@Documented
@Constraint(validatedBy = ValidGstin.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidGstin {
    String message() default "Invalid GSTIN format (e.g. 29AAAAA0000A1Z5)";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidGstin, String> {
        private static final Pattern GSTIN_PATTERN = 
            Pattern.compile("^\\d{2}[A-Z]{5}\\d{4}[A-Z]{1}[A-Z\\d]{1}[Z]{1}[A-Z\\d]{1}$");

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value != null && GSTIN_PATTERN.matcher(value.trim().toUpperCase()).matches();
        }
    }
}
```

---

## 5. Frontend Architecture: Next.js 15 App Router

### 5.1 Route Groups by Domain Role
All frontend routes reside in a single Next.js 15 application utilizing role-based Route Groups:
- `app/(auth)/login/page.tsx`: Phone OTP MSG91 authentication.
- `app/(guest)/destinations/[slug]/page.tsx`: Destination explorer & stay discovery.
- `app/(guest)/vehicles/search/page.tsx`: Commercial vehicle rentals search.
- `app/(host)/dashboard/properties/new/page.tsx`: Multi-step host listing creation.
- `app/(provider)/fleet/handover/[bookingId]/page.tsx`: Provider mobile 4-photo handover tool.
- `app/(admin)/verifications/permits/page.tsx`: Admin commercial permit verification.

### 5.2 Server Components (RSC) vs Client Components
1. **Default to Server Components**: All destination guides, public listing details, and static marketing content MUST be Server Components (`async function Page()`) to guarantee zero client JS bundle bloat and sub-second TTFB.
2. **Explicit Client Components**: Add `'use client'` only where interactive DOM manipulation or React hooks are required (e.g., photo inspection uploads, OTP input fields, interactive maps).

### 5.3 TanStack Query v5 & Zustand Conventions
- **TanStack Query v5**: Used for all server-side asynchronous data fetching and cache invalidation. Default `staleTime: 5 * 60 * 1000` (5 minutes).
- **Zustand**: Used exclusively for transient client-side state:
  - `useBookingSessionStore`: Active dates, guest count, and selected add-ons.
  - `useVehicleInspectionStore`: Handover 4-photo staging and odometer state.

### 5.4 UI Component Standards
- Styling MUST utilize **Tailwind CSS 3.4+** combined with **shadcn/ui** (accessible Radix UI primitives).
- Form management MUST use **React Hook Form** paired with **Zod** schemas matching backend validation rules.

---

## 6. Database & SQL Conventions

### 6.1 Table Naming & Prefix Standardization
All tables MUST have their module abbreviation prefix:
- `auth_` (e.g., `auth_users`, `auth_refresh_tokens`, `auth_otp_sessions`)
- `user_` (e.g., `user_profiles`, `user_host_profiles`, `user_bank_accounts`)
- `loc_` (e.g., `loc_cities`, `loc_destinations`, `loc_attractions`)
- `prop_` (e.g., `prop_properties`, `prop_photos`, `prop_seasonal_prices`)
- `veh_` (e.g., `veh_vehicles`, `veh_documents`, `veh_pickup_hubs`, `veh_inspections`)
- `book_` (e.g., `book_reservations`, `book_date_locks`)
- `pay_` (e.g., `pay_orders`, `pay_ledger_entries`, `pay_refunds`)
- `askme_` (e.g., `askme_conversations`, `askme_prompt_cache`)
- `admin_` (e.g., `admin_audits`, `admin_platform_settings`)

### 6.2 Financial Currency Standard: Paise as BIGINT
- Column type for all monetary figures MUST be `BIGINT`.
- Example column names: `base_price_paise`, `deposit_paise`, `gst_cgst_paise`, `payout_paise`.
- Represent ₹1.00 as `100`.

### 6.3 Flyway Migration Versioning
- File path: `src/main/resources/db/migration/`
- Naming format: `V{Year}{Month}{Day}{Hour}{Minute}__{description}.sql`  
  Example: `V202611231800__create_vehicle_rental_tables.sql`
- All migrations must be idempotent, repeatable in staging, and tested against clean PostgreSQL 16 instances.
