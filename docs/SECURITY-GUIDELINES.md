# TravellGo Modular Monolith — Comprehensive Security Architecture & Guidelines

**Classification:** Engineering Architecture & Operational Security Standard  
**Target Environment:** Spring Boot 3.4.x Monolith on JVM 21, PostgreSQL 16 + PostGIS, Redis 7, Next.js 15  
**Compliance Standard:** UIDAI Aadhaar Masking, Income Tax Act 1961 (TDS u/s 194-O), Indian GST Act, TRAI DLT Guidelines, RBI Digital Payment Directives

---

## 1. Authentication Architecture

TravellGo employs a stateless, token-based authentication mechanism using Spring Security 6 and JSON Web Tokens (JWT). Because TravellGo is a **Modular Monolith**, all security validation occurs inside the application's single Spring Security filter pipeline without relying on external API gateway filters or distributed sidecars.

```
       ┌────────────────────────────────────────────────────────┐
       │                Next.js 15 Web Client                   │
       └──────────────┬─────────────────────────▲───────────────┘
  1. POST /auth/login │                         │ 2. Dual Tokens
  (or /auth/otp/verify)                         │ (Access 15m + Refresh 7d)
                      ▼                         │
 ┌──────────────────────────────────────────────┴───────────────┐
 │               TravellGo Spring Boot Monolith                 │
 │                                                              │
 │   ┌──────────────────────────────────────────────────────┐   │
 │   │           JwtAuthenticationFilter (Per-Request)      │   │
 │   │  - Parses 'Authorization: Bearer <access_token>'     │   │
 │   │  - Validates HS256 signature via JWT_SECRET          │   │
 │   │  - Populates SecurityContextHolder with UserPrincipal│   │
 │   └──────────────────────────────────────────────────────┘   │
 │                                                              │
 │   ┌──────────────────────────────────────────────────────┐   │
 │   │          Refresh Token & Family Theft Rotation       │   │
 │   │  - Refresh token stored in auth_refresh_tokens       │   │
 │   │  - Cryptographically hashed using SHA-256            │   │
 │   │  - Family ID tracking detects token replay attacks   │   │
 │   └──────────────────────────────────────────────────────┘   │
 └──────────────────────────────┬───────────────────────────────┘
                                │ SHA-256 Hash Lookup
                                ▼
               ┌─────────────────────────────────┐
               │     PostgreSQL 16 Database      │
               │      (table: auth_refresh_tokens)│
               └─────────────────────────────────┘
```

### 1.1 Dual-Token Lifecycle
- **Access Token:**
  - **Lifetime:** Exactly 15 minutes (`900` seconds).
  - **Algorithm:** HMAC-SHA256 (`HS256`) signed with a minimum 256-bit cryptographically secure secret.
  - **Payload Claims:**
    ```json
    {
      "sub": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "role": "HOST",
      "email": "aarav.sharma@gmail.com",
      "phone": "+919876543210",
      "iat": 1795167000,
      "exp": 1795167900
    }
    ```
- **Refresh Token:**
  - **Lifetime:** 7 days (`604800` seconds).
  - **Storage:** Stored in database table `auth_refresh_tokens` as a one-way `SHA-256` hash. Raw tokens are never stored in plaintext.
  - **Rotation Policy:** On every refresh call (`POST /api/v1/auth/token/refresh`), the used refresh token is invalidated, and an entirely new refresh token is generated and returned alongside the new access token.

### 1.2 Token Family Theft Detection
TravellGo enforces automatic token replay detection using **Token Family Groups**:
1. When a user logs in, a `family_id` (UUID) is assigned to the initial refresh token.
2. When the refresh token is rotated, the new token inherits the same `family_id`.
3. If an already-revoked refresh token is presented at `/api/v1/auth/token/refresh`, the system identifies a token theft or replay attempt.
4. **Immediate Remediation:** The application immediately revokes the **entire family** of tokens tied to that `family_id` in PostgreSQL, invalidating all sessions for that device and requiring fresh authentication.

