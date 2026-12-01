# Feature Specification: Authentication & Traveller Identity

**Feature ID:** `FEAT-01`  
**Status:** Phase 1 OTP Backend Scaffolded; Full Marketplace Session & Role Integration In Progress  
**Primary Platforms:** Mobile (React Native iOS/Android), Web (Next.js 15)  
**Primary Navigation Touchpoints:** `Profile` tab (Sign In / Sign Up / Account & Sessions), Guest Checkout Auth Gate (`Explore` -> Stay Booking / `Wishlist` / `Trips`)  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Phase 01 Auth & Identity](../04_phases/phase-01-auth-identity.md) | [API Documentation](../03_api/API-DOCUMENTATION.md) | [Security & Compliance](../01_architecture/SECURITY-AND-COMPLIANCE.md)

---

## 1. Feature Overview & Business Rules

Indian Travelgo provides frictionless, passwordless OTP-based authentication for travellers across India via **Email OTP** (Amazon SES SMTP) or **Indian Mobile Phone OTP** (2Factor REST, 10-digit Indian number or `+91` E.164 format).

### Strict Traveller Identity & Privacy Rules
1. **NO Mandatory Identity Documents for Travellers:** Ordinary travellers registering, browsing, saving wishlists, asking Ask Me AI, or booking accommodations MUST **never** be asked for Aadhaar, PAN, Passport, Driving Licence, or a live selfie during registration or standard login.
2. **Scoped Compliance Boundaries:**
   - **Accommodation Partners & Local Service Vendors:** Payout/tax/commercial compliance is handled separately during dedicated onboarding ([Partner Onboarding](partner-onboarding.md), [Vendor Onboarding](vendor-onboarding.md)) and via payment gateway compliance where legally required.
   - **Self-Drive Vehicle Rental Pickups (Post-MVP / Local Vendor Booking):** If a local rental vendor legally requires driving licence verification at vehicle handover, that requirement is strictly scoped to that rental pickup workflow — never global traveller signup.
