# Profile & Settings Screen Specification (Tab 5)

> **Document Scope:** Root screen of Bottom Navigation Tab 5 (`Profile`) — Traveller Profile Card, Account Settings, Preferences, Partner Onboarding Entry Points (separate flows for Accommodation Partners vs Local Service Vendors), Legal Pages (Privacy Policy, Terms & Conditions), and Logout.  
> **Critical Compliance Guardrail:** Ordinary travellers do NOT have any mandatory Aadhaar, PAN, selfie, or KYC verification section in their Profile.  
> **Related Docs:** [Navigation](./navigation.md) · [Authentication](./authentication.md) · [Notifications](./notifications.md) · [Support](./support.md)

---

## 1. Screen Purpose
Serve as the traveller's personal control centre in **Tab 5** — enabling profile editing (name, email, phone), notification & communication preferences, access to Help & Support, transparent Legal documents (Privacy Policy & Terms & Conditions), separate partner onboarding links, and secure account logout/deletion.

### Current React Native build behavior
Profile currently reads and updates the backend display name, reflects only backend-reported email/phone verification and roles, and submits distinct accommodation-partner or rental-vendor role requests. Payment methods, notification preferences, identity-document/KYC screens, legal readers, and account deletion are not represented as implemented features.

## 2. Target User
- **Signed-In Travellers:** Managing contact info, notification settings, invoices, support, or logging out.
- **Guest Users:** Signing in via OTP, reading Privacy/Terms, or contacting Support.
- **Prospective Indian Partners:** Property owners or local rental vendors exploring how to list on HopStay.

## 3. Entry Points
- Tapping **Tab 5 (`Profile`)** in the 5-tab bottom navigation bar.
- Deep link `hopstay://legal/privacy` or `hopstay://legal/terms` (pushes directly to Legal reader).

## 4. Layout & Visual Hierarchy

### 4.1 Profile Root Screen (Tab 5)
1. **Top Header & Identity Card (`#F7F4EF` Warm Cream canvas -> `#FFFFFF` card, `20px` radius):**
   - **Signed-In State:**
     - Circular Avatar with Deep Navy (`#172B3A`) background + Orange initials (`"AS"`) or uploaded photo.
     - Full Name (`"Aarav Sharma"`, `20sp` Bold `#172B3A`), Verified Phone (`"+91 98765 43210 · Verified"`), Email (`"aarav.sharma@example.in"`).
     - `Edit Profile` button (`#F36B45` outline/text).
   - **Guest State:**
     - Clean card: *"Sign in to HopStay"* + *"Manage your bookings, sync wishlists, and save Ask Me trip chats."* + Full-width `#F36B45` `Sign In / Sign Up` button.
2. **Quick Action Tiles Row (2-column grid, `#FFFFFF` cards, `16px` radius):**
   - Tile 1: `Notifications` (with unread count pill `#F36B45`) -> [`notifications.md`](./notifications.md).
   - Tile 2: `Help & Support` -> [`support.md`](./support.md).
3. **Account & Preferences Section (`#FFFFFF` grouped list with `#E5E9E8` dividers):**
   - `Personal Details` (Name, Email, Phone — **NO Aadhaar/PAN/KYC fields**).
   - `Currency & Region`: `INR (₹) · India` (read-only/display confirmation in MVP).
   - `Notification Preferences` (Push, SMS, WhatsApp trip updates, Promotional toggles).
   - `Saved Payment Methods` (informational / gateway managed note if applicable).
4. **Partner With HopStay Section (Two Separate Cards — Mandatory Separation):**
   - Card A (**Accommodation Partner**): *"List your Stay (Homestay, Villa, Hotel)"* — Primary marketplace revenue partner onboarding entry (`"Earn with HopStay · Commission structure details in partner portal"` — *exact rate TBD*).
   - Card B (**Local Service Vendor**): *"List Scooters, Bikes, Cars or Local Transport"* — Separate vendor onboarding entry (`"Free initial onboarding & 0% initial commission"` *— initial launch offer, not permanent commitment*).
   - Both cards open dedicated partner onboarding web/portal flows cleanly separated from ordinary traveller settings.
5. **Legal & Trust Section (`#FFFFFF` grouped list):**
   - `Privacy Policy`
   - `Terms & Conditions`
   - `Cancellation & Refund Policy`
   - `About HopStay` (version number e.g. `v1.0.0 (Build 104)`).
6. **Account Actions (Signed-In Only):**
   - Outlined `Log Out` button (`#172B3A`, `48px` height).
   - Subtle bottom danger link: `Delete Account` (opens confirmation flow explaining booking/tax record retention rules under Indian law).
7. **Bottom Tab Bar:** Visible with **Profile** active in `#F36B45`.

### 4.2 Account Settings / Personal Details Sub-Screen
- Editable fields:
  - `Full Name` (required, `2–80` chars)
  - `Email Address` (editable; triggers lightweight Email OTP verification if changed)
  - `Phone Number` (verified `+91` number; `"Change Number"` triggers new Phone OTP verification)
  - `City / Home Town` (optional, e.g., `"Indore, Madhya Pradesh"`)
  - `Preferred Travel Style` (optional chips: `Beaches`, `Heritage`, `Hills`, `Budget`, `Luxury`)
- Sticky `Save Changes` button (`#F36B45`).