---

## 2. Mobile OTP Architecture (Indian Mobile-First)

In the Indian market, mobile phone authentication is the primary onboarding channel. TravellGo implements a zero-trust, DLT-compliant SMS OTP pipeline backed by Redis.

```
Guest/Host Mobile                TravellGo Monolith                  Fast2SMS DLT Gateway
      │                                   │                                    │
      │ 1. POST /auth/otp/send (+91...)   │                                    │
      ├──────────────────────────────────►│                                    │
      │                                   │ 2. Check Sliding Window (Redis)    │
      │                                   │    Max 5 OTP / hr / phone          │
      │                                   │ 3. Generate 6-digit CSPRNG OTP     │
      │                                   │ 4. Hash SHA-256 -> Redis (TTL 5m) │
      │                                   │ 5. Invoke HTTP API (DLT template)  │
      │                                   ├───────────────────────────────────►│
      │                                   │                                    │ 6. Send SMS
      │ 7. Receive SMS "Your OTP is 583921"                                    ├───────────►
      │◄───────────────────────────────────────────────────────────────────────┤
      │                                   │                                    │
      │ 8. POST /auth/otp/verify (583921) │                                    │
      ├──────────────────────────────────►│                                    │
      │                                   │ 9. Verify Hash & Attempt Limit (<=3)
      │                                   │ 10. Invalidate OTP in Redis        │
      │ 11. Issue Access + Refresh Token  │                                    │
      │◄──────────────────────────────────┤                                    │
```

### 2.1 OTP Generation & Storage Rules
- **Format:** 6-digit numerical string generated via `java.security.SecureRandom`.
- **Hashing:** OTP is passed through SHA-256 before saving to Redis:
  - Redis Key: `otp:hash:{+919876543210}`
  - TTL: 300 seconds (5 minutes).
- **Attempt Throttling:**
  - Redis Key: `otp:attempts:{+919876543210}`
  - Maximum allowed verification attempts: **3**. Upon 3 failed entries, the OTP is deleted from Redis, locking further attempts.
- **Velocity Limit:** Sliding-window rate limit using Redis sets allowing a maximum of **5 OTP requests per hour** per mobile number to prevent SMS toll fraud and provider exhaustion.
- **Fast2SMS Integration & TRAI DLT:**
  - All outbound messages are sent via registered Entity ID and Approved DLT Header ID (e.g., `TRVLGO`).
  - Template Example: `"Your TravellGo verification code is {#var#}. Valid for 5 minutes. Do not share this OTP with anyone."`

---

## 3. Spring Security 6 Filter Chain Configuration

Because TravellGo is built as a single Spring Boot modular monolith, all HTTP security policies are applied at the root container level via `SecurityFilterChain`.

