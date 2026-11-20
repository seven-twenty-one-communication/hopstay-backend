# TravellGo — Coding Standards

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Applies To:** All backend (Java/Spring Boot), frontend (TypeScript/Next.js), and database (PostgreSQL) code

---

## 1. Java / Spring Boot Conventions

### 1.1 Package Structure

Every module follows the same internal package layout:

```
com.travellgo.{module}/
├── controller/       # REST controllers — request handling only
├── service/          # Business logic — interfaces + implementations
├── repository/       # Spring Data JPA repositories
├── entity/           # JPA entities mapped to database tables
├── dto/              # Request and Response DTOs
├── event/            # Spring Application Events (published + consumed)
├── config/           # Module-specific configuration beans
└── exception/        # Module-specific exception classes
```

**Example for the Booking module:**

```
com.travellgo.booking/
├── controller/
│   └── BookingController.java
├── service/
│   ├── BookingService.java           # Interface
│   └── BookingServiceImpl.java       # Implementation
├── repository/
│   └── BookingRepository.java
├── entity/
│   ├── Booking.java
│   └── BookingStatus.java            # Enum
├── dto/
│   ├── CreateBookingRequest.java
│   ├── BookingResponse.java
│   └── BookingListResponse.java
├── event/
│   ├── BookingConfirmedEvent.java
│   └── BookingCancelledEvent.java
├── config/
│   └── BookingConfig.java
└── exception/
    ├── BookingNotFoundException.java
    └── BookingConflictException.java
```

### 1.2 Base Audit Entity

All JPA entities extend a shared `BaseAuditEntity`:

```java
// common module: com.travellgo.common.entity.BaseAuditEntity

@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
```

### 1.3 DTO Pattern

- **Separate Request and Response DTOs** — never expose entities directly
- **Request DTOs**: Immutable Java records with Jakarta Bean Validation annotations
- **Response DTOs**: Immutable Java records with display-formatted fields
- **Mapping**: Use MapStruct for entity ↔ DTO conversion

```java
// Request DTO
public record CreateBookingRequest(
    @NotNull UUID propertyId,
    @NotNull @Future LocalDate checkInDate,
    @NotNull @Future LocalDate checkOutDate,
    @Min(1) @Max(20) int guestCount,
    @Size(max = 500) String specialRequests
) {}

// Response DTO
public record BookingResponse(
    UUID bookingId,
    UUID propertyId,
    String propertyName,
    LocalDate checkInDate,
    LocalDate checkOutDate,
    int guestCount,
    long totalAmountPaise,          // 750000
    String totalAmountDisplay,       // "₹7,500.00"
    String status,                   // "CONFIRMED"
    Instant createdAt
) {}
```

### 1.4 Service Layer

- **Always define an interface** + implementation class
- **All business logic lives here** — controllers are thin, repositories are thin
- **Use `@Transactional`** at the service layer, never at the controller
- **Inter-module calls**: Inject another module's service **interface** directly

```java
// Interface
public interface BookingService {
    BookingResponse createBooking(UUID guestId, CreateBookingRequest request);
    BookingResponse getBooking(UUID bookingId);
    Page<BookingResponse> getGuestBookings(UUID guestId, Pageable pageable);
    BookingResponse cancelBooking(UUID bookingId, UUID guestId);
}

// Implementation
@Service
@RequiredArgsConstructor
@Slf4j
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final PropertyService propertyService;    // ← Direct injection of Property module's service
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public BookingResponse createBooking(UUID guestId, CreateBookingRequest request) {
        // 1. Validate property exists and is available (direct method call)
        PropertyResponse property = propertyService.getProperty(request.propertyId());

        // 2. Business logic...
        Booking booking = new Booking();
        // ...

        // 3. Save
        booking = bookingRepository.save(booking);

        // 4. Publish event for async side effects
        eventPublisher.publishEvent(new BookingConfirmedEvent(booking.getId()));

        log.info("Booking created: bookingId={}, propertyId={}, guestId={}",
                booking.getId(), request.propertyId(), guestId);

        return bookingMapper.toResponse(booking);
    }
}
```

> [!IMPORTANT]
> **Inter-module communication is always via direct Java method calls** (synchronous) or **Spring Application Events** (asynchronous). Never use HTTP calls, REST templates, or Feign clients between modules — they all run in the same JVM.

