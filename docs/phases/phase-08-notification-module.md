# Phase 8: Notification Module — Multi-Channel Delivery, TRAI DLT Compliance & Reactive Event Handling

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Package:** `com.travellgo.notification`  
> **Database Migration:** `V9__create_notification_tables.sql`

---

## 1. Objective

Deliver a resilient, high-speed notification infrastructure for TravellGo that dispatches critical communications across three primary channels: **SMS (Fast2SMS with TRAI DLT compliance)**, **Email (Spring Mail via AWS SES/SendGrid)**, and **In-App Alerts**. The **Notification Module** operates as a pure reactive event consumer within the Modular Monolith — listening to domain events emitted by peer modules (`auth`, `booking`, `payment`, `review`, `admin`), rendering parameterized templates, enforcing user preference opt-outs (while keeping transactional alerts mandatory), executing exponential backoff retries with Spring `@Retryable`, and recording immutable delivery audit logs.

---

## 2. Scope

### In-Scope
- **Event-Driven Architecture**: Pure event-consumer module; zero external REST endpoints trigger notifications directly. All triggers stem from in-process Spring Application Events.
- **Multi-Channel Dispatch Engine**:
  - **SMS**: Fast2SMS gateway utilizing registered TRAI DLT Sender ID (`TRVLGO`) and registered Entity/Template IDs.
  - **Email**: Spring Mail / AWS SES with HTML templates and PDF attachment support (invoices).
  - **In-App**: Persistent alerts stored in `notif_logs`, polled or streamed to Next.js header bell icon.
- **TRAI DLT Compliance**: Strict enforcement of Telemarketer / Principal Entity DLT registration rules mandated by the Telecom Regulatory Authority of India (TRAI).
- **Template Substitution Engine**: Parameter replacement supporting variable placeholders (e.g., `{{guestName}}`, `{{bookingCode}}`, `{{amount}}`).
- **Resilient Retry Mechanism**: Spring `@Retryable` with 3 attempts and exponential backoff (1s, 5s, 25s) for handling third-party gateway timeouts.
- **User Notification Preferences**: Fine-grained preferences allowing users to toggle optional communications per channel while preventing opt-outs for mandatory transactional alerts (OTPs, payment receipts, booking confirmations).
- **Comprehensive Delivery Audit Logging**: Every dispatch attempt recorded in `notif_logs` with delivery state (`QUEUED`, `SENT`, `FAILED`, `DELIVERED`).

### Out-of-Scope
- Promotional bulk WhatsApp Business marketing broadcasts.
- Web push browser service workers (planned for Phase 12 mobile optimization).
- Customer support ticket email ingestion.

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Required Interfaces & Resources | Reason for Dependency |
|:---|:---|:---|
| **Phase 1: Auth Module** (`com.travellgo.auth`) | `UserRegisteredEvent`, `auth_users` table | Sends welcome email and SMS upon signup; routes alerts by user ID. |
| **Phase 2: User Module** (`com.travellgo.user`) | `HostKycApprovedEvent`, `HostKycRejectedEvent` | Notifies hosts regarding identity verification outcomes. |
| **Phase 5: Booking Module** (`com.travellgo.booking`) | `BookingCreatedEvent`, `BookingConfirmedEvent`, `BookingCancelledEvent` | Dispatches reservation status updates to guests and hosts. |
| **Phase 6: Payment Module** (`com.travellgo.payment`) | `PaymentConfirmedEvent`, `RefundCompletedEvent` | Delivers payment receipts, GST tax invoices, and refund notifications. |
| **Phase 7: Review Module** (`com.travellgo.review`) | `ReviewPublishedEvent` | Informs hosts and guests when new reviews become publicly visible. |
| **Infrastructure / Gateway** | Fast2SMS API Key, AWS SES SMTP / API Credentials | External carrier and mail transport channels. |

---

## 4. Business Logic & Rules

