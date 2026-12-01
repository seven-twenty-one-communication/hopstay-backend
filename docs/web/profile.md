# Screen Specification: Profile, Settings, Notifications & Support (`/profile`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Partner Portal](./partner-portal.md) · [Vendor Portal](./vendor-portal.md)

---

## 1. Screen Purpose

Serve as the traveller's account control centre (`/profile`, `/profile/settings`, `/profile/notifications`, `/profile/support`) for managing personal info, verified OTP contact channels, notification consents, active sessions, and support tickets—explicitly **without requiring mandatory Aadhaar, PAN, selfie, or identity-document KYC for ordinary travellers**, while offering clean entry points to become an Accommodation Partner or Local Service Vendor.

## 2. Target User

- Authenticated travellers updating preferences, checking support tickets, revoking sessions, or onboarding as a partner/vendor.
- Unauthenticated mobile/web users tapping Tab 5 (`Profile`) to sign in.

## 3. Entry Points

- Mobile Bottom Tab 5 (`Profile`).
- Desktop/Tablet User Menu → `Profile & Preferences` or `Help & Support`.

## 4. Layout & Visual Hierarchy

### Unauthenticated State (`/profile`)
- Clean Warm Cream (`#F7F4EF`) + White (`#FFFFFF`) welcome card:
  - Headline: `"Your TravelGo Profile"`
  - Subtext: `"Sign in with a quick phone or email OTP to manage trips, sync wishlists, and plan with Ask Me. No KYC documents required."`
  - Primary CTA (`#F36B45`): `Log in or Sign up` (triggers OTP flow).
  - Below: `Explore Support & FAQs`, `List Your Stay (Accommodation Partner)`, `List Local Rentals (0% Initial Commission)`.

### Authenticated State (Desktop Sidebar + Content Pane / Mobile Stacked Menu)
- **Left Navigation Rail (Desktop `280px`) / Mobile Hub Cards:**
  1. `Personal Details` (`/profile`)
  2. `Notifications & Consents` (`/profile/notifications`)
  3. `Security & Active Sessions` (`/profile/security`)
  4. `Help & Support` (`/profile/support`)
- **Right Content Area:**
  - **Profile Header Card (`#172B3A` accent or crisp `#FFFFFF`):** Avatar initials, Full Name (e.g., *Aarav Sharma*), Verified Phone (`+91 98••••3210 · Verified`), Email (`aarav@example.in`), Member Since `Nov 2026`.
  - **Personal Information Form:** `Full Name`, `Preferred Home City` (e.g., `Indore`, `Mumbai`, `Bengaluru`), `Travel Preferences` (`Pure Veg friendly`, `Quiet workation`, `Family travel`). **Explicitly NO Aadhaar, PAN, passport, or selfie upload fields.**
  - **Supply Onboarding Banner Cards (Strictly Separated):**
    - Card A: **Become an Accommodation Partner** (`Host homestays, villas & hotels` → `/partner/onboarding`).
    - Card B: **List Local Rental Services** (`Scooters, bikes, cars & transport — Free onboarding & 0% initial commission` → `/vendor/onboarding`).

## 5. Components

- `OtpSignInCard` / `OtpModal` (integrating scaffolded `POST /api/v1/auth/otp/request` and `POST /api/v1/auth/otp/verify` with `EMAIL` or `PHONE` channel + mandatory Terms & Privacy acceptance checkboxes).
- `PersonalDetailsForm` (name, secondary contact verification, home city, travel preferences).
- `NotificationTogglesList`: Granular switches for `Booking & Trip Updates (Transactional)`, `Email Receipts`, `WhatsApp Trip Alerts (Opt-in)`, `Travel Inspiration & Offers (Marketing Opt-in)`.
- `ActiveSessionsTable`: Lists browser/device, city/IP summary, last active timestamp, and `Sign out this device` / `Sign out all other devices`.
- `SupportTicketPanel`: Create support ticket (linked optionally to a Booking Ref `TG-STAY-XXXX`), view open/resolved tickets, 24×7 India support helpline & grievance contact.
- `SupplyEntryCards` (Partner vs Vendor distinct callouts).

## 6. User Interactions

- Editing `Full Name` or preferences enables `Save Changes` (`#F36B45`).
- Adding or updating secondary email/phone triggers OTP verification (`POST /api/v1/auth/otp/request`) before switching primary verified contact.
- Toggling notification consent switches updates immediately with optimistic UI and timestamped audit confirmation.
- Clicking `Raise a Support Ticket` opens structured form (`Topic`: Booking Issue / Refund Query / Property Concern / Technical Issue, optional `Booking Ref`, `Description`).
- Clicking `Log out` revokes current session and redirects cleanly to `/`.

