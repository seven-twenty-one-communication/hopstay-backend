# Authentication & Onboarding Screens Specification

> **Document Scope:** Splash, Welcome, 3-Slide Onboarding, Phone/Email OTP Login, OTP Verification, Resend OTP, Session Management, and Logout.  
> **Critical Compliance Rule:** **NO mandatory Aadhaar, PAN, selfie, or identity-document KYC** for ordinary traveller registration or login. Travellers authenticate solely via OTP (Phone `+91` or Email) plus Terms & Privacy consent.  
> **Related Docs:** [Navigation](./navigation.md) · [API Documentation](../03_api/API-DOCUMENTATION.md#L66-L95) · [Development Status](../DEVELOPMENT-STATUS.md)

---

## 1. Screen Purpose
Provide a fast, trustworthy, low-friction Indian onboarding and passwordless OTP authentication experience that lets travellers either browse immediately as guests or sign in within 20 seconds using their Indian mobile number (`+91`) or email address.

### Current React Native build behavior
The current UI supports phone OTP only, requires an explicit Terms and Privacy consent checkbox, and offers guest browsing. Email OTP, OTP resend/timer, secure token persistence, and automated resumption of a protected action are not implemented. Auth opened from a protected screen keeps that screen mounted; after signing in, the user returns and retries the action.

## 2. Target User
- **New Indian / Inbound Travellers:** Discovering stays or local services for the first time.
- **Returning Travellers:** Re-authenticating after token expiry, device switch, or explicit logout.
- **Intent-Driven Guests:** Users who browsed as guests and tapped `Reserve`, `Trips`, or `Wishlist Sync`.

## 3. Entry Points
- **Cold Launch (Unauthenticated):** `Splash` -> `Welcome / Onboarding` (first install) or `Explore` (returning guest).
- **Protected Action Gate:** Tapping `Reserve`, `Trips -> Sign In`, `Wishlist -> Sign In to Sync`, or `Profile -> Sign In / Create Account`.
- **Expired Session Interceptor:** Backend returns `401 Unauthorized` when refresh token is invalid/revoked -> graceful Auth Modal preserving user's return route.

## 4. Layout & Visual Hierarchy

> **Current mobile brand:** Use Hopstay and the palette in `mobile-overview.md` / `apps/mobile/src/theme/stitch.ts`. Historical HopStay examples and technical identifiers below do not change the approved visible app brand.

### 4.1 Splash Screen
- **Canvas:** Full-bleed Deep Navy (`#172B3A`) background with subtle warm radial glow (`#F36B45` at `12%` opacity).
- **Centerpiece:** Hopstay wordmark and emblem in White (`#FFFFFF`) and Primary Terracotta (`#A6331B`), tagline *"Stay. Explore. Ride. Discover."* in warm alabaster (`#FBF9F6`).
- **Footer:** Discrete version tag (`v1.0`) or subtle loading indicator if session check exceeds `500ms`.

### 4.2 Welcome & 3-Slide Onboarding (First Launch Only)
- **Top Bar:** Right-aligned `Skip` text button (`#172B3A`, `14sp` Medium).
- **Visual Hero (`55%` height):** Full-width rounded card (`20px` radius) featuring curated Indian travel photography (Slide 1: Udaipur courtyard haveli; Slide 2: Ask Me planning a Goa weekend; Slide 3: Coastal scooter & heritage trail discovery).
- **Copy Block (`25%` height):**
  - Slide 1: *"Verified stays across India"* — Homestays, villas & heritage havelis with clear INR pricing.
  - Slide 2: *"Ask Me, your local trip planner"* — Grounded itineraries & real availability in seconds.
  - Slide 3: *"Scooters, bikes & local rides"* — Discover verified nearby vendors with zero hidden fees.
- **Bottom Controls (`20%` height):**
  - 3-dot pager indicator (`#F36B45` active pill `20px`, `#E5E9E8` inactive `8px`).
  - Full-width Primary Orange (`#F36B45`) button: `Continue with Phone or Email` (`Next` on slides 1–2, or direct CTA on all slides).
  - Secondary ghost link: `Browse as Guest`.

### 4.3 Login / Phone & Email Entry Screen
- **Canvas:** Warm Cream (`#F7F4EF`) top header transitioning into White (`#FFFFFF`) bottom sheet/card (`24px` top radius).
- **Header:** Back/Close button (`44×44pt`), Hopstay mini-mark, Headline: *"Welcome to Hopstay"* (`24sp` Bold), Subhead: *"No passwords or ID uploads needed — just a quick OTP."*
- **Channel Switcher Segmented Control:** Two tabs on `#F7F4EF` pill (`Phone` | `Email`), active tab in `#FFFFFF` with `#172B3A` text.
- **Phone Input (Default):** Fixed `+91` Indian flag prefix chip (`#F7F4EF`, `1px` `#E5E9E8`) + 10-digit numeric input (`48px` height, `12px` radius).
- **Email Input (Alternate Tab):** Single email address input (`keyboardType="email-address"`).
- **Consent Checkbox Row:** Mandatory unchecked-by-default or explicit tap checkbox: *"I agree to HopStay's [Terms & Conditions] and [Privacy Policy]."* (Links open in-app legal sheet without losing entered phone/email).
- **Primary CTA:** Full-width `#F36B45` button `Send OTP` (`48px` height, `#FFFFFF` `16sp` SemiBold).
- **Secondary Action:** `Continue as Guest` (only when opened from Onboarding/Profile, hidden if triggered from `Reserve` checkout gate — replaced with `Cancel and return to stay`).

### 4.4 OTP Verification Screen
- **Header:** Back arrow, title *"Verify your number"* (or *"Verify your email"*), helper line: *"Enter the 6-digit code sent to **+91 98765 43210**"* with an inline `Edit` link in `#F36B45`.
- **OTP Input:** 6 individual `48 × 54px` boxes (`12px` radius, `#FFFFFF` fill, `1.5px` `#E5E9E8` border, active box `#F36B45` border), supporting OS SMS autofill (`oneTimeCode` / SMS Retriever).
- **Resend & Timer Row:** `"Resend OTP in 00:54"` countdown (60s cooldown); turns into active `#F36B45` button `Resend OTP` at `00:00`.
- **Attempt Indicator:** Subtle warning caption if attempts remaining `<= 2` (max 5 attempts per challenge).
- **Primary CTA:** `Verify & Continue` (`#F36B45`), auto-submits when 6th digit is entered if consent was already accepted.

## 5. Components
- `BrandSplashLogo` — Vector HopStay mark + animated warm accent.
- `OnboardingCarousel` — Horizontal paged carousel with accessibility slide announcement.
- `AuthChannelTabs` — `PHONE` / `EMAIL` segmented toggle.
- `IndianPhoneField` — `+91` locked country badge + auto-formatting `XXXXX XXXXX`.
- `OtpSixDigitInput` — 6-cell code input with paste & SMS autofill support.
- `LegalConsentCheckbox` — Accessible checkbox with tappable Terms & Privacy links.
- `ResendCountdownTimer` — 60-second timer synced to monotonic clock (`Date.now()`).

## 6. User Interactions
- Tapping `PHONE` or `EMAIL` resets field errors and switches keyboard type immediately.
- Entering 10 digits enables `Send OTP` (provided consent checkbox is checked, or tapping `Send OTP` highlights consent if unchecked).
- Pasting a 6-digit code into cell 1 distributes all 6 digits across cells 1–6 and triggers verification.
- Tapping `Edit` next to the masked phone/email navigates back with the previous input retained.
- Tapping `Logout` inside Profile triggers a confirmation dialog (*"Sign out of HopStay? Your saved trips remain safe on your account."*), clears tokens from Keychain/Keystore, and returns to `Explore`.

## 7. Navigation Behaviour
- **Auth as Stack vs Modal:**
  - From Onboarding: stack push; upon verification, `reset()` navigation stack to `MainTabs` (`ExploreTab`).
  - From Checkout / Wishlist / Trips gate: presented as a vertical modal; upon verification, dismisses modal and executes `pendingIntent` (e.g., navigates directly into `BookingFlow`).
- **Back Button on OTP Screen:** Returns to Phone/Email entry (never exits the app).

## 8. Data Required
- Local Onboarding Flag: `hasCompletedOnboarding: boolean` (AsyncStorage / MMKV).
- Auth Challenge State (ephemeral in-memory):
  - `channel`: `"PHONE"` | `"EMAIL"`
  - `target`: `"+919876543210"` or `"aarav.sharma@example.in"`
  - `challengeId`: UUID string from backend
  - `expiresInSeconds`: `300`
  - `resendCooldownSeconds`: `60`
  - `attemptsUsed`: `0..5`
- Persisted Session (SecureStore / Keychain / EncryptedSharedPreferences):
  - `accessToken` (15-min JWT), `refreshToken` (30-day), `userId`, `fullName`, `phoneNumber`, `email`.

## 9. Proposed API Dependencies

### Implemented / In-Progress Phase 01 Contracts (per `API-DOCUMENTATION.md`)
1. **Request OTP** — `POST /api/v1/auth/otp/request` *(Phase 01 In-Progress Backend Contract)*
   - Request: `{ "channel": "PHONE", "target": "+919876543210" }` (or `"EMAIL"`)
   - Response (`202 Accepted`): `{ "challengeId": "12e45678-...", "expiresInSeconds": 300 }`
   - Rules: 300s expiry, 5 verification attempts, 60s resend cooldown, rate-limited to 3 requests per 10 minutes per target and IP.
2. **Verify OTP** — `POST /api/v1/auth/otp/verify` *(Phase 01 In-Progress Backend Contract)*
   - Request: `{ "challengeId": "12e45678-...", "code": "729415", "acceptTerms": true, "acceptPrivacy": true }`
   - Response (`200 OK`): Returns authenticated session tokens and user profile summary.

### Proposed Supporting Session Contracts
3. **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/auth/token/refresh` — Exchanges valid refresh token for rotated `accessToken` + `refreshToken`.
4. **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/auth/logout` — Revokes current device refresh token on backend and clears local secure storage.

## 10. Loading State
- **Splash:** App checks SecureStore for existing token (`< 300ms` local read) and optionally runs silent refresh (`max 2.5s` timeout before falling back to Guest `Explore` or Login).
- **Send OTP CTA:** Button disables, displays inline spinner + `"Sending code..."`, prevents double-tap.
- **Verify OTP CTA:** 6 boxes lock in `#F7F4EF`, spinner shows `"Verifying..."` until `200 OK` or error arrives.

## 11. Empty State
- Fresh login screen shows clean placeholder `"98765 43210"` (Phone) or `"name@example.com"` (Email) and neutral unchecked consent box.
- No Aadhaar/PAN/selfie fields or empty KYC banners are ever rendered.

## 12. Error State
- **Invalid Phone / Email Format:** Inline crimson (`#C93B3B`) message below field (*"Enter a valid 10-digit Indian mobile number starting with 6–9."*).
- **Missing Consent:** Shake animation on consent row + message *"Please accept the Terms & Privacy Policy to continue."*
- **Wrong OTP (`400` / `401`):** Boxes flash `#C93B3B` border, clear or keep focus at last box, show `"Incorrect OTP. 3 attempts remaining."`
- **OTP Expired (`410` / expired code):** `"This code has expired. Tap Resend OTP for a new 6-digit code."`
- **Max Attempts Exceeded (5/5) or Rate Limit (`429`):** Lock verify button for the current challenge and display `"Too many requests. Please wait a few minutes before requesting a new OTP."`
- **Network Offline:** Non-blocking banner at top: *"No internet connection. Check your mobile data or Wi-Fi and try again."*

## 13. Success State
- **OTP Sent (`202`):** Brief haptic feedback (`notificationSuccess`), smooth transition to OTP screen with 60s countdown running.
- **OTP Verified (`200`):** Securely persist tokens, show crisp `0.4s` green checkmark feedback (*"Signed in as Aarav"* or *"Welcome to HopStay"*), and transition to `Explore` or resume `pendingIntent`.
- **New Traveller Profile Completion (Lightweight):** If `fullName` is blank on first login, show an optional/quick 1-field bottom sheet (*"What should hosts call you?"* — Full Name + optional Email) with `Save` and `Skip for now` — **zero KYC documents**.

## 14. Validation Rules
- **Phone (`channel = PHONE`):** Strip spaces/hyphens; must match `^(\+91)?[6-9]\d{9}$`; normalize to `+91XXXXXXXXXX` before calling API.
- **Email (`channel = EMAIL`):** Standard RFC email regex, trimmed & lowercased, max `254` chars.
- **OTP Code:** Exactly `6` numeric digits (`^\d{6}$`).
- **Consent:** `acceptTerms === true && acceptPrivacy === true` strictly required before `otp/verify` submission.
- **Resend Throttle:** Client enforces `60s` countdown matching backend cooldown; server enforces 3 requests / 10 min.

## 15. Accessibility
- All interactive elements meet `48 × 48 dp` minimum touch area.
- Screen reader labels: `"Country code India plus 91"`, `"10-digit mobile number input"`, `"Digit 1 of 6"`, `"Resend OTP available in 42 seconds"`.
- Error messages use `accessibilityLiveRegion="polite"` so TalkBack / VoiceOver announces validation failures immediately.
- Contrast: `#FFFFFF` text on `#F36B45` button uses Bold/SemiBold `16sp+` (large-text AA compliant); body text `#172B3A` on `#FFFFFF` / `#F7F4EF` exceeds `11:1` contrast.

## 16. Responsive Behaviour
- **Small Phones (`320–360px` width):** OTP boxes shrink proportionally from `48px` to `42px` width with `6px` gap so all 6 fit on one row without horizontal scroll.
- **Keyboard Avoidance:** `KeyboardAvoidingView` / `adjustResize` keeps the `Send OTP` / `Verify` button visible above the numeric keypad.
- **Tablets / Foldables (`>= 600px`):** Auth card centers in a `460px` max-width column over Warm Cream (`#F7F4EF`) canvas.

## 17. Acceptance Criteria
- [ ] First-time user sees Splash -> 3-slide Onboarding -> `Continue with Phone or Email` or `Browse as Guest`.
- [ ] Phone login accepts 10-digit Indian numbers starting with `6–9` and normalizes to `+91`.
- [ ] Email login works via `channel: "EMAIL"` using `POST /api/v1/auth/otp/request`.
- [ ] OTP screen enforces 6 digits, shows 60s resend cooldown, handles 5-attempt limit, and respects 300s expiry.
- [ ] `acceptTerms` and `acceptPrivacy` must both be checked before verification succeeds.
- [ ] No Aadhaar, PAN, passport, or selfie upload screen is shown to ordinary travellers at any point.
- [ ] Logging out clears tokens from secure storage and returns user to guest Explore mode cleanly.