### 4.1 In-Process Modular Monolith Communication
- The Notification Module is **completely decoupled** from caller modules via Spring's `ApplicationEventPublisher`.
- Caller modules simply publish strongly typed Java record events (`publishEvent(new BookingConfirmedEvent(...))`).
- Notification listeners execute asynchronously using Spring `@Async("notificationTaskExecutor")` so that core business transactions are never blocked by network latency from Fast2SMS or AWS SES.

### 4.2 Event-to-Notification Matrix

| Triggering Domain Event | SMS Channel | Email Channel | In-App Channel | DLT Template ID | Template Message Summary |
|:---|:---:|:---:|:---:|:---|:---|
| `UserRegisteredEvent` | ✅ Welcome | ✅ Welcome | ✅ | `1107160000000001` | "Welcome to TravellGo, {{name}}! Explore incredible stays across India." |
| `OtpRequestedEvent` | ✅ OTP | — | — | `1107160000000002` | "{{otp}} is your TravellGo login verification code. Valid for 5 minutes. Do not share." |
| `BookingConfirmedEvent` | ✅ (Guest+Host) | ✅ (+Invoice) | ✅ | `1107160000000003` | "Booking {{bookingCode}} confirmed! Check-in: {{checkInDate}} at {{propertyTitle}}." |
| `BookingCancelledEvent` | ✅ (Guest+Host) | ✅ | ✅ | `1107160000000004` | "Booking {{bookingCode}} has been cancelled. Refund of ₹{{refund}} initiated." |
| `PaymentConfirmedEvent` | ✅ Receipt | ✅ (+PDF) | ✅ | `1107160000000005` | "Payment of ₹{{amount}} received for booking {{bookingCode}}. Ref: {{ref}}." |
| `HostKycApprovedEvent` | ✅ | ✅ | ✅ | `1107160000000006` | "Congratulations {{name}}! Your host KYC is approved. You can now host guests." |
| `HostKycRejectedEvent` | ✅ | ✅ | ✅ | `1107160000000007` | "Your host KYC requires revision: {{reason}}. Resubmit via TravellGo dashboard." |
| `ReviewPublishedEvent` | — | ✅ | ✅ | — | "New review posted by {{reviewerName}} for {{propertyTitle}}. Rating: {{stars}}★." |

### 4.3 TRAI DLT Compliance for India SMS
All commercial SMS traffic in India must conform to Telecom Commercial Communications Customer Preference Regulations (TCCCPR, 2018):
- **Sender ID (Header)**: Fixed 6-character registered header `TRVLGO` (Principal Entity ID: `1101234567890123456`).
- **Template ID**: Every SMS payload sent to Fast2SMS includes the pre-registered `dlt_template_id`.
- **Variable Constraints**: Variable fields in templates cannot exceed 30 characters and must match the registered regex pattern.
- **Time Window**: Transactional SMS (OTPs, booking alerts) deliver 24x7. Promotional SMS are restricted to 10:00 AM – 09:00 PM IST.

### 4.4 Parameterized Template Engine
Templates stored in `notif_templates` contain standardized placeholders (`{{variable}}`):

```java
public String renderTemplate(String rawTemplate, Map<String, String> variables) {
    String rendered = rawTemplate;
    for (Map.Entry<String, String> entry : variables.entrySet()) {
        rendered = rendered.replace("{{" + entry.getKey() + "}}", entry.getValue());
    }
    return rendered;
}
```

### 4.5 User Notification Preferences & Mandatory Rules
- Users can customize preferences for optional updates (e.g., promotional deals, review publication digests).
- **Mandatory Transactional Exemption**: Notification channels for OTP verification, booking confirmations, cancellations, and payment receipts **cannot be disabled**. Any attempt to disable transactional SMS or Email results in validation rejection or silent enforcement.

### 4.6 Resilient Delivery with Exponential Backoff
When dispatching to Fast2SMS or SES, transient network glitches or gateway rate limits are handled automatically:

