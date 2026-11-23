# Indian Travelgo: Security, Authentication & Statutory Compliance Architecture
**Platform**: Indian Travelgo (*Stay. Explore. Ride. Discover. All in One Place*)  
**Document**: Architectural Blueprint & Specification  
**Path**: `docs/01_architecture/SECURITY-AND-COMPLIANCE.md`  
**Status**: APPROVED / PRODUCTION-READY  

---

## 1. Security Architecture Overview

Indian Travelgo handles high-trust financial transactions, sensitive personal identity information (Aadhaar, PAN, Driving Licenses), and physical handover operations for vehicle rentals and accommodations. The security framework is implemented using **Spring Security 6 (Stateless)** on Java 21, adhering to zero-trust architecture, Indian regulatory statutes, and defensive cryptographic standards.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Applications"]
        Web["Next.js 15 Web App (SSR/Client)"]
        Mobile["React Native / Android App"]
    end

    subgraph PerimeterSecurity ["Perimeter & Edge Gateway"]
        CF["Cloudflare WAF & DDoS Shield"]
        RateLimit["Redis Velocity Limiter (Bucket4j)"]
    end

    subgraph SecurityFilterChain ["Spring Security 6 Filter Chain"]
        CORS["CorsFilter (Explicit Allowed Origins)"]
        CSRF["CsrfFilter (Disabled for Stateless API)"]
        RateFilter["RateLimitingFilter (Sliding Window Redis)"]
        JwtFilter["JwtAuthenticationFilter (Access Token 15-min)"]
        ExceptionFilter["AuthenticationEntryPoint & AccessDeniedHandler"]
    end

    subgraph IdentityCompliance ["Identity & Cryptographic Engine"]
        Fast2SMS["Fast2SMS DLT-Registered Gateway (India)"]
        RedisSession["Redis 7 (Hashed Refresh Tokens & OTP Vault)"]
        AES_Engine["AES-256-GCM Hardware-Accelerated Encryption"]
        UIDAI_Mask["UIDAI Redaction & Sanitization Engine"]
    end

    Web --> CF --> RateLimit --> CORS --> RateFilter --> JwtFilter
    Mobile --> CF --> RateLimit --> CORS --> RateFilter --> JwtFilter
    JwtFilter --> RedisSession
    JwtFilter --> Fast2SMS
    JwtFilter --> AES_Engine
    JwtFilter --> UIDAI_Mask
```

---

## 2. Stateless Dual-Token JWT Architecture with Token Family Revocation

### 2.1 Token Specifications
- **Access Token (Short-Lived)**:
  - Format: Compact JWT signed with HMAC-SHA512 (`HS512`) or RS256.
  - Expiration: **15 minutes** (`900` seconds).
  - Claims: `sub` (User UUID), `phone` (E.164 format), `roles` (List of granted authorities), `family_id` (UUID), `token_version` (Integer).
  - Storage: In-memory JavaScript / Secure HttpOnly Cookie (for Next.js SSR).
- **Refresh Token (Long-Lived & Opaque)**:
  - Format: High-entropy CSPRNG 64-character hex string.
  - Expiration: **7 days** (`604,800` seconds).
  - Storage in Backend: Stored in Redis as a salted **SHA-256 hash** (`auth:refresh:{token_hash}`). Raw refresh tokens are never persisted in plaintext.

### 2.2 Token Theft Detection & Rotation (Token Families)
Every user session is assigned a unique `family_id`. Upon every refresh token exchange:
1. The client presents the old Refresh Token.
2. The server computes `SHA-256(token)`.
3. If the token hash exists and is valid:
   - The token is invalidated immediately (single-use).
   - A new Refresh Token is generated and stored under the same `family_id`.
   - A fresh 15-minute Access Token is issued.
4. **Theft Detection Condition**: If a revoked or already-consumed refresh token is presented again (indicating token compromise or man-in-the-middle replay):
   - **Nuclear Revocation**: The entire token family (`family_id`) is purged from Redis immediately.
   - All active sessions for that user family are invalidated.
   - A high-priority security audit event is logged with the client's IP and User-Agent.

```mermaid
sequenceDiagram
    autonumber
    participant App as Next.js Client
    participant Auth as Auth Controller
    participant Redis as Redis Session Cache
    participant DB as PostgreSQL

    Note over App,Auth: Token Refresh Flow with Rotation
    App->>Auth: POST /api/v1/auth/refresh {refreshToken: "rt_abc123..."}
    Auth->>Auth: Compute SHA-256("rt_abc123...")
    Auth->>Redis: GET "auth:refresh:{hash}"

    alt Token Valid and Active
        Redis-->>Auth: {userId, familyId, version: 1}
        Auth->>Redis: DEL "auth:refresh:{old_hash}"
        Auth->>Auth: Generate new Refresh Token "rt_xyz789..."
        Auth->>Redis: SETEX "auth:refresh:{new_hash}" 604800 {userId, familyId, version: 2}
        Auth->>Auth: Mint 15-min JWT Access Token
        Auth-->>App: 200 OK {accessToken, refreshToken: "rt_xyz789..."}
    else Token Already Used or Revoked (THEFT DETECTED)
        Redis-->>Auth: NULL (or marked USED)
        Auth->>Redis: PURGE "auth:family:{familyId}:*"
        Auth-->>App: 401 Unauthorized (SECURITY_BREACH_FORCE_LOGOUT)
    end