### 1.5 Controller Layer

- Annotate with `@RestController` and `@RequestMapping("/api/v1/{module-resource}")`
- Return `ResponseEntity<ApiResponse<T>>` for all endpoints
- Keep controllers **thin** — delegate to services immediately
- Use `@PreAuthorize` for role-based access control

```java
@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings", description = "Booking management APIs")
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @PreAuthorize("hasRole('GUEST')")
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateBookingRequest request) {

        BookingResponse booking = bookingService.createBooking(principal.getId(), request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(booking, "Booking created successfully"));
    }

    @GetMapping("/{bookingId}")
    @PreAuthorize("hasAnyRole('GUEST', 'HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<BookingResponse>> getBooking(
            @PathVariable UUID bookingId) {

        BookingResponse booking = bookingService.getBooking(bookingId);
        return ResponseEntity.ok(ApiResponse.success(booking));
    }
}
```

### 1.6 Standard API Response Wrapper

```java
// common module: com.travellgo.common.dto.ApiResponse

public record ApiResponse<T>(
    boolean success,
    T data,
    String message,
    Instant timestamp
) {
    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(true, data, null, Instant.now());
    }

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>(true, data, message, Instant.now());
    }

    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, null, message, Instant.now());
    }
}
```

### 1.7 Exception Handling

- Global `@ControllerAdvice` returning RFC 7807 `ProblemDetail`
- Module-specific exceptions extend a common `TravellGoException`

```java
@ControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Resource Not Found");
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        problem.setTitle("Validation Failed");

        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                errors.put(error.getField(), error.getDefaultMessage()));

        problem.setProperty("errors", errors);
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(BusinessRuleException.class)
    public ProblemDetail handleBusinessRule(BusinessRuleException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage());
        problem.setTitle("Business Rule Violation");
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }
}
```

### 1.8 Validation

- Use Jakarta Bean Validation on **Request DTOs only**
- Create custom validators for Indian-specific formats

```java
// Custom PAN validator
@Target({ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = PanValidator.class)
public @interface ValidPan {
    String message() default "Invalid PAN number. Format: ABCDE1234F (4th char must be 'P' for individuals)";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

public class PanValidator implements ConstraintValidator<ValidPan, String> {
    private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{5}[0-9]{4}[A-Z]{1}$");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null) return true; // Let @NotNull handle nullability
        return PAN_PATTERN.matcher(value).matches() && value.charAt(3) == 'P';
    }
}

// Custom Indian Phone validator
@Target({ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = IndianPhoneValidator.class)
public @interface ValidIndianPhone {
    String message() default "Invalid Indian phone number. Format: +91XXXXXXXXXX";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

public class IndianPhoneValidator implements ConstraintValidator<ValidIndianPhone, String> {
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+91[6-9]\\d{9}$");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null) return true;
        return PHONE_PATTERN.matcher(value).matches();
    }
}
```

### 1.9 Spring Application Events

- Use `@TransactionalEventListener` for async side effects that should execute **after the transaction commits**
- Use `@EventListener` for synchronous in-transaction processing

```java
// Event definition
public record BookingConfirmedEvent(
    UUID bookingId,
    UUID guestId,
    UUID hostId,
    UUID propertyId,
    String propertyName,
    String guestName,
    String guestPhone,          // "+919876543210"
    String hostPhone,           // "+919123456789"
    LocalDate checkInDate,
    LocalDate checkOutDate,
    long totalAmountPaise       // 1250000 (₹12,500.00)
) {}

// Publishing (in Booking module)
eventPublisher.publishEvent(new BookingConfirmedEvent(
    booking.getId(),
    booking.getGuestId(),
    booking.getHostId(),
    booking.getPropertyId(),
    "Lakeside Haveli, Udaipur",
    "Priya Sharma",
    "+919876543210",
    "+919123456789",
    LocalDate.of(2026, 12, 25),
    LocalDate.of(2026, 12, 28),
    1250000L
));

// Consuming (in Notification module)
@Component
@RequiredArgsConstructor
@Slf4j
public class BookingNotificationListener {

    private final NotificationService notificationService;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    public void onBookingConfirmed(BookingConfirmedEvent event) {
        log.info("Sending booking confirmation notifications: bookingId={}", event.bookingId());

        // Send SMS to guest
        notificationService.sendSms(event.guestPhone(),
            "Your booking at " + event.propertyName() + " is confirmed! "
            + "Check-in: " + event.checkInDate() + ". Booking ID: " + event.bookingId());

        // Send SMS to host
        notificationService.sendSms(event.hostPhone(),
            "New booking received from " + event.guestName()
            + " for " + event.checkInDate() + " to " + event.checkOutDate());

        // Send email to guest
        notificationService.sendBookingConfirmationEmail(event);
    }
}
```