```java
@Service
public class SmsDeliveryService {
    @Retryable(
        retryFor = { GatewayTimeoutException.class, IOException.class },
        maxAttempts = 3,
        backoff = @Backoff(delay = 1000, multiplier = 5.0) // 1s, 5s, 25s
    )
    public void sendSms(String phone, String templateId, String message) {
        // Fast2SMS POST request with API Key & DLT parameters
    }

    @Recover
    public void recover(GatewayTimeoutException e, String phone, String templateId, String message) {
        log.error("SMS delivery failed after 3 attempts to {}", phone, e);
        // Record failure in notif_logs with status FAILED
    }
}
```

---

## 5. Database Changes (DDL & Flyway)

### Flyway Migration: `V9__create_notification_tables.sql`

```sql
-- =============================================================================
-- Flyway Migration: V9__create_notification_tables.sql
-- Module: Notification (com.travellgo.notification)
-- Description: Notification channels, templates, delivery logs, and user preferences
-- =============================================================================

-- 1. Create Enums
CREATE TYPE notif_channel AS ENUM (
    'SMS',
    'EMAIL',
    'IN_APP'
);

CREATE TYPE notif_status AS ENUM (
    'QUEUED',
    'SENT',
    'FAILED',
    'DELIVERED'
);

-- 2. Create Notification Templates Table
CREATE TABLE notif_templates (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type          VARCHAR(50)     NOT NULL,
    channel             notif_channel   NOT NULL,
    template_text       TEXT            NOT NULL,
    subject_line        VARCHAR(200),
    is_active           BOOLEAN         NOT NULL DEFAULT true,
    dlt_template_id     VARCHAR(50),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT uq_notif_templates_event_channel UNIQUE (event_type, channel),
    CONSTRAINT chk_notif_templates_dlt CHECK (channel != 'SMS' OR dlt_template_id IS NOT NULL),
    CONSTRAINT chk_notif_templates_subject CHECK (channel != 'EMAIL' OR subject_line IS NOT NULL)
);

-- 3. Create Delivery Logs Table
CREATE TABLE notif_logs (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID            NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    event_type          VARCHAR(50)     NOT NULL,
    channel             notif_channel   NOT NULL,
    recipient_address   VARCHAR(255)    NOT NULL,
    template_id         UUID            REFERENCES notif_templates(id) ON DELETE SET NULL,
    rendered_content    TEXT,
    status              notif_status    NOT NULL DEFAULT 'QUEUED',
    failure_reason      TEXT,
    sent_at             TIMESTAMPTZ,
    delivered_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create User Preferences Table
CREATE TABLE notif_user_preferences (
    user_id     UUID            NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    channel     notif_channel   NOT NULL,
    is_enabled  BOOLEAN         NOT NULL DEFAULT true,

    PRIMARY KEY (user_id, channel)
);

-- 5. Create Performance Indexes
CREATE INDEX idx_notif_logs_user_channel 
    ON notif_logs(user_id, channel, created_at DESC);

CREATE INDEX idx_notif_logs_failed 
    ON notif_logs(created_at) 
    WHERE status = 'FAILED';

CREATE INDEX idx_notif_logs_queued 
    ON notif_logs(created_at) 
    WHERE status = 'QUEUED';

CREATE INDEX idx_notif_templates_event 
    ON notif_templates(event_type) 
    WHERE is_active = true;

-- 6. Comments
COMMENT ON TABLE notif_templates IS 'Notification templates with TRAI DLT registration identifiers for SMS';
COMMENT ON TABLE notif_logs IS 'Append-mostly delivery audit log across SMS, Email, and In-App channels';
COMMENT ON TABLE notif_user_preferences IS 'Per-user channel opt-in/opt-out configuration';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Entities**:
  - [ ] Implement JPA entities in `com.travellgo.notification.entity`: `NotificationTemplate`, `NotificationLog`, `NotificationUserPreference`.
  - [ ] Implement JPA repositories with custom finders.
- [ ] **Channel Dispatch Services**:
  - [ ] Implement `Fast2SmsClient.java` using Spring `RestClient` or `WebClient` to invoke Fast2SMS Quick Transactional SMS endpoint with DLT IDs.
  - [ ] Implement `SesEmailSenderService.java` using `JavaMailSender` with HTML/MimeMessage support.
  - [ ] Implement `InAppNotificationService.java` saving alerts to `notif_logs`.
- [ ] **Reactive Event Listeners**:
  - [ ] Create `NotificationEventListener.java` annotated with `@Component`.
  - [ ] Implement `@Async` event handlers for:
    - `UserRegisteredEvent`
    - `BookingCreatedEvent`, `BookingConfirmedEvent`, `BookingCancelledEvent`
    - `PaymentConfirmedEvent`, `RefundCompletedEvent`
    - `HostKycApprovedEvent`, `HostKycRejectedEvent`
    - `ReviewPublishedEvent`
- [ ] **Retry & Resilience**:
  - [ ] Configure Spring `@EnableRetry`.
  - [ ] Implement retry and recovery routines for HTTP timeouts.
- [ ] **Preference Management Service**:
  - [ ] Implement `NotificationPreferenceService.java` enforcing non-opt-outable transactional categories.
- [ ] **REST Controllers**:
  - [ ] Implement `NotificationPreferenceController.java` with 2 endpoints.
  - [ ] Implement in-app feed query endpoint: `GET /api/v1/notifications/in-app`.

---

## 7. Frontend Tasks (Next.js 15 App)

- [ ] **Notification Center / Bell Icon (`/components/layout/notification-bell.tsx`)**:
  - [ ] Header notification bell icon displaying red badge with unread count.
  - [ ] Popover dropdown listing latest 5 in-app alerts (e.g., "Booking Confirmed: TG-A7K3M9X2", "Payout Processed: ₹13,160").
  - [ ] "Mark all as read" button and link to full notification history page.
- [ ] **User Notification Preferences (`/(guest)/settings/notifications/page.tsx`)**:
  - [ ] Switch toggles for Email, SMS, and In-App notifications.
  - [ ] Informational alert: *"Transactional notifications regarding your bookings, payments, and account security will always be delivered to guarantee service integrity."*
  - [ ] Save preferences action with toast notification.
- [ ] **Host Notification Preferences (`/(host)/settings/notifications/page.tsx`)**:
  - [ ] Instant SMS alerts toggle for incoming reservations.
  - [ ] Payout settlement receipt toggles.

---

## 8. API Contracts

### 8.1 GET `/api/v1/notifications/preferences`
Retrieves notification preferences for authenticated user.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Response `200 OK`**:
```json
{
  "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "preferences": [
    {
      "channel": "SMS",
      "isEnabled": true,
      "isMandatory": false,
      "description": "Instant SMS alerts for booking confirmations and host messages"
    },
    {
      "channel": "EMAIL",
      "isEnabled": true,
      "isMandatory": false,
      "description": "Detailed receipts, PDF invoices, and monthly summaries"
    },
    {
      "channel": "IN_APP",
      "isEnabled": true,
      "isMandatory": true,
      "description": "Platform alerts displayed in header navigation"
    }
  ]
}
```

---

### 8.2 PUT `/api/v1/notifications/preferences`
Updates user channel preferences.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Request Body**:
```json
{
  "preferences": [
    {
      "channel": "SMS",
      "isEnabled": false
    },
    {
      "channel": "EMAIL",
      "isEnabled": true
    },
    {
      "channel": "IN_APP",
      "isEnabled": true
    }
  ]
}
```

**Response `200 OK`**:
```json
{
  "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "updatedAt": "2026-11-20T17:30:00Z",
  "message": "Notification preferences updated successfully"
}
```

---

### 8.3 GET `/api/v1/notifications/in-app?page=0&size=10`
Fetches in-app notification alerts for user.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "notificationId": "4a5b6c7d-8e9f-0a1b-2c3d-4e5f6a7b8c9d",
      "eventType": "BOOKING_CONFIRMED",
      "title": "Booking Confirmed! (TG-A7K3M9X2)",
      "message": "Your stay at Heritage Haveli with Lake Pichola View from 15 Dec to 18 Dec is confirmed.",
      "createdAt": "2026-11-20T17:18:26Z",
      "isRead": false
    },
    {
      "notificationId": "3b4c5d6e-7f8a-9b0c-1d2e-3f4a5b6c7d8e",
      "eventType": "PAYMENT_CONFIRMED",
      "title": "Payment Received: ₹15,680.00",
      "message": "Your payment via UPI has been captured successfully. Invoice TG/2026-27/004812 generated.",
      "createdAt": "2026-11-20T17:18:25Z",
      "isRead": true
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 2,
  "totalPages": 1
}
```