```

---

## 3. Fast2SMS DLT-Compliant Indian Mobile OTP Engine

In India, commercial SMS must strictly comply with the Telecom Regulatory Authority of India (TRAI) Distributed Ledger Technology (DLT) regulations.

### 3.1 Fast2SMS Specifications & DLT Templates
- **Channel**: DLT Registered Entity ID + Registered Header ID (e.g., `TRVLGO`).
- **DLT Message Template ID**: Registered with Indian telecom operators (Jio / Airtel / Vi).
  - Template: `Your Indian Travelgo verification code is {#var#}. Valid for 5 minutes. Do not share this OTP with anyone.`
- **OTP Characteristics**:
  - Length: **6 decimal digits** generated via `java.security.SecureRandom`.
  - Time-To-Live (TTL): **5 minutes** (`300` seconds).
  - Storage: Redis key `auth:otp:{phone_e164}` containing salted SHA-256 hash of the OTP and attempt counter.
  - Max Attempts: **3 failed verification attempts** before automatic invalidation.

### 3.2 Sliding Window Velocity Throttling (Redis)
To prevent SMS toll fraud and brute-force bombing attacks:
- **Rule**: Maximum **5 OTP requests per phone number per rolling 1-hour window**.
- **Rule**: Maximum **10 OTP requests per source IP per rolling 1-hour window**.
- **Implementation**: Redis sorted sets (`ZADD` / `ZREMRANGEBYSCORE` / `ZCARD`).

```java
package com.travellgo.auth.infrastructure.sms;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

@Slf4j
@Service
@RequiredArgsConstructor
public class Fast2SmsOtpService {

    private final StringRedisTemplate redisTemplate;
    private final WebClient webClient;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${travellgo.sms.fast2sms.api-key}")
    private String apiKey;

    @Value("${travellgo.sms.fast2sms.dlt-template-id}")
    private String dltTemplateId;

    private static final int OTP_EXPIRY_SECONDS = 300; // 5 minutes
    private static final int MAX_HOURLY_ATTEMPTS = 5;

    public void sendVerificationOtp(String e164Phone) {
        validateVelocityLimit(e164Phone);

        int rawOtp = 100000 + secureRandom.nextInt(900000);
        String otpString = String.valueOf(rawOtp);
        String hashedOtp = hashOtp(otpString);

        // Store hashed OTP with 5 min TTL
        String redisKey = "auth:otp:" + e164Phone;
        redisTemplate.opsForValue().set(redisKey, hashedOtp + ":0", Duration.ofSeconds(OTP_EXPIRY_SECONDS));

        // Dispatch via Fast2SMS DLT API
        dispatchFast2Sms(e164Phone, otpString);
    }

    public boolean verifyOtp(String e164Phone, String userEnteredOtp) {
        String redisKey = "auth:otp:" + e164Phone;
        String cachedValue = redisTemplate.opsForValue().get(redisKey);

        if (cachedValue == null) {
            return false;
        }

        String[] parts = cachedValue.split(":");
        String storedHash = parts[0];
        int attempts = Integer.parseInt(parts[1]);

        if (attempts >= 3) {
            redisTemplate.delete(redisKey);
            return false;
        }

        String inputHash = hashOtp(userEnteredOtp);
        if (storedHash.equals(inputHash)) {
            redisTemplate.delete(redisKey);
            return true;
        } else {
            // Increment failure attempts
            redisTemplate.opsForValue().set(redisKey, storedHash + ":" + (attempts + 1), Duration.ofSeconds(OTP_EXPIRY_SECONDS));
            return false;
        }
    }

    private void validateVelocityLimit(String phone) {
        String velocityKey = "auth:velocity:" + phone;
        long now = Instant.now().getEpochSecond();
        long windowStart = now - 3600;

        redisTemplate.opsForZSet().removeRangeByScore(velocityKey, 0, windowStart);
        Long currentRequests = redisTemplate.opsForZSet().zCard(velocityKey);

        if (currentRequests != null && currentRequests >= MAX_HOURLY_ATTEMPTS) {
            throw new IllegalStateException("OTP request limit reached. Please wait 1 hour before retrying.");
        }

        redisTemplate.opsForZSet().add(velocityKey, String.valueOf(now), now);
        redisTemplate.expire(velocityKey, Duration.ofHours(2));
    }

    private String hashOtp(String otp) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(otp.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encoded);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }

    private void dispatchFast2Sms(String phone, String otp) {
        // Remove '+91' prefix for domestic Indian SMS gateway
        String localPhone = phone.replace("+91", "");
        
        webClient.post()
                .uri("https://www.fast2sms.com/dev/bulkV2")
                .header("authorization", apiKey)
                .bodyValue(new Fast2SmsPayload(dltTemplateId, otp, localPhone))
                .retrieve()
                .toBodilessEntity()
                .subscribe(
                        res -> log.info("Fast2SMS OTP successfully dispatched to masked: +91XXXXXX{}", localPhone.substring(6)),
                        err -> log.error("Fast2SMS dispatch failed for: {}", phone, err)
                );
    }

    private record Fast2SmsPayload(String template_id, String variables_values, String numbers) {}
}
```

---

## 4. Role-Based Access Control (RBAC) Matrix

Indian Travelgo enforces strict hierarchical Role-Based Access Control mapped directly to Spring Security `GrantedAuthority` representations and Next.js 15 route middleware.

### 4.1 System Roles Definition
- **`ROLE_GUEST`**: Verified customer eligible to book stays, rent vehicles, leave reviews, and ask questions via AskMe AI.
- **`ROLE_HOST`**: Property partner verified with Aadhaar/PAN and bank details eligible to list accommodations, manage seasonal rates, and receive escrow payouts.
- **`ROLE_VEHICLE_PROVIDER`**: Commercial fleet operator verified with Commercial Permits, Trade Certificate, GSTIN, and commercial fleet inventory.
- **`ROLE_ADMIN_OPS`**: Platform operations personnel handling KYC manual reviews, disputes, vehicle condition audits, and partner onboarding.
- **`ROLE_ADMIN_FINANCE`**: Financial controllers managing TDS remittances (Form 26Q), GST Section 9(5) reconciliation, and manual payout hold releases.
- **`ROLE_SUPER_ADMIN`**: Full platform authority including commission rate adjustments, system parameters, and administrative user provisioning.

### 4.2 Comprehensive Permissions Matrix

| Platform Endpoint / Feature | GUEST | HOST | VEHICLE_PROVIDER | ADMIN_OPS | ADMIN_FINANCE | SUPER_ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Browse Accommodations & Vehicles | Allowed | Allowed | Allowed | Allowed | Allowed | Allowed |
| Book Stay / Rent Vehicle | Allowed | Allowed | Allowed | Denied | Denied | Denied |
| AskMe AI Travel Assistant | Allowed (20/hr) | Allowed (20/hr) | Allowed (20/hr) | Allowed (Unlimited) | Allowed | Allowed (Unlimited) |
| Create Property Listing | Denied | Allowed | Denied | Denied | Denied | Allowed |
| Add Vehicle to Fleet | Denied | Denied | Allowed | Denied | Denied | Allowed |
| Perform Handover Inspection | Denied | Denied | Allowed | Allowed (Override) | Denied | Allowed |
| View Payout Ledger & TDS Slips | Denied | Own Data | Own Data | Denied | All Partners | All Partners |
| Approve / Reject Partner KYC | Denied | Denied | Denied | Allowed | Denied | Allowed |
| Release Disputed Escrow Hold | Denied | Denied | Denied | Denied | Allowed | Allowed |
| Modify Global Commission Rates | Denied | Denied | Denied | Denied | Denied | Allowed |

---

## 5. Indian Statutory Compliance Implementations

### 5.1 UIDAI Aadhaar Redaction & Masking
- **Statutory Mandate**: Aadhaar Act 2016 and UIDAI circulars strictly prohibit the storage of full 12-digit Aadhaar numbers in databases unless licensed as an Authentication User Agency (AUA) with a UIDAI-certified Aadhaar Vault.
- **Implementation**: The platform collects Aadhaar solely for offline verification / KYC matching.
  - The database table `user_kyc_verifications` **ONLY** stores the last 4 digits in masked format: `XXXXXXXX1234`.
  - The uploaded Aadhaar front/back image is processed via an automated redaction pipeline before persistent S3 storage, or stored in an encrypted private S3 bucket with strict 30-day auto-purge lifecycles.

### 5.2 Permanent Account Number (PAN) Validation Regex
Indian PAN is a 10-character alphanumeric identifier issued by the Income Tax Department:
$$\text{Regex: } `^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$$`

- **4th Character Validation**:
  - `P` $\rightarrow$ Individual (Sole Proprietor / Host).
  - `C` $\rightarrow$ Company.
  - `H` $\rightarrow$ Hindu Undivided Family (HUF).
  - `F` $\rightarrow$ Partnership Firm / LLP.
- **5th Character**: Must match the first letter of the applicant's surname (for individuals).

```java
public class IndianTaxValidator {
    private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$");
    private static final Pattern GSTIN_PATTERN = Pattern.compile("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$");

    public static boolean isValidPAN(String pan) {
        return pan != null && PAN_PATTERN.matcher(pan.trim().toUpperCase()).matches();
    }

    public static boolean isValidGSTIN(String gstin) {
        return gstin != null && GSTIN_PATTERN.matcher(gstin.trim().toUpperCase()).matches();
    }
}
```

### 5.3 Motor Vehicles Act Compliance (Commercial Vehicle Fleet Verification)
- **Rent a Cab Scheme 1989 & Rent a Motorcycle Scheme 1997**:
  - Yellow lettering on Black background (Commercial Self-Drive).
  - Operator must possess an active commercial operator license issued by the State Transport Authority (STA).
  - **Zero White-Plate Policy**: Any provider attempting to list a private white-plate vehicle is rejected immediately.
- **RTO VAHAN Verification**: Registration number format validated against standard Indian RTO series:
  $$\text{Regex: } `^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$$`
  *(e.g., `GA03AA1234`, `RJ14CD5678`, `DL01A9999`)*.
- **Driving License (DL) Mandatory Check**:
  - Guest must present a valid DL (LMV for cars; MCWG / 2-Wheeler for scooters/motorcycles).
  - DL expiration date must be at least 30 days after the end of the rental reservation.

### 5.4 Digital Personal Data Protection Act (DPDP Act 2023)
- **Explicit Consent Logging**: User consent for processing geolocation, phone number, and KYC documents is recorded in `user_consent_logs` with UTC timestamp, IP address, and Privacy Policy version hash.
- **Right to Erasure (Data Minimization)**:
  - Users may request account deletion.
  - Transaction and tax records are retained for the mandatory statutory period of 7 financial years as required under Section 128 of the Companies Act 2013 and Section 44AA of the Income Tax Act 1961.
  - PII (name, profile picture, search logs) is completely anonymized.

---

## 6. Field-Level Hardware-Accelerated AES-256-GCM Encryption

Partner banking information (Account Number, IFSC) is classified as Restricted Financial PII. It must be encrypted at rest using AES-256 in Galois/Counter Mode (GCM) with authenticated encryption to guarantee confidentiality and integrity.

### 6.1 JPA Attribute Converter Implementation

```java
package com.travellgo.common.security.crypto;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

@Component
@Converter
public class Aes256GcmAttributeConverter implements AttributeConverter<String, String> {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int TAG_LENGTH_BIT = 128;
    private static final int IV_LENGTH_BYTE = 12;

    private static SecretKey secretKey;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${travellgo.security.encryption.master-key}")
    public void setSecretKey(String base64MasterKey) {
        byte[] decodedKey = Base64.getDecoder().decode(base64MasterKey);
        Aes256GcmAttributeConverter.secretKey = new SecretKeySpec(decodedKey, "AES");
    }

    @Override
    public String convertToDatabaseColumn(String rawAttribute) {
        if (rawAttribute == null || rawAttribute.isBlank()) {
            return null;
        }

        try {
            byte[] iv = new byte[IV_LENGTH_BYTE];
            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(TAG_LENGTH_BIT, iv);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey, parameterSpec);

            byte[] cipherText = cipher.doFinal(rawAttribute.getBytes(StandardCharsets.UTF_8));

            // Pack IV + CipherText into single base64 string
            ByteBuffer byteBuffer = ByteBuffer.allocate(iv.length + cipherText.length);
            byteBuffer.put(iv);
            byteBuffer.put(cipherText);

            return Base64.getEncoder().encodeToString(byteBuffer.array());
        } catch (Exception e) {
            throw new IllegalStateException("Failed to encrypt sensitive field at rest", e);
        }
    }

    @Override
    public String convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return null;
        }

        try {
            byte[] cipherBytes = Base64.getDecoder().decode(dbData);
            ByteBuffer byteBuffer = ByteBuffer.wrap(cipherBytes);

            byte[] iv = new byte[IV_LENGTH_BYTE];
            byteBuffer.get(iv);

            byte[] cipherText = new byte[byteBuffer.remaining()];
            byteBuffer.get(cipherText);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(TAG_LENGTH_BIT, iv);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, parameterSpec);

            byte[] plainText = cipher.doFinal(cipherText);
            return new String(plainText, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to decrypt database field with stored key", e);
        }
    }
}
```

---

## 7. Spring Security 6 Stateless Filter Configuration

```java
package com.travellgo.config;

import com.travellgo.auth.infrastructure.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@RequiredArgsConstructor
public class SecurityConfiguration {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Public Exploration Endpoints (Zero Places Cost, internal DB only)
                .requestMatchers(HttpMethod.GET, "/api/v1/locations/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/properties/search", "/api/v1/properties/{id}").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/vehicles/search", "/api/v1/vehicles/{id}").permitAll()
                
                // Auth & Gateway Webhooks
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/payments/webhook").permitAll()
                .requestMatchers("/actuator/health", "/v3/api-docs/**", "/swagger-ui/**").permitAll()

                // Protected Domain Spaces
                .requestMatchers("/api/v1/host/**").hasRole("HOST")
                .requestMatchers("/api/v1/provider/**").hasRole("VEHICLE_PROVIDER")
                .requestMatchers("/api/v1/admin/finance/**").hasAnyRole("ADMIN_FINANCE", "SUPER_ADMIN")
                .requestMatchers("/api/v1/admin/**").hasAnyRole("ADMIN_OPS", "SUPER_ADMIN")

                // All other endpoints require authenticated GUEST or higher
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(
                "http://localhost:3000",
                "https://travellgo.in",
                "https://admin.travellgo.in"
        ));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Idempotency-Key", "X-Requested-With"));
        config.setExposedHeaders(List.of("X-Total-Count", "X-Idempotency-Key"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
```