### 3.1 Java Configuration (`SecurityConfig.java`)
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final CustomAuthenticationEntryPoint authEntryPoint;
    private final CustomAccessDeniedHandler accessDeniedHandler;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthFilter,
                          CustomAuthenticationEntryPoint authEntryPoint,
                          CustomAccessDeniedHandler accessDeniedHandler) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.authEntryPoint = authEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable) // Stateless API
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(authEntryPoint)
                .accessDeniedHandler(accessDeniedHandler)
            )
            .authorizeHttpRequests(auth -> auth
                // Public Authentication Endpoints
                .requestMatchers("/api/v1/auth/**").permitAll()
                // Public Geo & Listing Search
                .requestMatchers("/api/v1/search/**").permitAll()
                // Public Property Reading
                .requestMatchers(HttpMethod.GET, "/api/v1/properties/{id}").permitAll()
                // Public Reviews Reading
                .requestMatchers(HttpMethod.GET, "/api/v1/reviews/properties/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/reviews/users/**").permitAll()
                // Public Razorpay Webhook Callback
                .requestMatchers(HttpMethod.POST, "/api/v1/payments/webhook").permitAll()
                // Public Explore Points of Interest
                .requestMatchers(HttpMethod.GET, "/api/v1/explore/places/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/explore/properties/*/nearby-*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/explore/concierge/how-to-reach").permitAll()
                // Swagger Documentation
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                // Actuator Health
                .requestMatchers("/actuator/health").permitAll()
                // Role-Specific Sub-paths
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/properties/my-listings", "/api/v1/properties/**").hasAnyRole("HOST", "ADMIN")
                // All other endpoints require authentication
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
```

---

## 4. Role-Based Access Control (RBAC) Matrix

TravellGo defines three strict system roles: `ROLE_GUEST`, `ROLE_HOST`, and `ROLE_ADMIN`.

| Module | Endpoint | Method | GUEST | HOST | ADMIN | Authorization Rule |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Auth** | `/api/v1/auth/register` | POST | ✅ | ✅ | ✅ | Public |
| **Auth** | `/api/v1/auth/login` | POST | ✅ | ✅ | ✅ | Public |
| **Auth** | `/api/v1/auth/otp/send` | POST | ✅ | ✅ | ✅ | Public |
| **Auth** | `/api/v1/auth/otp/verify` | POST | ✅ | ✅ | ✅ | Public |
| **Auth** | `/api/v1/auth/token/refresh`| POST | ✅ | ✅ | ✅ | Public |
| **Auth** | `/api/v1/auth/logout` | POST | ✅ | ✅ | ✅ | Authenticated |
| **Auth** | `/api/v1/auth/me` | GET | ✅ | ✅ | ✅ | Authenticated |
| **User** | `/api/v1/users/profile` | GET / PUT | ✅ | ✅ | ✅ | Authenticated |
| **User** | `/api/v1/users/host/apply` | POST | ✅ | ❌ | ❌ | Unverified users only |
| **User** | `/api/v1/users/host/verification-status` | GET | ✅ | ✅ | ✅ | Authenticated |
| **User** | `/api/v1/users/payout-accounts/**` | POST / GET / DEL | ❌ | ✅ | ✅ | `@PreAuthorize("hasAnyRole('HOST', 'ADMIN')")` |
| **Property** | `/api/v1/properties` | POST | ❌ | ✅ | ❌ | `@PreAuthorize("hasRole('HOST')")` |
| **Property** | `/api/v1/properties/{id}` | GET | ✅ | ✅ | ✅ | Public |
| **Property** | `/api/v1/properties/{id}` | PUT | ❌ | ✅ | ❌ | Host must own property (`@PreAuthorize("@propertySecurity.isHostOwner(#id)")`) |
| **Property** | `/api/v1/properties/{id}/submit` | PATCH | ❌ | ✅ | ❌ | Host owner only |
| **Property** | `/api/v1/properties/my-listings` | GET | ❌ | ✅ | ❌ | Host only |
| **Property** | `/api/v1/properties/{id}/media/**` | POST / DEL | ❌ | ✅ | ❌ | Host owner only |
| **Property** | `/api/v1/properties/{id}/seasonal-pricing` | POST | ❌ | ✅ | ❌ | Host owner only |
| **Search** | `/api/v1/search/**` | GET | ✅ | ✅ | ✅ | Public |
| **Booking** | `/api/v1/bookings` | POST | ✅ | ❌ | ❌ | `@PreAuthorize("hasRole('GUEST')")` |
| **Booking** | `/api/v1/bookings/{id}` | GET | ✅ | ✅ | ✅ | Guest who booked, Host of property, or Admin |
| **Booking** | `/api/v1/bookings/my-bookings` | GET | ✅ | ❌ | ❌ | `@PreAuthorize("hasRole('GUEST')")` |
| **Booking** | `/api/v1/bookings/host/reservations` | GET | ❌ | ✅ | ❌ | `@PreAuthorize("hasRole('HOST')")` |
| **Booking** | `/api/v1/bookings/{id}/cancel` | PATCH | ✅ | ✅ | ✅ | Guest or Host of the booking |
| **Booking** | `/api/v1/bookings/{id}/check-in` | PATCH | ❌ | ✅ | ❌ | Host owner only |
| **Payment** | `/api/v1/payments/initiate` | POST | ✅ | ❌ | ❌ | `@PreAuthorize("hasRole('GUEST')")` |
| **Payment** | `/api/v1/payments/webhook` | POST | ✅ | ✅ | ✅ | Public (HMAC Verified) |
| **Payment** | `/api/v1/payments/{bookingId}/status` | GET | ✅ | ✅ | ✅ | Participant in booking |
| **Payment** | `/api/v1/payments/refunds/{bookingId}` | POST | ❌ | ❌ | ✅ | `@PreAuthorize("hasRole('ADMIN')")` |
| **Payment** | `/api/v1/payments/host/payouts` | GET | ❌ | ✅ | ❌ | Host only |
| **Payment** | `/api/v1/payments/host/earnings-summary` | GET | ❌ | ✅ | ❌ | Host only |
| **Payment** | `/api/v1/payments/invoices/{bookingId}` | GET | ✅ | ✅ | ✅ | Participant in booking |
| **Review** | `/api/v1/reviews/bookings/{id}` | POST | ✅ | ✅ | ❌ | Participant in booking |
| **Review** | `/api/v1/reviews/properties/**` | GET | ✅ | ✅ | ✅ | Public |
| **Notification** | `/api/v1/notifications/preferences` | GET / PUT | ✅ | ✅ | ✅ | Authenticated |
| **Explore** | `/api/v1/explore/concierge/ask` | POST | ✅ | ✅ | ✅ | Authenticated |
| **Explore** | `/api/v1/explore/host/generate-description` | POST | ❌ | ✅ | ❌ | Host owner only |
| **Admin** | `/api/v1/admin/**` | ANY | ❌ | ❌ | ✅ | `@PreAuthorize("hasRole('ADMIN')")` |

---

## 5. Indian Regulatory & Compliance Mandates

### 5.1 UIDAI Aadhaar Privacy Compliance
Under Indian UIDAI guidelines and Aadhaar Act Section 29, **raw 12-digit Aadhaar numbers must never be collected or stored in plaintext database columns**.
- **Collection Policy:** TravellGo only accepts the **last 4 digits** of the user's Aadhaar number (`^\d{4}$`) for identification.
- **Physical/Digital Document Uploads:** Host KYC Aadhaar PDF copies must be masked. Uploaded files to S3 are stored with access restricted exclusively to the admin role via short-lived presigned URLs.

### 5.2 PAN (Permanent Account Number) Verification
- **Regex Enforcement:** `^[A-Z]{5}[0-9]{4}[A-Z]{1}$`
- **Entity Identification:** For individual homestay hosts, the 4th character must strictly be `'P'` (Personal). Corporate hosts allow `'C'` (Company) or `'F'` (Firm).
- **Tax Record Match:** Admin verifies PAN against the registered name prior to host listing approval.

### 5.3 GST (Goods and Services Tax) Compliance
- **GSTIN Format:** 15-character alphanumeric regex `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`.
- **Dual Accommodation Tax Slabs:**
  - **Slab 1 (<= ₹7,500 / night):** 12% GST (6% CGST + 6% SGST intra-state, or 12% IGST inter-state).
  - **Slab 2 (> ₹7,500 / night):** 18% GST (9% CGST + 9% SGST intra-state, or 18% IGST inter-state).
- **Service Accounting Code (SAC):** `996311` (Room or unit accommodation services provided by homestays, guest houses, and havelis).

### 5.4 TDS (Tax Deducted at Source) Under Section 194-O
Under the Indian Income Tax Act 1961 Section 194-O, e-commerce operators must deduct **1% TDS** on the gross amount of sales of accommodation services facilitated through the digital marketplace.
- **Deduction Timing:** At the time of credit to the host's account or payment disbursement.
- **Reporting:** TravellGo maintains an automated TDS ledger to file quarterly returns under Form 26Q.

### 5.5 TRAI DLT (Distributed Ledger Technology) Compliance
All SMS communications dispatched through Fast2SMS comply with TRAI regulations:
- Unique Principal Entity (PE) ID registration.
- Pre-approved header and content templates. Any variation in variable templates results in carrier delivery rejection.

### 5.6 RBI UPI Guidelines & Bank Account Data Protection
- Payout accounts accept either Indian Bank Account Details (IFSC Code validation via `^[A-Z]{4}0[A-Z0-9]{6}$`) or Virtual Payment Address (UPI VPA: `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$`).
- Direct banking transfers and payouts are routed through Razorpay Route / Payouts API (an RBI-licensed payment aggregator).

---

## 6. Data Encryption & Storage Security

| Data Class | Encryption / Hashing Algorithm | Storage Location | Key Management / Salt |
| :--- | :--- | :--- | :--- |
| **User Passwords** | BCrypt (Work Factor 12) | `auth_users.password_hash` | Built-in unique 128-bit salt per hash |
| **Refresh Tokens** | SHA-256 | `auth_refresh_tokens.token_hash` | Cryptographic one-way hash |
| **Mobile OTPs** | SHA-256 | Redis (`otp:hash:{phone}`) | Ephemeral 5-minute TTL |
| **Host Bank Account Numbers** | AES-256-GCM | `user_payout_accounts.encrypted_acc_num` | 256-bit AES Master Key + 96-bit unique IV |
| **KYC Documents (PDF/Images)**| SSE-S3 (Server-Side Encryption) | Private AWS S3 Bucket | AWS KMS / S3-Managed AES-256 Keys |
| **Database at Rest** | PostgreSQL TDE / Encrypted Volume | AWS EBS / RDS Volume | AWS KMS (`aws/ebs`) |

---

## 7. Payment & Checkout Security

### 7.1 PCI-DSS Zero-Card-Data Footprint
TravellGo adheres strictly to **PCI-DSS Level 4 Merchant Guidelines** by eliminating cardholder data exposure:
- **No Card Data Touches TravellGo Servers:** All credit card, debit card, NetBanking, and UPI information is submitted directly from the user's browser to Razorpay's PCI-DSS Level 1 compliant checkout modal.
- TravellGo servers only handle Razorpay `order_id`, `payment_id`, and `signature`.

### 7.2 Webhook Cryptographic Verification
Razorpay webhooks notify TravellGo of asynchronous payment events (`payment.captured`, `refund.processed`). Every incoming webhook request is strictly validated before executing database updates:
```java
@Service
public class RazorpayWebhookVerifier {

    @Value("${razorpay.webhook-secret}")
    private String webhookSecret;

    public boolean verifySignature(String payload, String receivedSignature) {
        try {
            Mac sha256Hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256Hmac.init(secretKey);
            byte[] hash = sha256Hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expectedSignature = Hex.encodeHexString(hash);
            return MessageDigest.isEqual(expectedSignature.getBytes(), receivedSignature.getBytes());
        } catch (Exception e) {
            return false;
        }
    }
}
```
*Note: `MessageDigest.isEqual` protects against timing attacks.*

### 7.3 Idempotency Key Handling
To prevent duplicate financial charges caused by network timeouts or repeated client submissions:
- Webhook events store `payment_id` in `pay_payment_orders`.
- If an event for the same `payment_id` is received more than once, the handler safely acknowledges `HTTP 200 OK` without creating duplicate escrow records or double-firing domain events.

---

## 8. API & Application Defense Standards

### 8.1 Input Sanitization & Jakarta Bean Validation
Every incoming request body is validated against rigorous Jakarta Bean Validation constraints (`@Valid`):
- String lengths are bounded to prevent buffer-overflow and memory exhaustion attacks (`@Size(min=..., max=...)`).
- Email, phone, PAN, GSTIN, and IFSC formats are checked using strict compiled regex patterns (`@Pattern`).
- Numeric quantities (guests, paise amounts) are checked with `@Positive` and `@Min` annotations.

### 8.2 SQL Injection & PostGIS Query Safety
- **No Raw Dynamic SQL String Concatenation:** All queries are executed using Spring Data JPA repositories with parameterized bindings or Spring Data Specifications.
- **Spatial PostGIS Queries:** Native spatial functions (e.g., `ST_DWithin`, `ST_MakePoint`) utilize strictly typed positional query parameters:
  ```java
  @Query(value = "SELECT * FROM prop_properties p WHERE ST_DWithin(p.location_geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326), :radiusMeters) AND p.status = 'PUBLISHED'", nativeQuery = true)
  List<PropertyEntity> findNearby(@Param("lat") double lat, @Param("lng") double lng, @Param("radiusMeters") double radiusMeters);
  ```

### 8.3 Cross-Origin Resource Sharing (CORS) Policy
CORS is locked down exclusively to the Next.js frontend origin in development and production:
```java
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("http://localhost:3000", "https://travellgo.com"));
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "Accept"));
    config.setExposedHeaders(List.of("Authorization"));
    config.setAllowCredentials(true);
    config.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
}
```

### 8.4 Rate Limiting & Throttling
- **Redis Sliding-Window Rate Limiting:**
  - Login / OTP verification: Max 5 attempts per 10 minutes per IP.
  - Search endpoint: Max 120 requests per minute per IP to protect spatial index calculations.
  - Explore AI Concierge: Max 20 queries per hour per authenticated user to prevent Gemini API quota exhaustion.
- **Maximum Request Payload Size:** Restricted in `application.yml` to **10MB** for file uploads and **512KB** for standard JSON bodies (`spring.servlet.multipart.max-file-size: 10MB`).

---

## 9. Environment Variables & Secrets Management

All production secrets must be injected as environment variables. **No plaintext credentials, passwords, or keys are committed to Git.**

| Environment Variable | Category | Description | Example / Format |
| :--- | :--- | :--- | :--- |
| `JWT_SECRET` | Security | Minimum 256-bit secret string for HS256 JWT signing | `d9f8a7b6c5e4d3c2b1a0987654321fedcba0987654321` |
| `RAZORPAY_KEY_ID` | Payment | Razorpay Merchant Public API Key | `rzp_test_1DP5mmOlF5G5ag` |
| `RAZORPAY_KEY_SECRET` | Payment | Razorpay API Secret for order creation | `W3bS3cr3tK3yVa1u3XyZ` |
| `RAZORPAY_WEBHOOK_SECRET` | Payment | Shared secret for verifying Razorpay webhook signature | `whsec_987654321abcdef` |
| `FAST2SMS_API_KEY` | Communications | API Key for Fast2SMS Indian DLT Gateway | `F2S_live_a1b2c3d4e5f6...` |
| `AWS_ACCESS_KEY_ID` | Cloud Storage | IAM access key with limited S3 property-media bucket privileges | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | Cloud Storage | IAM secret key | `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY` |
| `AWS_S3_BUCKET` | Cloud Storage | S3 bucket name for photos and documents | `travellgo-media-prod` |
| `AWS_REGION` | Cloud Storage | AWS Region | `ap-south-1` (Mumbai) |
| `GEMINI_API_KEY` | AI / LLM | Google Gemini Pro API Key for travel concierge | `AIzaSyB3...` |
| `DB_URL` | Database | PostgreSQL JDBC connection URL | `jdbc:postgresql://localhost:5432/travellgo_db` |
| `DB_USERNAME` | Database | PostgreSQL database username | `travellgo_app` |
| `DB_PASSWORD` | Database | PostgreSQL database password | `StrongSecretPass#2026` |
| `REDIS_HOST` | Cache | Redis 7 host address | `localhost` |
| `REDIS_PORT` | Cache | Redis 7 port | `6379` |
| `REDIS_PASSWORD` | Cache | Redis authentication password | `SecureRedisPass@2026` |

---
*End of Security Architecture & Guidelines.*