### 1.10 Logging

- **SLF4J** with Logback, structured JSON output in production
- Always include **correlationId** via MDC for request tracing
- Log at appropriate levels: ERROR for failures, WARN for recoverable issues, INFO for business events, DEBUG for development

```java
// MDC filter for correlation ID
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationIdFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                     HttpServletResponse response,
                                     FilterChain filterChain) throws ServletException, IOException {
        String correlationId = Optional.ofNullable(request.getHeader("X-Correlation-Id"))
                .orElse(UUID.randomUUID().toString());

        MDC.put("correlationId", correlationId);
        response.setHeader("X-Correlation-Id", correlationId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove("correlationId");
        }
    }
}

// Usage in service classes
@Slf4j
@Service
public class PaymentServiceImpl implements PaymentService {

    @Override
    public PaymentOrderResponse createPaymentOrder(UUID bookingId, long amountPaise) {
        log.info("Creating payment order: bookingId={}, amountPaise={}", bookingId, amountPaise);
        // ... business logic
        log.info("Payment order created: orderId={}, razorpayOrderId={}",
                order.getId(), order.getRazorpayOrderId());
    }
}
```

---

## 2. TypeScript / Next.js 15 Conventions

### 2.1 Directory Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── (guest)/                    # Guest route group
│   │   │   ├── page.tsx                # Home page (search)
│   │   │   ├── properties/
│   │   │   │   ├── [id]/page.tsx       # Property detail
│   │   │   │   └── page.tsx            # Search results
│   │   │   ├── bookings/
│   │   │   │   └── page.tsx            # My bookings
│   │   │   └── explore/
│   │   │       └── page.tsx            # Nearby attractions & rentals
│   │   ├── (host)/
│   │   │   ├── dashboard/page.tsx      # Host dashboard
│   │   │   ├── listings/
│   │   │   │   ├── new/page.tsx        # Create listing wizard
│   │   │   │   └── [id]/edit/page.tsx  # Edit listing
│   │   │   ├── reservations/page.tsx   # Manage reservations
│   │   │   └── earnings/page.tsx       # Earnings & payouts
│   │   ├── (admin)/
│   │   │   ├── dashboard/page.tsx      # Admin dashboard
│   │   │   ├── kyc/page.tsx            # KYC approval queue
│   │   │   ├── listings/page.tsx       # Listing moderation
│   │   │   └── finance/page.tsx        # Financial reports
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── layout.tsx                  # Root layout
│   │   └── not-found.tsx
│   ├── components/
│   │   ├── ui/                         # shadcn/ui components
│   │   ├── shared/                     # Shared components (Navbar, Footer, etc.)
│   │   ├── property/                   # Property-specific components
│   │   ├── booking/                    # Booking-specific components
│   │   └── map/                        # Leaflet map components
│   ├── lib/
│   │   ├── api/                        # API client + endpoint functions
│   │   │   ├── client.ts               # Axios instance with JWT interceptor
│   │   │   ├── auth.ts                 # Auth API functions
│   │   │   ├── properties.ts           # Property API functions
│   │   │   └── bookings.ts             # Booking API functions
│   │   ├── validations/                # Zod schemas
│   │   │   ├── auth.schema.ts
│   │   │   ├── property.schema.ts
│   │   │   └── booking.schema.ts
│   │   └── utils/                      # Utility functions
│   │       ├── format.ts               # formatCurrency, formatDate, formatPhone
│   │       └── constants.ts            # App-wide constants
│   ├── hooks/                          # Custom React hooks
│   │   ├── use-auth.ts
│   │   ├── use-properties.ts
│   │   └── use-bookings.ts
│   ├── stores/                         # Zustand stores
│   │   ├── auth-store.ts
│   │   ├── search-store.ts
│   │   └── ui-store.ts
│   ├── types/                          # TypeScript types
│   │   ├── auth.types.ts
│   │   ├── property.types.ts
│   │   └── booking.types.ts
│   └── middleware.ts                   # Role-based route protection
├── public/
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

