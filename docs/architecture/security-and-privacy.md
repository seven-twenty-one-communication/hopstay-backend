# Indian Travelgo — Security and Privacy Architecture

**Document Status:** Architecture & API Handoff Baseline  
**Regulatory Context:** India Digital Personal Data Protection Act (DPDPA) principles, RBI/Payment Gateway guidelines, TRAI DLT, and OWASP ASVS Level 2 targets.

---

## 1. Identity & Data Minimization (No Traveller KYC Rule)

- **Ordinary Travellers (`ROLE_GUEST`):** Register and sign in solely with Email or `+91` Phone OTP. **TravelGo MUST NEVER require Aadhaar, PAN, passport numbers, selfies, or identity-document uploads during traveller onboarding or ordinary booking.**
- **Partner & Vendor Payout Compliance:** Financial/payout compliance (e.g., bank account, GSTIN/PAN where legally required for payouts/tax TDS under Indian law, or commercial vehicle permits for local rental vendors) is isolated strictly to **Partner Onboarding** and **Vendor Onboarding** flows and handled under payment-provider/legal compliance workflows.
- **Sensitive Document Handling (Partners/Vendors):** Uploaded documents reside in a **private S3 bucket** with KMS server-side encryption and are accessed only via short-lived admin-authenticated presigned `GET` URLs — never public CDN URLs.

---

## 2. Authentication, Session & Token Security

1. **OTP Security (`IdentityAuthService`):**
   - 6-digit OTPs are cryptographically hashed before storage (`auth_otp_challenges.code_hash`).
   - Max 5 verification attempts per challenge; exponential throttling per IP and target phone/email.
2. **JWT & Refresh Token Rotation:**
   - Short-lived Access JWT (`15 min`), signed with asymmetric keys or strong HMAC rotated via environment secrets.
   - Opaque Refresh Tokens hashed in `auth_refresh_tokens` with **reuse detection**: presenting a previously consumed refresh token immediately revokes the entire `auth_sessions` family.
3. **Client Storage:**
   - **Mobile:** Refresh tokens stored exclusively in OS hardware-backed keystore (`expo-secure-store`). Never in `AsyncStorage` or `MMKV`.
   - **Web:** Refresh tokens stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies via Next.js BFF or API domain; never in `localStorage`.

---

## 3. Authorization & Ownership Enforcement

- Every protected endpoint enforces **both**:
  1. **Role check** (`@PreAuthorize`) — e.g., `ROLE_HOST`, `ROLE_VEHICLE_PROVIDER`, `ROLE_ADMIN_OPS`.
  2. **Resource ownership / state check** in the service layer — e.g., a guest can only read/cancel their own `bookingId`; a host can only edit properties they own; unapproved `DRAFT` properties are never returned by public search endpoints.
- **Exact Property Address Privacy:** Street-level address and host direct phone number are masked (`"Near Anjuna Church, North Goa"`) until `bookingStatus === 'CONFIRMED'`.

---

## 4. Payment & Financial Integrity

- All webhook endpoints verify raw-body HMAC signatures and reject mismatched or replayed event IDs.
- Payment amounts are validated server-side against `book_bookings.total_payable_paise`; client-submitted totals are always ignored.
- Double-entry / immutable ledger records prevent silent balance tampering.

---

## 5. Privacy, Consent & AI Safety

- **Consent Versioning:** `user_consents` records timestamped, IP-logged `TERMS` and `PRIVACY` acceptance with policy versions.
- **Location Consent:** Precise GPS (`ACCESS_FINE_LOCATION` / browser Geolocation) is strictly opt-in upon user action (*"Near me"*) and is never collected in the background.
- **Ask Me AI Privacy:** User prompts sent to external LLM adapters must strip PII (never send user phone numbers, emails, booking IDs, or payment details to the LLM provider). Users can delete their Ask Me threads (`DELETE /api/v1/askme/threads/{threadId}`).

---

## 6. Cross-References

- [Backend Handoff & State Ownership](backend-handoff.md)
- [Integration Requirements](integration-requirements.md)
- [Existing Security Baseline](../01_architecture/SECURITY-AND-COMPLIANCE.md)