3. **Single Identity, Multi-Role Architecture:** Every user starts with `ROLE_GUEST`. A user can hold multiple additive roles (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_VENDOR`, `ROLE_ADMIN`) under one identity without creating duplicate accounts.
4. **Explicit Consent Capture:** New registrations require explicit opt-in checkboxes for Terms of Service (`acceptTerms: true`) and Privacy Policy (`acceptPrivacy: true`), persisted with timestamp and policy version.
5. **Channel Isolation:** When the user requests an OTP on `PHONE`, only SMS/phone delivery is triggered; when `EMAIL` is chosen, only email delivery is triggered.

---

## 2. Visual & UX Direction

- **Brand Palette Alignment:** Clean `#FFFFFF` / `#F7F4EF` (Warm Cream) surfaces, `#172B3A` (Deep Navy) typography and primary headers, `#F36B45` (Primary Orange) primary CTA buttons (`Send OTP`, `Verify & Continue`), `#E5E9E8` (Soft Grey) input borders and dividers.
- **Scapia-Inspired Polish / Airbnb Usability:** Bottom-sheet or focused single-column auth card on mobile; split modal on web; large 6-digit segmented OTP input with SMS auto-read support (Android/iOS) and clear 60-second countdown timer.
- **Guest Browsing First:** Users can browse `Explore`, `Ask Me` (limited anonymous session), and property details before logging in. Authentication is requested contextually when saving to `Wishlist`, initiating a booking, accessing `Trips`, or tapping `Sign In` in `Profile`.

---

## 3. User Journeys (Mermaid Diagrams)

### 3.1 New Traveller Registration & OTP Verification (with Error & Alternate Flows)

```mermaid
flowchart TD
    A["Traveller taps Sign Up / Continue from Profile or Booking Gate"] --> B["Select Auth Channel: Phone (+91) or Email"]
    B --> C{"Client-side Format Valid?"}
    C -- "No (invalid 10-digit Indian mobile / email)" --> C1["Show inline Soft Error in #F36B45 & keep Send OTP disabled"]
    C1 --> B
    C -- "Yes" --> D["Tap 'Send OTP' -> POST /api/v1/auth/otp/request"]
    D --> E{"Backend Rate Limit & Provider Check"}
    E -- "429 Too Many Requests (>3 per 10 min)" --> E1["Show Retry-After countdown banner; suggest alternate channel (Email/Phone)"]
    E1 --> B
    E -- "502/503 Provider Delivery Failure" --> E2["Show delivery error toast; allow Switch Channel or Retry after cooldown"]
    E2 --> B
    E -- "202 Accepted (challengeId returned, 300s TTL)" --> F["Render 6-digit OTP Screen + 60s Resend Timer + Terms/Privacy Checkboxes"]
    F --> G{"User Action"}
    G -- "Wait 60s & Tap Resend OTP" --> D
    G -- "Enter 6-digit OTP & Check Terms/Privacy" --> H["Tap 'Verify & Continue' -> POST /api/v1/auth/otp/verify"]
    H --> I{"Backend OTP Validation"}
    I -- "400 Missing Terms/Privacy Consent" --> I1["Highlight required Terms & Privacy consent checkbox"]
    I1 --> F
    I -- "401/422 Wrong OTP (attempts < 5)" --> I2["Show remaining attempts count (e.g., 3 of 5 left); clear OTP boxes"]
    I2 --> F
    I -- "423 Challenge Locked (5 failed attempts) or 410 Expired (>300s)" --> I3["Invalidate challenge; show 'OTP Expired/Locked' & CTA to Request New OTP"]
    I3 --> B
    I -- "200 OK (New User Created, ROLE_GUEST assigned)" --> J["Prompt Optional Profile Details: Full Name & City (NO Aadhaar/PAN/Selfie)"]
    J -- "Save or Skip for now" --> K["Establish Authenticated Session & Return to Intended Destination (Explore / Checkout / Profile)"]
```

### 3.2 Returning Traveller Login & Multi-Session Recovery

```mermaid
flowchart TD
    A["Returning Traveller opens Login on Profile or Checkout"] --> B["Enter registered Phone (+91) or Email"]
    B --> C["POST /api/v1/auth/otp/request"]
    C --> D{"Account Status Check"}
    D -- "Rate Limited (429)" --> D1["Show cooldown timer & alternate channel option"]
    D -- "Account Suspended / Locked by Admin" --> D2["Display neutral support message with Support Ticket link (no sensitive details leaked)"]
    D -- "202 Accepted" --> E["Enter 6-digit OTP (Terms/Privacy already accepted or re-confirmed if policy version bumped)"]
    E --> F["POST /api/v1/auth/otp/verify"]
    F --> G{"Verification Result"}
    G -- "Invalid / Expired OTP" --> G1["Decrement attempts (max 5) or prompt Request New OTP after 300s expiry"]
    G1 --> E
    G -- "200 OK (JWT Access Token 15m + Refresh Token 30d)" --> H["Sync local guest Wishlist & recent Ask Me context if permitted"]
    H --> I["Check User Roles (ROLE_GUEST, optional ROLE_HOST / ROLE_VENDOR)"]
    I --> J["Redirect to intended route (Trips / Checkout / Profile with Role Switcher if applicable)"]
```

---

## 4. Functional Requirements & Edge Cases

| Rule ID | Requirement | Details |
|---|---|---|
| `AUTH-01` | OTP Challenge Constraints | 6-digit numeric OTP, `300s` expiry, maximum `5` verification attempts per `challengeId`, `60s` resend cooldown, max `3` requests per `10 minutes` per target and per IP. |
| `AUTH-02` | Security Storage | OTPs are cryptographically hashed (never stored in plaintext) and compared in constant time. |
| `AUTH-03` | Token Lifecycle | Short-lived JWT Access Token (`15 min`), rotating Refresh Token (`30 days`, HTTP-only secure cookie on Web, Secure Keychain/Keystore on React Native). |
| `AUTH-04` | Session Management | Travellers can view active devices/sessions in `Profile -> Account Security` and revoke a specific session or "Log out from all devices". |
| `AUTH-05` | No Traveller KYC | Registration and guest profile endpoints MUST reject or omit Aadhaar, PAN, passport, or selfie fields for ordinary `ROLE_GUEST` users. |
| `AUTH-06` | Policy Version Re-consent | If platform Terms or Privacy policy version increases, returning users are prompted to accept the updated version before completing login. |
| `AUTH-07` | Illustrative Sample | Phone `+91 98260 12345` *(Illustrative)* or `ananya.sharma@example.in` *(Illustrative)* receives OTP from branded Indian Travelgo sender. |

---

## 5. API Contracts

### 5.1 Scaffolded Phase 1 Endpoints (Existing Backend Implementation)

1. **`POST /api/v1/auth/otp/request`** *(Phase 1 Scaffolded — Live provider delivery verification pending)*
   - **Request:** `{ "channel": "PHONE" | "EMAIL", "target": "+919826012345" }`
   - **Success (`202 Accepted`):** `{ "challengeId": "uuid", "expiresInSeconds": 300, "resendCooldownSeconds": 60 }`
   - **Errors:** `400` invalid phone/email format, `429` rate limit exceeded, `502` upstream provider failure.

2. **`POST /api/v1/auth/otp/verify`** *(Phase 1 Scaffolded)*
   - **Request:** `{ "challengeId": "uuid", "code": "729415", "acceptTerms": true, "acceptPrivacy": true }`
   - **Success (`200 OK`):** Returns `userId`, `roles`, `isNewUser`, `accessToken`, `expiresInSeconds: 900` (and sets/issues refresh token).
   - **Errors:** `400` consent missing, `401`/`422` invalid OTP with remaining attempts, `410` expired, `423` max attempts exceeded.

### 5.2 Proposed API Contracts (Not Yet Implemented)

- **`POST /api/v1/auth/token/refresh`** — *Proposed API Contract (Not Yet Implemented)*: Rotates refresh token and returns fresh 15-min access token.
- **`POST /api/v1/auth/logout`** — *Proposed API Contract (Not Yet Implemented)*: Revokes current refresh token family.
- **`GET /api/v1/users/me/sessions`** & **`DELETE /api/v1/users/me/sessions/{sessionId}`** — *Proposed API Contract (Not Yet Implemented)*: Lists and revokes active traveller device sessions.
- **`PATCH /api/v1/users/me/profile`** — *Proposed API Contract (Not Yet Implemented)*: Updates optional traveller display name, home city (e.g., Indore), preferred language, and communication preferences (never Aadhaar/PAN/selfie).

---

## 6. Acceptance Criteria

1. A new traveller can register using only a valid Indian mobile number (`+91`) or email, a 6-digit OTP, and Terms/Privacy acceptance — with **zero** Aadhaar, PAN, or selfie prompts.
2. Entering an incorrect OTP displays remaining attempts (up to 5) and locks the challenge on the 5th failure, requiring a new OTP request.
3. Resend OTP button remains disabled with a visible countdown for 60 seconds after dispatch.
4. Requesting more than 3 OTPs within 10 minutes returns `429` with a clear retry message and offers switching between Phone and Email channels.
5. An unauthenticated user attempting to save a Wishlist item or book a stay is prompted with Auth and seamlessly returned to their exact screen/action after verification.
