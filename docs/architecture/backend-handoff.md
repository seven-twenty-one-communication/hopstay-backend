# Indian Travelgo — Backend Handoff & State Ownership Contract

**Document Status:** Architecture & API Handoff Baseline  
**Purpose:** Establish an unambiguous contract between Frontend (Mobile + Web) and Backend (Java 21 Spring Boot) engineers so UI/UX and API implementation can proceed in parallel without rework or security/financial bugs.

---

## 1. Golden Rule of State Ownership

> **Backend owns all truth, money, locks, permissions, and catalog records. Frontend owns only presentation, draft inputs, optimistic UI hints, and local navigation.**

### State Ownership Matrix

| Domain | Backend-Owned State (Authoritative) | Frontend Presentation State (Ephemeral / Derived) |
|---|---|---|
| **Authentication & Roles** | User record, verified email/phone, JWT/session validity, granted roles (`ROLE_GUEST`, `ROLE_HOST`, `ROLE_VEHICLE_PROVIDER`, admins), consent audit trail | Active UI mode ("Traveller" vs "Partner" view), OTP resend countdown timer display, form input values |
| **Locations & Maps** | Curated states, cities, destinations, attractions, coordinates (`lat`, `lng`), provenance | Map zoom/pan viewport, selected map pin highlight, recent search history stored locally |
| **Property Catalog** | Listing status (`DRAFT`, `UNDER_REVIEW`, `PUBLISHED`, `SUSPENDED`), verified attributes, host metadata, media URLs | Active photo index in carousel, expanded/collapsed description toggle, active category filter pill |
| **Availability & Locks** | Nightly calendar availability, min/max stay rules, Redis Redlock checkout hold (`lockExpiresAt`) | Countdown timer UI (`09:42` remaining), disabled dates greyed out in calendar |
| **Pricing & Taxes** | Base nightly tariff, festival/weekend overrides, cleaning/extra guest fees, GST (Section 9(5) / applicable slab), platform fee, total `BIGINT` paise | Formatted INR display (`₹4,299`), itemized accordion expand/collapse |
| **Bookings** | Booking state machine (`PENDING_PAYMENT`, `AWAITING_HOST`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `EXPIRED`), booking reference (`TG-...`), cancellation refund eligibility | Navigation transition to Confirmation screen **only after** `bookingStatus` is `CONFIRMED` or `AWAITING_HOST` |
| **Payments & Webhooks** | Gateway order ID, payment status (`CREATED`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `REFUNDED`), webhook signature verification, ledger entries | Loading spinner / "Verifying with your bank..." state while polling backend |
| **Wishlist** | Saved property/destination IDs per user | Optimistic heart animation while `POST`/`DELETE` is in flight |
| **Ask Me AI** | Conversation threads, grounded DB lookups, structured response blocks, rate limits | Streaming/typing indicator, local draft message text, quick-reply chip tap state |
| **Partner & Vendor Onboarding** | Application status (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`), uploaded S3 document keys, commission tier (`0%` initial for local vendors; proposed/open for stays) | Multi-step wizard progress bar, client-side file size/MIME pre-check before presigned S3 `PUT` |

---

## 2. Parallel Work Contract (Frontend & Backend Teams)

To unblock parallel development across Mobile, Web, and Backend:

### Step 1: Contract Freeze & Mock Server
- Frontend builds strictly against the JSON schemas in [Proposed API Contracts](api-contracts.md).
- Until a domain's Spring Boot controller is merged, Frontend uses MSW (Mock Service Worker on Web) / typed mock fixtures (Mobile) matching the exact DTO field names, `paise` integer types, and error envelopes.

### Step 2: Existing vs. Proposed Endpoint Boundary
Backend already has scaffolded/implemented endpoints in two modules:
- **Implemented / Scaffolded (Phase 1 & 2):**
  - `IdentityController` (`/api/v1/auth/otp/request`, `/api/v1/auth/otp/verify`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`, `/api/v1/users/me`, `/api/v1/users/me/profile`, `/api/v1/users/me/role-requests`, `/api/v1/users/me/consents/{type}`)
  - `LocationController` (`/api/v1/locations/autocomplete`, `/api/v1/locations/destinations`, `/api/v1/locations/destinations/{slug}`, `/api/v1/locations/nearby-attractions`)
- **Proposed API Contracts (Not Yet Implemented):**
  - Property Search, Property Details, Availability, Pricing Quote, Booking, Payment, Payment Webhooks, Wishlist, Trips, Ask Me, Local Vendors, Vendor Onboarding, Partner Onboarding, Notifications.

### Step 3: Non-Negotiable Backend Guarantees Required by UI
1. **No Floating-Point Currency:** Every monetary field ends with `Paise` (e.g., `baseNightlyPaise`, `totalPayablePaise`) and is a JSON integer (`long` in Java).
2. **Consistent Error Envelope:** All `4xx`/`5xx` errors return `{ timestamp, status, code, message, fieldErrors?, traceId }` so Frontend never parses raw Spring Boot Whitelabel errors or stack traces.
3. **Server-Driven Enum Labels / Codes:** Backend owns canonical enum codes (`STAY_TYPE`, `BOOKING_STATUS`, `CANCELLATION_POLICY`, `VENDOR_CATEGORY`). Frontend maps codes to localized labels.
4. **Pagination Envelope:** All list endpoints (`search`, `trips`, `wishlist`, `vendors`, `notifications`) return a uniform `{ items, page, size, totalElements, totalPages, hasNext }` structure (or cursor equivalent where specified).
5. **Booking Confirmation Gate:** `POST /api/v1/bookings` creates an awaiting-payment/hold booking (`PENDING_PAYMENT`); it **never** marks a booking `CONFIRMED` without backend payment reconciliation or explicit host acceptance flow.

---

## 3. Handoff Acceptance Checklist (Per Endpoint)

Before any backend endpoint is marked ready for frontend integration:
- [ ] Request/Response DTOs match OpenAPI/Swagger (`/swagger-ui.html`) and `api-contracts.md`.
- [ ] Validation annotations (`@Valid`, `@Min`, `@Max`, `@NotBlank`) return `400 BAD_REQUEST` with `fieldErrors`.
- [ ] Role & ownership authorization enforced via Spring Security (`@PreAuthorize` + service-layer ownership checks).
- [ ] Rate limiting applied on public/expensive endpoints (`otp/request`, `askme/messages`, `bookings`).
- [ ] Integration test passes against PostgreSQL + Redis Testcontainers.

---

## 4. Cross-References

- [Proposed API Contracts (18 Domains)](api-contracts.md)
- [Data Model Overview](data-model-overview.md)
- [Integration Requirements](integration-requirements.md)