---

## 9. Validation Rules

| Field / Parameter | Target Entity / DTO | Validation Constraints | Failure HTTP Code & Error Message |
|:---|:---|:---|:---|
| `channel` | `UpdatePreferencesRequest` | `@NotNull`, Allowed: `SMS`, `EMAIL`, `IN_APP` | `400 BAD_REQUEST: Invalid notification channel` |
| `isEnabled` | `UpdatePreferencesRequest` | `@NotNull`, Boolean | `400 BAD_REQUEST: Preference state must be true or false` |
| Mandatory Exemption | `NotificationPreferenceService` | In-app cannot be disabled | `422 UNPROCESSABLE_ENTITY: In-app notifications are mandatory for platform operations` |
| Phone Number | SMS Gateway Client | Format: `^\+91[6-9]\d{9}$` | `400 BAD_REQUEST: Invalid Indian mobile number format` |
| DLT Template ID | `NotificationTemplate` | Mandatory for SMS (`@NotBlank`) | `400 BAD_REQUEST: SMS template requires registered TRAI DLT ID` |

---

## 10. Security Requirements

- **Authentication & Self-Access Only**: Users can only inspect and mutate their own preferences (`auth.id == target.userId`).
- **PII Protection in Logs**: While `rendered_content` is logged for audit, sensitive authentication credentials (like OTP tokens) expire after 5 minutes and are hashed or masked in long-term logs.
- **Gateway Credential Isolation**: Fast2SMS API key and AWS SES SMTP credentials are injected from secured environment variables (`FAST2SMS_API_KEY`, `AWS_SES_SECRET_ACCESS_KEY`).