## 7. Navigation Behaviour

- Sub-sections update clean routes (`/profile`, `/profile/notifications`, `/profile/security`, `/profile/support`) on desktop and push/back cleanly on mobile.
- Clicking `Switch to Partner Portal` (if `PARTNER` role active) routes to `/partner`; `Switch to Vendor Portal` (if `VENDOR` role active) routes to `/vendor`.

## 8. Data Required

- User profile (`userId`, `fullName`, `phoneNumber`, `phoneVerified`, `email`, `emailVerified`, `roles[]`, `preferredCity`, `travelPreferences[]`, `createdAt`).
- Consent & Notification settings (`transactionalEmail`, `transactionalSms`, `whatsappUpdates`, `marketingOptIn`).
- Active sessions (`sessionId`, `deviceLabel`, `lastActiveAt`, `isCurrent`).
- Support tickets (`ticketId`, `subject`, `bookingRef`, `status`, `updatedAt`, `messages[]`).

## 9. Proposed API Dependencies

- **Scaffolded Phase 1 Endpoints (Implemented/In-Progress):**
  - `POST /api/v1/auth/otp/request` (`channel`: `EMAIL` | `PHONE`, `target`)
  - `POST /api/v1/auth/otp/verify` (`challengeId`, `code`, `acceptTerms`, `acceptPrivacy`)
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/users/me`, `PATCH /api/v1/users/me` — profile & travel preferences.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/users/me/consents`, `PATCH /api/v1/users/me/consents` — notification & privacy consents.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/auth/sessions`, `DELETE /api/v1/auth/sessions/{sessionId}` — session revocation.
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/support/tickets`, `POST /api/v1/support/tickets` — traveller support center.

## 10. Loading State

- Soft Grey (`#E5E9E8`) form skeletons for profile fields and toggle rows.
- Saving button transitions to `"Saving..."` with disabled state until server returns `200 OK`.

## 11. Empty State

- **No Support Tickets yet:** `"No active support tickets. Need help with an upcoming trip? Browse FAQs or start a conversation."` + `Create Support Ticket` button.

## 12. Error State

- OTP rate-limit (`429`): `"Too many OTP requests. Please wait before requesting another code (60s cooldown / max 3 per 10 mins)."`
- Invalid OTP (`400`): `"Invalid verification code. X attempts remaining."`
- Profile update failure: inline banner preserving unsaved user edits so nothing is lost.

## 13. Success State

- Saved profile / consent / ticket submission displays non-blocking success toast (`"Profile updated"` / `"Ticket #TG-SUP-402 created"`).

## 14. Validation Rules

- `Full Name`: `2`–`80` chars.
- `Phone`: 10-digit Indian mobile or `+91` E.164 format.
- `Email`: valid RFC email format.
- OTP verification requires `6`-digit numeric code + explicit `acceptTerms` and `acceptPrivacy` consent on registration.
- Support ticket description: `20`–`2000` chars.
- **Strict Policy Validation:** Profile forms MUST NOT contain mandatory Aadhaar, PAN, passport, or selfie KYC fields for ordinary traveller accounts.

## 15. Accessibility

- Toggle switches use native `<button role="switch" aria-checked="true|false">` with clear visible labels.
- OTP input supports 6-digit paste, SMS autofill (`autocomplete="one-time-code"`), and clear error announcements.
- Active session table converts to accessible definition cards on mobile.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** Left sticky sub-nav (`280px`) + right structured form cards (`max-width: 760px`).
- **Tablet (`768px–1279px`):** Horizontal sub-tab strip at top + centered form cards.
- **Mobile Web (`<768px`):** Profile summary header + clean vertical navigation list (`Personal Details`, `Notifications`, `Security`, `Support`, `Partner & Vendor Portals`, `Log out`) drilling into sub-screens with `← Back` header; 5-tab mobile bottom nav visible (`Profile` highlighted at position 5).

## 17. Acceptance Criteria

- [ ] Ordinary traveller registration and profile management require ZERO Aadhaar, PAN, selfie, or ID-document uploads.
- [ ] OTP sign-in integrates accurately with `POST /api/v1/auth/otp/request` and `POST /api/v1/auth/otp/verify` (`EMAIL` or `PHONE`, 60s resend cooldown, terms/privacy checkboxes).
- [ ] Notification consents, active session revocation, and support ticket creation work end-to-end.
- [ ] Accommodation Partner onboarding and Local Service Vendor onboarding appear as two distinct entry points.
- [ ] Mobile bottom navigation displays `Profile` accurately at position 5.
