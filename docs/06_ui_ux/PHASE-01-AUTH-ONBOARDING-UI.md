# Phase 1 (Dec 1–5): Design System, Auth & Onboarding UI/UX

**Goal:** Ship the shared Scapia × Airbnb design tokens, core UI primitives, Dual-Channel Auth (Phone OTP + Email), and Multi-Role Onboarding across Mobile, Web, and Backend.  
**Backend Modules:** `auth_`, `user_` (completing Phase 01/02 backend)

---

## 1. Scapia × Airbnb UX Reference

- **Scapia Pattern:** Clean, calm onboarding with a single matte-forest (`#19382F`) welcome hero card, large tap-friendly 6-digit OTP boxes, and a sleek KYC/Verification progress stepper rather than cluttered government forms.
- **Airbnb Pattern:** Frictionless modal/sheet login ("Log in or sign up"), instant phone-first entry with `+91` country pill, and a single Profile hub with a prominent **"Switch to Hosting / Ride Partner"** toggle card.

---

## 2. Screen & Route Inventory

### Mobile (`apps/mobile`)
1. **Splash & Welcome Carousel** — 3 swipeable editorial cards (*Stay in Heritage Havelis*, *Ride Legal Commercial Scooties*, *AskMe Grounded Local Guide*).
2. **Auth Bottom Sheet / Screen** — `+91` Phone input (primary) + "Continue with Email" toggle; 6-digit auto-focus OTP screen with 30s resend timer.
3. **Consent & Profile Setup** — Name, DPDP Act 2023 consent toggles, optional emergency contact.
4. **5-Tab Shell (`(tabs)`)** — `Explore`, `Saved`, `Trips`, `AskMe`, `Profile` with terracotta (`#BC654A`) active state.
5. **Profile & Role Switcher** — Verification status card (Aadhaar last-4 masked / DL status for riders) + **"List your Stay"** / **"Register Commercial Fleet"** CTA cards.

### Web (`apps/web`)
1. `/login` & Auth Modal — Centered `440px` rounded (`24px`) card matching mobile flow.
2. `/onboarding` — Role selection & basic profile setup.
3. `/account` — Profile settings, saved preferences, DPDP consent history, active sessions list (revoke devices).
4. **Global App Shell** — Sticky header + Footer + Role-based route group layouts (`/(guest)`, `/(host)`, `/(provider)`, `/(admin)`).

---

## 3. Backend Alignment (`auth_`, `user_`)

- Complete OTP challenge/verify endpoints (`POST /api/v1/auth/otp/request`, `POST /api/v1/auth/otp/verify`) with Fast2SMS / 2Factor & Amazon SES adapters.
- Refresh token rotation & revocation (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`).
- Multi-role assignment (`GUEST`, `HOST`, `VEHICLE_PROVIDER`) and `GET/PUT /api/v1/users/me`.
- Secure token storage: `httpOnly` cookie / memory on Web; `expo-secure-store` on Mobile.

---

## 4. Acceptance Criteria

- [ ] `@travellgo/design-tokens` updated with full Scapia × Airbnb color, radius, and typography tokens; consumed by both `apps/web` and `apps/mobile`.
- [ ] User can sign up/log in with Phone OTP or Email OTP on Web and Mobile.
- [ ] User can hold multiple roles (`GUEST` + `HOST`) and switch views in 1 tap.
- [ ] Zero PII or raw Aadhaar/OTP values logged.