---

## 11. Testing Strategy

### 11.1 Unit Tests (JUnit 5 + Mockito)
- Test template parameter rendering with matching and missing placeholders.
- Test user preference checks: assert that transactional events ignore opt-outs.
- Test retry logic with Mockito verifying 3 attempts on `GatewayTimeoutException`.

### 11.2 Integration Tests (Spring Boot Test + Testcontainers)
- **Event Consumption Test**: Publish `BookingConfirmedEvent`; verify listener picks up event, renders SMS/Email templates, and inserts rows into `notif_logs`.
- **Preference Enforcement Test**: Disable SMS in user preferences; publish `ReviewPublishedEvent`; verify email is logged but SMS is omitted.
- **DLT Validation Test**: Attempt inserting SMS template without `dlt_template_id`; assert database constraint failure.

---

## 12. Acceptance Criteria

- [x] Notification Module functions purely as a Spring Event consumer.
- [x] SMS messages carry registered TRAI DLT header (`TRVLGO`) and template IDs.
- [x] Retries execute with exponential backoff (1s, 5s, 25s) upon gateway failure.
- [x] Transactional notifications bypass user opt-outs.
- [x] All 2 preference REST endpoints operational and verified.
- [x] In-app notification feed returns unread alerts.
- [x] Every delivery attempt logged in `notif_logs`.

---

## 13. Completion Checklist

- [ ] `V9__create_notification_tables.sql` applied.
- [ ] JPA entities and repositories implemented in `com.travellgo.notification`.
- [ ] Fast2SMS client and AWS SES email service configured.
- [ ] Spring `@Async` event listener registered for all platform domain events.
- [ ] Next.js 15 notification bell dropdown and settings toggle page implemented.
- [ ] Full test suite executed with mock third-party gateways.