### 2.2 Middleware for Role-Based Routing

```typescript
// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  sub: string;
  role: 'GUEST' | 'HOST' | 'ADMIN';
  exp: number;
}

const roleRouteMap: Record<string, string[]> = {
  GUEST: ['/(guest)'],
  HOST: ['/(host)', '/(guest)'],
  ADMIN: ['/(admin)', '/(guest)', '/(host)'],
};

export function middleware(request: NextRequest) {
  const token = request.cookies.get('accessToken')?.value;
  const { pathname } = request.nextUrl;

  // Public routes — no auth required
  if (pathname.startsWith('/(auth)') || pathname === '/') {
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const decoded = jwtDecode<JwtPayload>(token);

    // Check token expiry
    if (decoded.exp * 1000 < Date.now()) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Check role access
    const allowedRoutes = roleRouteMap[decoded.role] || [];
    const hasAccess = allowedRoutes.some((route) => pathname.startsWith(route));

    if (!hasAccess) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

### 2.3 API Client with JWT Interceptor

```typescript
// src/lib/api/client.ts
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth-store';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Request interceptor — attach JWT
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — auto-refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
          { refreshToken }
        );
        useAuthStore.getState().setTokens(data.data.accessToken, data.data.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return apiClient(originalRequest);
      } catch {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### 2.4 TanStack Query Hooks

```typescript
// src/hooks/use-properties.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getProperties, getProperty, createProperty } from '@/lib/api/properties';
import type { SearchFilters, CreatePropertyRequest } from '@/types/property.types';

export function useProperties(filters: SearchFilters) {
  return useQuery({
    queryKey: ['properties', filters],
    queryFn: () => getProperties(filters),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useProperty(id: string) {
  return useQuery({
    queryKey: ['property', id],
    queryFn: () => getProperty(id),
    enabled: !!id,
  });
}

export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePropertyRequest) => createProperty(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}
```

### 2.5 Zod Validation Schemas

```typescript
// src/lib/validations/auth.schema.ts
import { z } from 'zod';

export const indianPhoneSchema = z
  .string()
  .regex(/^\+91[6-9]\d{9}$/, 'Invalid Indian phone number. Format: +91XXXXXXXXXX');

export const panSchema = z
  .string()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN. Format: ABCDE1234F')
  .refine((val) => val[3] === 'P', 'PAN 4th character must be P for individuals');

export const loginSchema = z.object({
  phone: indianPhoneSchema,
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  phone: indianPhoneSchema,
});
```

### 2.6 Utility Functions

```typescript
// src/lib/utils/format.ts

/**
 * Format paise amount to Indian Rupee display string.
 * @example formatCurrency(750000) → "₹7,500.00"
 * @example formatCurrency(1250050) → "₹12,500.50"
 */
export function formatCurrency(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Format phone number for display.
 * @example formatPhone("+919876543210") → "+91 98765 43210"
 */
export function formatPhone(phone: string): string {
  if (!phone.startsWith('+91') || phone.length !== 13) return phone;
  return `+91 ${phone.slice(3, 8)} ${phone.slice(8)}`;
}

/**
 * Mask Aadhaar number to show only last 4 digits.
 * @example maskAadhaar("123456789012") → "XXXX XXXX 9012"
 */
export function maskAadhaar(aadhaar: string): string {
  return `XXXX XXXX ${aadhaar.slice(-4)}`;
}
```

### 2.7 Zustand Store Pattern

```typescript
// src/stores/auth-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: { id: string; name: string; role: 'GUEST' | 'HOST' | 'ADMIN' } | null;
  setTokens: (access: string, refresh: string) => void;
  setUser: (user: AuthState['user']) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setTokens: (access, refresh) =>
        set({ accessToken: access, refreshToken: refresh }),
      setUser: (user) => set({ user }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'travellgo-auth' }
  )
);
```

---

## 3. SQL / Database Conventions

### 3.1 Table Naming

| Module | Table Prefix | Example Tables |
|:---|:---|:---|
| Auth | `auth_` | `auth_users`, `auth_refresh_tokens` |
| User | `user_` | `user_profiles`, `user_kyc_documents`, `user_payout_accounts` |
| Property | `prop_` | `prop_properties`, `prop_photos`, `prop_amenities`, `prop_seasonal_prices` |
| Search | `search_` | `search_locations`, `search_autocomplete_cache` |
| Booking | `book_` | `book_bookings`, `book_cancellation_policies` |
| Payment | `pay_` | `pay_payment_orders`, `pay_payouts`, `pay_ledger_entries`, `pay_invoices` |
| Review | `review_` | `review_reviews`, `review_rating_aggregates` |
| Notification | `notif_` | `notif_notifications`, `notif_sms_logs`, `notif_email_logs` |
| Admin | `admin_` | `admin_moderation_logs`, `admin_audit_trails` |
| Explore | `explore_` | `explore_attractions`, `explore_vehicle_rentals`, `explore_ai_queries` |

### 3.2 Column Conventions

```sql
-- Primary key: UUID with auto-generation
id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

-- Money: BIGINT in paise (₹1 = 100 paise)
base_price_paise BIGINT NOT NULL,          -- e.g., 750000 = ₹7,500.00
gst_amount_paise BIGINT NOT NULL DEFAULT 0,
total_amount_paise BIGINT NOT NULL,

-- Timestamps: TIMESTAMPTZ in UTC
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
check_in_at TIMESTAMPTZ,
check_out_at TIMESTAMPTZ,

-- Phone: E.164 format
phone VARCHAR(15) NOT NULL,                -- e.g., '+919876543210'

-- Enums: PostgreSQL CREATE TYPE
CREATE TYPE booking_status AS ENUM (
    'PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'REFUNDED'
);

-- Boolean flags
is_active BOOLEAN NOT NULL DEFAULT TRUE,
is_verified BOOLEAN NOT NULL DEFAULT FALSE,

-- Soft delete
deleted_at TIMESTAMPTZ,
```

### 3.3 Index Naming

```sql
-- Pattern: idx_{table}_{column(s)}
CREATE INDEX idx_auth_users_phone ON auth_users(phone);
CREATE INDEX idx_auth_users_email ON auth_users(email);
CREATE INDEX idx_prop_properties_host_id ON prop_properties(host_id);
CREATE INDEX idx_book_bookings_guest_id ON book_bookings(guest_id);
CREATE INDEX idx_book_bookings_property_id ON book_bookings(property_id);
CREATE INDEX idx_book_bookings_status ON book_bookings(status);

-- Composite index
CREATE INDEX idx_book_bookings_property_dates ON book_bookings(property_id, check_in_date, check_out_date);

-- Spatial index (PostGIS)
CREATE INDEX idx_prop_properties_location ON prop_properties USING GIST(location);

-- Partial index
CREATE INDEX idx_prop_properties_active ON prop_properties(is_active) WHERE is_active = TRUE;
```

### 3.4 Foreign Key Naming

```sql
-- Pattern: fk_{table}_{referenced_table}
ALTER TABLE prop_properties
    ADD CONSTRAINT fk_prop_properties_auth_users
    FOREIGN KEY (host_id) REFERENCES auth_users(id);

ALTER TABLE book_bookings
    ADD CONSTRAINT fk_book_bookings_prop_properties
    FOREIGN KEY (property_id) REFERENCES prop_properties(id);
```

### 3.5 Flyway Migration Naming

```
db/migration/
├── V1__create_auth_tables.sql
├── V2__create_user_tables.sql
├── V3__create_property_tables.sql
├── V4__create_search_tables.sql
├── V5__create_booking_tables.sql
├── V6__create_payment_tables.sql
├── V7__create_review_tables.sql
├── V8__create_notification_tables.sql
├── V9__create_explore_tables.sql
├── V10__create_admin_tables.sql
├── V11__add_seasonal_pricing.sql
└── V12__add_postgis_spatial_index.sql
```

> [!WARNING]
> **Never modify an existing Flyway migration** that has already been applied. Always create a new migration file with the next version number. This ensures database schema changes are traceable and reproducible.

### 3.6 Example Table Definition

```sql
-- V5__create_booking_tables.sql

CREATE TYPE booking_status AS ENUM (
    'PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'REFUNDED'
);

CREATE TYPE cancellation_policy AS ENUM (
    'FLEXIBLE', 'MODERATE', 'STRICT'
);

CREATE TABLE book_bookings (
    id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    property_id         UUID NOT NULL REFERENCES prop_properties(id),
    guest_id            UUID NOT NULL REFERENCES auth_users(id),
    host_id             UUID NOT NULL REFERENCES auth_users(id),
    check_in_date       DATE NOT NULL,
    check_out_date      DATE NOT NULL,
    guest_count         INTEGER NOT NULL CHECK (guest_count >= 1 AND guest_count <= 20),
    nights              INTEGER NOT NULL CHECK (nights >= 1),
    base_price_paise    BIGINT NOT NULL CHECK (base_price_paise > 0),
    gst_amount_paise    BIGINT NOT NULL DEFAULT 0,
    service_fee_paise   BIGINT NOT NULL DEFAULT 0,
    total_amount_paise  BIGINT NOT NULL CHECK (total_amount_paise > 0),
    status              booking_status NOT NULL DEFAULT 'PENDING',
    cancellation_policy cancellation_policy NOT NULL DEFAULT 'MODERATE',
    special_requests    TEXT,
    cancelled_at        TIMESTAMPTZ,
    cancellation_reason TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_booking_dates CHECK (check_out_date > check_in_date)
);

-- Indexes
CREATE INDEX idx_book_bookings_guest_id ON book_bookings(guest_id);
CREATE INDEX idx_book_bookings_host_id ON book_bookings(host_id);
CREATE INDEX idx_book_bookings_property_id ON book_bookings(property_id);
CREATE INDEX idx_book_bookings_status ON book_bookings(status);
CREATE INDEX idx_book_bookings_property_dates ON book_bookings(property_id, check_in_date, check_out_date);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_book_bookings_updated_at
    BEFORE UPDATE ON book_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## 4. Git Conventions

### 4.1 Branching Strategy

```mermaid
flowchart LR
    Main["main\n(production)"] --> Develop["develop\n(integration)"]
    Develop --> FeatureAuth["feature/auth-otp-login"]
    Develop --> FeatureBooking["feature/booking-state-machine"]
    Develop --> FeatureExplore["feature/explore-ai-guide"]
    Develop --> Bugfix["bugfix/payment-gst-calc"]
    Develop --> Hotfix["hotfix/jwt-token-expiry"]
    FeatureAuth -->|"PR + Review"| Develop
    FeatureBooking -->|"PR + Review"| Develop
    Develop -->|"Release"| Main
```

| Branch Type | Pattern | Example |
|:---|:---|:---|
| Production | `main` | `main` |
| Integration | `develop` | `develop` |
| Feature | `feature/{module}-{description}` | `feature/auth-otp-login` |
| Bugfix | `bugfix/{module}-{description}` | `bugfix/payment-gst-calculation` |
| Hotfix | `hotfix/{description}` | `hotfix/jwt-token-expiry` |
| Release | `release/{version}` | `release/1.0.0` |

### 4.2 Commit Message Convention

Format: `{type}({module}): {description}`

| Type | Purpose | Example |
|:---|:---|:---|
| `feat` | New feature | `feat(auth): add OTP verification endpoint` |
| `fix` | Bug fix | `fix(payment): correct GST calculation for rates above ₹7,500` |
| `refactor` | Code restructuring | `refactor(booking): extract state machine to separate class` |
| `docs` | Documentation | `docs(property): add API endpoint documentation` |
| `test` | Tests | `test(review): add unit tests for rating aggregation` |
| `chore` | Build/tooling | `chore(deps): upgrade Spring Boot to 3.4.2` |
| `style` | Formatting | `style(user): apply consistent code formatting` |
| `perf` | Performance | `perf(search): add PostGIS spatial index for geo queries` |

### 4.3 Pull Request Rules

- Target branch: always `develop` (unless hotfix → `main`)
- Require at least 1 approval
- All CI checks must pass (build, tests, lint)
- Squash merge to keep history clean
- PR title follows commit convention: `feat(booking): implement cancellation workflow`

---

## 5. API Conventions

### 5.1 URL Structure

```
Base URL: /api/v1/

Resource URLs:
  POST   /api/v1/auth/register              # Register
  POST   /api/v1/auth/login/otp/send        # Send OTP
  POST   /api/v1/auth/login/otp/verify      # Verify OTP
  POST   /api/v1/auth/refresh               # Refresh token

  GET    /api/v1/properties                  # List (with search/filters)
  POST   /api/v1/properties                  # Create
  GET    /api/v1/properties/{id}             # Get one
  PUT    /api/v1/properties/{id}             # Update
  DELETE /api/v1/properties/{id}             # Delete
  POST   /api/v1/properties/{id}/photos      # Upload photos

  POST   /api/v1/bookings                    # Create booking
  GET    /api/v1/bookings/{id}               # Get booking
  GET    /api/v1/bookings/my                 # Guest's bookings
  PATCH  /api/v1/bookings/{id}/cancel        # Cancel booking

  POST   /api/v1/payments/orders             # Create payment order
  POST   /api/v1/payments/verify             # Verify payment (Razorpay callback)
  GET    /api/v1/payments/{bookingId}        # Get payment status

  POST   /api/v1/reviews                     # Submit review
  GET    /api/v1/reviews/property/{id}       # Get property reviews

  GET    /api/v1/explore/nearby              # Nearby attractions
  GET    /api/v1/explore/rentals             # Vehicle rentals
  POST   /api/v1/explore/guide              # AI place guide query
```

### 5.2 Success Response Format

```json
{
  "success": true,
  "data": {
    "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "propertyName": "Royal Haveli Heritage Stay",
    "checkInDate": "2026-12-25",
    "checkOutDate": "2026-12-28",
    "guestCount": 4,
    "totalAmountPaise": 2250000,
    "totalAmountDisplay": "₹22,500.00",
    "status": "CONFIRMED"
  },
  "message": "Booking confirmed successfully",
  "timestamp": "2026-11-20T17:00:00Z"
}
```

### 5.3 Error Response Format (RFC 7807)

```json
{
  "type": "https://travellgo.com/errors/validation-failed",
  "title": "Validation Failed",
  "status": 400,
  "detail": "Request validation failed. Please check the errors field.",
  "instance": "/api/v1/bookings",
  "errors": {
    "checkInDate": "Check-in date must be in the future",
    "guestCount": "Guest count must be between 1 and 20"
  },
  "timestamp": "2026-11-20T17:00:00Z"
}
```

### 5.4 Pagination

**Request:**
```
GET /api/v1/properties?page=0&size=20&sort=createdAt,desc
```

**Response:**
```json
{
  "success": true,
  "data": {
    "content": [ ... ],
    "page": 0,
    "size": 20,
    "totalElements": 156,
    "totalPages": 8,
    "first": true,
    "last": false,
    "sort": "createdAt,desc"
  },
  "message": null,
  "timestamp": "2026-11-20T17:00:00Z"
}
```

### 5.5 Currency Format

All monetary values in API responses include **both** machine-readable and human-readable formats:

```json
{
  "basePricePaise": 750000,
  "basePriceDisplay": "₹7,500.00",
  "gstAmountPaise": 90000,
  "gstAmountDisplay": "₹900.00",
  "serviceFeePaise": 75000,
  "serviceFeeDisplay": "₹750.00",
  "totalAmountPaise": 915000,
  "totalAmountDisplay": "₹9,150.00"
}
```

> [!CAUTION]
> **Never use floating-point types for money.** All monetary values are stored as `BIGINT` in paise (₹1 = 100 paise) in the database and transmitted as integers in the API. The `*Display` fields are for UI rendering only and must never be used for calculations.

### 5.6 HTTP Status Codes

| Status | Usage |
|:---|:---|
| `200 OK` | Successful read or update |
| `201 Created` | Successful resource creation |
| `204 No Content` | Successful deletion |
| `400 Bad Request` | Validation errors |
| `401 Unauthorized` | Missing or invalid JWT |
| `403 Forbidden` | Insufficient role/permissions |
| `404 Not Found` | Resource not found |
| `409 Conflict` | Duplicate resource or booking conflict |
| `422 Unprocessable Entity` | Business rule violation |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Internal Server Error` | Unexpected server error |

---

> [!NOTE]
> These standards apply to all code committed to the TravellGo repository. Any deviations must be discussed and approved via a PR review comment with justification.