### 4.3 Legal Pages Reader (Privacy Policy / Terms & Conditions / Cancellation Policy)
- Clean `#FFFFFF` full-screen reader with Sticky Header (`Back`, Document Title, `Last Updated: Nov 2026`), readable `15sp` `#172B3A` typography (`1.55` line height), expandable Table of Contents anchor links, and explicit Indian grievance/compliance contact details.

## 5. Components
- `TravellerProfileHeaderCard`
- `GuestSignInPromptCard`
- `ProfileQuickTilePair` (`Notifications`, `Help & Support`)
- `GroupedSettingsList` (`SettingsRowItem` with icon, label, subtitle, chevron)
- `PartnerOnboardingDualCards` (`Accommodation Partner` vs `Local Service Vendor` strictly separated)
- `LegalDocumentReaderView`
- `AccountDeletionConfirmationSheet`

## 6. User Interactions
- **Tap `Edit Profile` / `Personal Details`:** Navigates to Account Settings form.
- **Tap `Accommodation Partner` vs `Local Service Vendor`:** Opens corresponding dedicated onboarding intro sheet / partner web portal URL.
- **Tap `Privacy Policy` or `Terms & Conditions`:** Loads clean in-app legal document viewer (cached offline fallback bundled in app so legal docs are always readable!).
- **Tap `Log Out`:** Shows confirmation alert -> revokes session token -> returns to Guest Explore mode.
- **Tap `Delete Account`:** Explains impact (cancelling/retaining active bookings check, DPDP Act deletion request), requires OTP confirmation before submitting deletion request.

## 7. Navigation Behaviour
- Tab 5 root preserves the 5-tab bottom bar.
- Sub-screens (`Personal Details`, `Notifications`, `Support`, `Legal Document Reader`) hide bottom tab bar and restore it on Back.

## 8. Data Required
- User profile object (`userId`, `fullName`, `phoneNumber`, `isPhoneVerified`, `email`, `isEmailVerified`, `homeCity`, `travelPreferences[]`).
- Unread notifications badge count.
- Legal document version metadata & markdown/HTML content (`privacyPolicy`, `termsAndConditions`, `refundPolicy`).

## 9. Proposed API Dependencies
1. **Profile & Consent Scaffolding** *(Phase 01 In-Progress Backend Module per `DEVELOPMENT-STATUS.md` — exact final mobile contract to be aligned)*:
   - `GET /api/v1/users/me` *(Proposed API Contract — Not Yet Implemented / Phase 01 Scaffolding)*
   - `PATCH /api/v1/users/me` *(Proposed API Contract — Not Yet Implemented)*
2. `POST /api/v1/users/me/delete-request` *(Proposed API Contract — Not Yet Implemented)* — Initiates DPDP Act account deletion workflow.
3. `GET /api/v1/legal/documents/{type}` *(Proposed API Contract — Not Yet Implemented; bundled local fallback included)*

## 10. Loading State
- Profile header renders initials skeleton (`#E5E9E8`) while fetching `/users/me`; legal documents display subtle spinner if fetching latest update, falling back to bundled version after `2s`.

## 11. Empty State
- **Optional Fields Blank (e.g., `Email` or `Home City` not set yet):** Row displays subtle `"Add email for GST invoices"` in `#F36B45` instead of blank text.

## 12. Error State
- **Profile Update Validation / Network Error:** Inline field error or snackbar *"Couldn't save profile changes. Please check your connection."*
- **Delete Account Blocked by Active Upcoming Booking:** Crimson info sheet: *"You have an upcoming confirmed trip (#TG-2026-84921, 18–21 Dec). Please complete or cancel active trips before deleting your account."*

## 13. Success State
- Profile save triggers `#1E7E4E` toast *"Profile updated"* and updates greeting on Explore immediately.

## 14. Validation Rules
- `fullName`: `2–80` characters, non-empty.
- `email`: valid RFC email format before requesting verification.
- Changing primary phone or email requires OTP verification of the *new* contact before overwriting verified field.
- **Strict Negative Validation:** Never render or require Aadhaar, PAN, passport, or selfie inputs on traveller Profile or Personal Details.

## 15. Accessibility
- All settings rows act as single accessible list buttons (`"Notifications, 2 unread, button"`).
- Legal document headings use semantic heading hierarchy for TalkBack / VoiceOver rotor navigation.

## 16. Responsive Behaviour
- **Phones:** Vertical grouped sections (`16px` horizontal padding).
- **Tablets (`>= 768px`):** Centered single settings column (`600px` max width) over `#F7F4EF` canvas.

## 17. Acceptance Criteria
- [ ] Profile sits cleanly as **Tab 5** in the 5-tab bar.
- [ ] Guests see Sign In CTA + Help + Legal + Partner links; signed-in travellers see verified phone/email and edit controls.
- [ ] Zero Aadhaar, PAN, selfie, or identity-document KYC sections exist for ordinary travellers.
- [ ] Accommodation Partner onboarding and Local Service Vendor onboarding (with 0% initial commission note) are strictly separate entry points.
- [ ] Privacy Policy, Terms & Conditions, and Cancellation Policy are readable cleanly in-app (including offline bundled fallback).
- [ ] Logout clears session securely and Account Deletion enforces active-booking safety checks.
