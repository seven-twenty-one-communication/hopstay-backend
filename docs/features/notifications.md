# Feature Specification: Notifications & Transactional Communications

**Feature ID:** `FEAT-11`  
**Status:** Proposed / Phase 09 Operations Baseline (OTP Email/SMS Adapters Scaffolded in Phase 01)  
**Primary Platforms:** Mobile Push (FCM/APNs), Web In-App Bell / Notification Center, Email (Amazon SES), SMS/WhatsApp (Transactional Only — Timing & Channel Subject to Launch Cost Decision)  
**Primary Navigation Touchpoints:** `Profile` tab -> Notification Preferences & In-App Notification Feed, Header Bell Icon (Web/Explore), Deep Links to `Trips` / `Host Dashboard` / `Vendor Dashboard`  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Phase 01 Auth & Identity](../04_phases/phase-01-auth-identity.md) | [OTP Provider Setup](../05_operations/OTP-PROVIDER-SETUP-AND-POST-DEV-TESTING.md)

---

## 1. Feature Overview & Business Rules

Notifications keep travellers, accommodation hosts, and local service vendors informed in real time across critical transactional milestones while respecting user communication consent and minimizing noisy spam.

### Core Business Rules
1. **Initial MVP Channels vs. Configurable Channels:**
   - **In-App Notifications + Email (Amazon SES)** form the baseline operational design across booking, onboarding, and moderation workflows.
   - **SMS (e.g., 2Factor/MSG91) & Push Notifications (FCM/APNs) & WhatsApp:** OTP SMS uses 2Factor in Phase 01; broader transactional SMS/WhatsApp/Push rollout remains a cost-and-launch-gated configuration per event priority.
2. **Strict Transactional vs. Marketing Consent Separation:**
   - Critical transactional alerts (OTP codes, booking hold expiry warning, booking confirmed, host approval/decline, payment/refund updates, onboarding approval/rejection) are always delivered via mandatory channels regardless of marketing opt-out.
   - Promotional travel deals or seasonal reminders are **strictly opt-in** via `Profile -> Notification Preferences`.
3. **Truthfulness & Security:** Notification payloads MUST NEVER declare `"Booking Confirmed"` until the backend transaction commits `CONFIRMED` status, and MUST NEVER include raw OTPs in push notification previews or sensitive financial account numbers in emails.
4. **Idempotent Dispatch & Audit Trail:** Every outbound notification records a `notificationId`, `deduplicationKey` (e.g., `BOOKING_CONFIRMED:bk_123`), channel, delivery status (`QUEUED`, `SENT`, `FAILED`), and retry count.
5. **Deep-Linking:** Tapping any in-app or push notification navigates directly to the canonical record (e.g., `Trips -> Booking Detail`, `Host Dashboard -> Pending Booking Request`, `Partner Onboarding -> Action Required`).

---

## 2. Notification Event Matrix

| Event Key | Audience | Mandatory Channels | Optional / Configurable | Deep-Link Target |
|---|---|---|---|---|
| `AUTH_OTP` | Any User | Selected Channel Only (`EMAIL` or `PHONE`) | — | N/A |
| `BOOKING_HOLD_CONFIRMED_PAID` | Traveller | In-App + Email | Push / SMS | `/trips/{bookingId}` |
| `BOOKING_REQUEST_RECEIVED` | Host | In-App + Email | Push / SMS (24h SLA reminder at 18h) | `/host/bookings/{bookingId}` |
| `BOOKING_DECLINED_OR_EXPIRED` | Traveller | In-App + Email | Push | `/trips/{bookingId}` |
| `BOOKING_CANCELLED_REFUND_INITIATED` | Traveller & Host | In-App + Email | Push | `/trips/{bookingId}` |
| `REFUND_PROCESSED` | Traveller | In-App + Email | SMS | `/trips/{bookingId}` |
| `CHECKIN_REMINDER_24H` | Traveller | In-App + Email | Push | `/trips/{bookingId}` (Address & Host Contact) |
| `ONBOARDING_APPROVED` / `CHANGES_REQUESTED` | Host / Local Vendor | In-App + Email | Push | `/partner/onboarding` or `/vendor/onboarding` |
| `REVIEW_ELIGIBLE_POST_CHECKOUT` | Traveller | In-App + Email | Push | `/trips/{bookingId}/review` |

---

## 3. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/notifications?unreadOnly=false&page=0&size=20`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns paginated in-app notifications with `unreadCount`, `title`, `body`, `category`, `deepLink`, `isRead`, and `createdAt`.
2. **`PATCH /api/v1/notifications/{notificationId}/read`** & **`POST /api/v1/notifications/read-all`** — *Proposed API Contract (Not Yet Implemented)*
   - Marks single or all notifications as read.
3. **`POST /api/v1/notifications/devices`** — *Proposed API Contract (Not Yet Implemented)*
   - Registers or refreshes mobile Push Token (`FCM` / `APNs`) tied to current authenticated session (revoked on logout).
4. **`GET /api/v1/users/me/notification-preferences`** & **`PUT /api/v1/users/me/notification-preferences`** — *Proposed API Contract (Not Yet Implemented)*
   - Manages opt-in preferences for Push, Email updates, and Promotional India travel inspiration (transactional toggles locked ON with clear explanation).

---

## 4. UI States & Edge Cases

- **Loading State:** List skeleton rows with circular icon placeholders (`#E5E9E8`) and timestamp shimmers.
- **Empty State:** *"You're all caught up!"* message with Deep Navy (`#172B3A`) icon on Warm Cream (`#F7F4EF`) background.
- **Stale / Expired Deep Link Handling:** If a host taps a `"New Booking Request"` notification after the 24-hour SLA already expired, the destination screen displays the current `EXPIRED` status clearly instead of an error crash.
- **Quiet Hours / Rate Protection:** Non-urgent engagement alerts respect IST quiet hours (`22:00 – 08:00 IST`).

---

## 5. Acceptance Criteria

1. Booking confirmation notifications fire strictly after backend commits `CONFIRMED` state and never on payment gateway client callbacks.
2. Duplicate webhook or retry events do not send duplicate emails/notifications for the same `deduplicationKey`.
3. Users can toggle promotional communications OFF while continuing to receive essential booking, refund, and onboarding updates.
4. Logging out of a device immediately unregisters its push token so another user on the same device never receives private trip alerts.
