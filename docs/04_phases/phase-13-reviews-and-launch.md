# Phase 13: Double-Blind Reviews, DLT Notifications & Production Launch Hardening

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-13-REVIEWS-LAUNCH`  
**Target Milestone**: Platform General Availability (GA)  
**Author**: Principal Software Architect & Site Reliability Lead  

---

## 1. Objective

Deliver the final launch milestone for Indian Travelgo: (1) Engineer a fair, unbiased **Double-Blind Review & Reputation Engine** (14-day submission window where neither guest nor host/provider sees the other’s review until both submit or the window expires) with 6 category ratings and automated PII/phone/UPI regex sanitization; (2) Integrate statutory Indian **Fast2SMS DLT-compliant SMS notifications** for critical OTPs and booking updates; (3) Optimize Java 21 virtual threads (Project Loom) and database connection pools for high-concurrency throughput; (4) Execute comprehensive production infrastructure hardening; and (5) Enforce the platform **Go/No-Go Launch Readiness Checklist**.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Double-Blind Review Protocol**:
  * 14-day review window triggered immediately upon completed checkout or vehicle return inspection.
  * Hidden review state (`HIDDEN_PENDING_PEER`); reviews are unblinded simultaneously when both parties submit or when 14 days elapse.
  * 6 category rating dimensions: Cleanliness, Accuracy, Communication, Location, Check-in/Handover, and Value for Money.
* **PII & Contact Leak Sanitization**:
  * Automated regex scrubbing to strip phone numbers (`+91`, 10-digit mobiles), UPI IDs (`user@bank`), email addresses, and website URLs from public reviews to prevent off-platform disintermediation.
* **Fast2SMS DLT-Compliant SMS Notifications**:
  * TRAI (Telecom Regulatory Authority of India) DLT registered sender ID and pre-approved template IDs for transactional SMS: Check-in OTP, Handover OTP, Payment Receipts, and Review Prompts.
* **Java 21 Virtual Threads & Runtime Tuning**:
  * Activation of Spring Boot 3.4.x `spring.threads.virtual.enabled=true` for non-blocking I/O throughput.
  * HikariCP connection pool tuning for PostgreSQL 16.
  * Lettuce non-blocking client tuning for Redis 7.
* **Production Hardening & Go/No-Go Launch Checklist**:
  * Cloudflare WAF edge rules, CORS restrictions, rate-limiting policies, database backup schedules, and failover verification.

### Out-of-Scope
* Multi-lingual natural language review translation (v1 reviews are indexed and displayed in English / Hinglish).
* WhatsApp Business API interactive flows (reserved for Phase 14 post-launch enhancement; SMS is primary DLT channel for GA).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 06 & 09**: Completed accommodation and vehicle booking workflows (`book_accommodation_bookings`, `veh_bookings`) in `COMPLETED` state.
* **Phase 07**: Payment engine and financial ledger audit trails verified.
* **Phase 12**: Admin Backoffice governance, dispute arbitration, and audit logs active.
* **DLT Registration**: Enterprise entity registration approved with Indian Telecom Operator (Jio/Airtel/Vodafone DLT portal) with Entity ID and Registered Header (e.g., `TRVLGO`).

---

## 4. Business Logic & Rules

### 4.1 Double-Blind Review Workflow
To prevent retaliatory negative reviews and guarantee genuine feedback:
1. Upon booking completion, both Guest and Host/Provider receive an automated SMS/in-app prompt to review their experience.
2. When Party A submits a review:
   * Status is marked `HIDDEN_PENDING_PEER`.
   * Neither the rating nor review text is visible to Party B or on public listing pages.
   * Party B is notified: *"Your guest has left a review. Write yours to reveal what they said!"*
3. **Unblinding Triggers**:
   * **Trigger A**: Party B also submits their review $\to$ Both reviews instantly transition to `PUBLISHED` and listing aggregate ratings recalculate.
   * **Trigger B**: 14 calendar days (336 hours) elapse from checkout $\to$ Any submitted review transitions to `PUBLISHED` regardless of whether Party B responded.
4. After 14 days, the review window closes permanently; unsubmitted reviews can no longer be written.

### 4.2 6-Category Rating Model
Every review captures an overall rating (1 to 5 stars) and 6 specific dimensional metrics:
1. **Cleanliness** (Sanitation, fresh linen, dust-free vehicle)
2. **Accuracy** (Listing photos and specs match reality)
3. **Communication** (Host / Provider responsiveness)
4. **Location** (Safety, accessibility, scenic surroundings)
5. **Check-in / Handover** (Smooth OTP verification, timely keys/vehicle handover)
6. **Value for Money** (Fair price relative to service quality)

### 4.3 PII Sanitizer & Anti-Disintermediation Filter
Indian travel marketplaces frequently suffer from users attempting to share direct contact numbers in reviews. All review comments are parsed through regex filters prior to database persistence:
* **Indian Mobile**: `(?:\+91|91|0)?[6-9]\d{9}` $\to$ Replaced with `[Contact Redacted]`
* **UPI VPA**: `[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}` $\to$ Replaced with `[UPI Redacted]`
* **Email**: `[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+` $\to$ Replaced with `[Email Redacted]`
* Flagged reviews containing severe vulgarity or bypass attempts are automatically routed to the Admin Moderation Queue.

### 4.4 Fast2SMS DLT Configuration
Under Indian telecom regulations, commercial SMS messages can only be dispatched using TRAI DLT approved headers and pre-registered template formats. Variables are bounded using `{#var#}` placeholders:
* **Check-in OTP Template ID `1707161829304918231`**:
  `"Your Indian Travelgo verification OTP for booking {#var#} is {#var#}. Do not share this OTP until you reach the property. - TRVLGO"`

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Migration Script: `V11__create_review_tables.sql`

```sql
-- ============================================================================
-- Migration: V11__create_review_tables.sql
-- Description: Double-Blind Review System, Category Ratings, and Notification Logs
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE review_target_type_enum AS ENUM ('PROPERTY', 'HOST', 'VEHICLE', 'VEHICLE_PROVIDER', 'GUEST');
CREATE TYPE review_visibility_status_enum AS ENUM ('HIDDEN_PENDING_PEER', 'PUBLISHED', 'EXPIRED', 'MODERATED_REMOVED');
CREATE TYPE dlt_sms_status_enum AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED');

-- 2. Reviews Table (Double-Blind Support)
CREATE TABLE review_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL,                          -- References accommodation or vehicle booking
    booking_type VARCHAR(20) NOT NULL,                 -- 'ACCOMMODATION' or 'VEHICLE'
    author_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    subject_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    target_entity_type review_target_type_enum NOT NULL,
    target_entity_id UUID NOT NULL,                    -- Property ID or Vehicle ID
    overall_rating INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
    rating_cleanliness INTEGER NOT NULL CHECK (rating_cleanliness BETWEEN 1 AND 5),
    rating_accuracy INTEGER NOT NULL CHECK (rating_accuracy BETWEEN 1 AND 5),
    rating_communication INTEGER NOT NULL CHECK (rating_communication BETWEEN 1 AND 5),
    rating_location INTEGER NOT NULL CHECK (rating_location BETWEEN 1 AND 5),
    rating_checkin_handover INTEGER NOT NULL CHECK (rating_checkin_handover BETWEEN 1 AND 5),
    rating_value_for_money INTEGER NOT NULL CHECK (rating_value_for_money BETWEEN 1 AND 5),
    review_title VARCHAR(150),
    review_body TEXT NOT NULL,
    sanitized_review_body TEXT NOT NULL,
    pii_redacted BOOLEAN NOT NULL DEFAULT FALSE,
    host_response_text TEXT,
    host_response_at TIMESTAMPTZ,
    status review_visibility_status_enum NOT NULL DEFAULT 'HIDDEN_PENDING_PEER',
    review_window_closes_at TIMESTAMPTZ NOT NULL,      -- Booking completion + INTERVAL '14 days'
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_author_booking UNIQUE (author_user_id, booking_id)
);

CREATE INDEX idx_reviews_entity ON review_reviews(target_entity_id, status);
CREATE INDEX idx_reviews_subject ON review_reviews(subject_user_id, status);
CREATE INDEX idx_reviews_unblind ON review_reviews(status, review_window_closes_at);

-- 3. Review Helpful Upvotes
CREATE TABLE review_helpful_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES review_reviews(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_review_user_vote UNIQUE (review_id, user_id)
);

-- 4. Fast2SMS DLT Notification Audit Log
CREATE TABLE notif_dlt_sms_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_phone VARCHAR(15) NOT NULL,              -- E.164: +919876543210
    dlt_template_id VARCHAR(32) NOT NULL,
    sender_header VARCHAR(6) NOT NULL DEFAULT 'TRVLGO',
    message_content TEXT NOT NULL,
    gateway_response_id VARCHAR(64),
    status dlt_sms_status_enum NOT NULL DEFAULT 'QUEUED',
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_dlt_sms_phone ON notif_dlt_sms_logs(recipient_phone, created_at DESC);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **PII Regex Sanitizer Engine**:
  - Implement `ReviewSanitizerService.java` scanning for phone numbers (`+91[6-9]\d{9}`), email patterns, UPI addresses, and UIDAI Aadhaar signatures.
  - Automatically redact violations; if $>2$ infractions, flag review for manual backoffice review.
- [ ] **Double-Blind Review Service**:
  - Implement `ReviewService.submitReview(UUID userId, ReviewSubmissionDto dto)`:
  - Verify booking is in `COMPLETED` state and `NOW() <= review_window_closes_at`.
  - Check if peer party has already submitted their review:
    - If YES: Publish both reviews (`status = 'PUBLISHED'`), calculate new weighted average ratings, and publish `ReviewsUnblindedEvent`.
    - If NO: Save review with `status = 'HIDDEN_PENDING_PEER'`.
- [ ] **Automated Review Unblinding Scheduler**:
  - Implement `@Scheduled(cron = "0 0 * * * *")` (hourly) `ReviewUnblindScheduler`:
  - Query reviews where `status = 'HIDDEN_PENDING_PEER'` AND `review_window_closes_at <= NOW()`.
  - Update status to `PUBLISHED` and update listing overall ratings.
- [ ] **Fast2SMS DLT Dispatch Service**:
  - Implement `Fast2SmsClient.java` using Spring `WebClient` invoking Fast2SMS DLT API:
  - Form payload with `authorization`, `sender_id: 'TRVLGO'`, `message: template_id`, `variables_values`, `numbers`.
  - Persist delivery status in `notif_dlt_sms_logs`.
- [ ] **Virtual Threads & HikariCP Tuning**:
  - In `application-prod.yml`, activate:
    ```yaml
    spring:
      threads:
        virtual:
          enabled: true
      datasource:
        hikari:
          maximum-pool-size: 50
          minimum-idle: 10
          idle-timeout: 30000
          max-lifetime: 1800000
          connection-timeout: 20000
    ```

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Review Submission Modal (`/(guest)/bookings/[id]/review/page.tsx`)**:
  - Interactive 5-star rating bars for each of the 6 dimensions: Cleanliness, Accuracy, Communication, Location, Check-in/Handover, Value for Money.
  - Character counter and live PII warning banner if user types numbers resembling phone numbers or UPI handles.
- [ ] **Double-Blind Status Badge (`/(guest)/trips/page.tsx`)**:
  - Visual status pill: "Review submitted! It will appear once your host leaves feedback or within 14 days."
- [ ] **Listing Reviews Section (`/(guest)/stays/[id]/components/ReviewSection.tsx`)**:
  - Detailed score matrix displaying aggregate breakdown (e.g., Cleanliness: 4.9, Location: 4.8, Value: 4.7).
  - Verified Traveler badge on each review.
  - Host public response thread component.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Submit Review (Double-Blind)
* **Endpoint**: `POST /api/v1/reviews`
* **Headers**: `Authorization: Bearer <jwt>`
* **Request Payload**:
```json
{
  "bookingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "bookingType": "ACCOMMODATION",
  "targetEntityId": "2d1a3f4e-5c6b-7a8b-9c0d-1e2f3a4b5c6d",
  "overallRating": 5,
  "ratingCleanliness": 5,
  "ratingAccuracy": 5,
  "ratingCommunication": 4,
  "ratingLocation": 5,
  "ratingCheckinHandover": 5,
  "ratingValueForMoney": 4,
  "reviewTitle": "Magnificent Haveli experience in Old Jaipur!",
  "reviewBody": "Staying at this Haveli was pure magic. The courtyard dinners and morning chai on the rooftop overlooking Nahargarh were unforgettable. Host Vikram was extremely attentive. Call me at 9829012345 if you want travel tips!"
}
```
* **Response (HTTP 201 Created)**:
```json
{
  "success": true,
  "code": "REVIEW_SUBMITTED",
  "message": "Review recorded. Held under double-blind protocol until host submits or 14-day window closes.",
  "data": {
    "reviewId": "7e8f9a0b-1c2d-3e4f-5a6b-7c8d9e0f1a2b",
    "status": "HIDDEN_PENDING_PEER",
    "piiRedacted": true,
    "sanitizedPreview": "Staying at this Haveli was pure magic. The courtyard dinners and morning chai on the rooftop overlooking Nahargarh were unforgettable. Host Vikram was extremely attentive. Call me at [Contact Redacted] if you want travel tips!",
    "unblindClosesAt": "2026-12-08T11:00:00+05:30"
  }
}
```

### 8.2 Dispatch DLT SMS Verification
* **Endpoint**: `POST /api/v1/notifications/sms/send-otp` (Internal Service)
* **Request Payload**:
```json
{
  "recipientPhone": "+919876543210",
  "templateId": "1707161829304918231",
  "variables": ["VB-202611-9012", "782194"]
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "SMS_DISPATCHED",
  "data": {
    "logId": "3b2c1a0f-9e8d-7c6b-5a4f-3e2d1c0b9a8f",
    "status": "SENT",
    "gatewayResponseId": "F2S-REQ-8891240"
  }
}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `overallRating` | Integer | Must be between 1 and 5 | `400 BAD_REQUEST: Rating must be 1 to 5` |
| `rating_*` (6 categories) | Integer | Each dimension must be between 1 and 5 | `400 BAD_REQUEST: Dimensional ratings must be 1 to 5` |
| `reviewBody` | String | Min: 20 characters; Max: 2,000 characters | `422 UNPROCESSABLE: Review length out of bounds` |
| `recipientPhone` | String | E.164 Indian mobile: `^\+91[6-9][0-9]{9}$` | `422 UNPROCESSABLE: Invalid Indian mobile format` |
| Review Window | Timestamp | Must be $\le 14\text{ days}$ after checkout | `403 FORBIDDEN: Review window has closed` |

---

## 10. Security Requirements

1. **Double-Blind Isolation**: SQL queries on listing public endpoints must strictly filter `WHERE status = 'PUBLISHED'`. Under no circumstances may an unpublished peer review be returned to the other party before unblinding.
2. **Review Authenticity (Verified Booking Only)**: A user can only review an entity if a corresponding booking exists in `COMPLETED` state where `guest_user_id == authenticated_user_id` or `host_user_id == authenticated_user_id`. Unverified public reviews are strictly prohibited.
3. **DLT SMS Anti-Spam Rate Limit**: Maximum 3 SMS attempts per phone number per 15-minute window to avoid telecommunication abuse.

---

## 11. Testing Strategy

* **Unit Tests**:
  * PII sanitizer test: Verify masking of multiple phone numbers (`09829012345`, `+91 98290 12345`) and UPI IDs (`traveler@okhdfc`).
  * Double-blind unblinding logic: Assert that when Party B submits, both reviews transition to `PUBLISHED` in a single transaction.
* **Integration Tests**:
  * Review window expiry test: Create review with expired `review_window_closes_at`; execute `ReviewUnblindScheduler`; verify status updates to `PUBLISHED`.
  * Virtual threads load test: Execute 1,000 concurrent requests against read and write endpoints using Apache JMeter; verify zero thread starvation and low latency.

---

## 12. Acceptance Criteria

1. Neither party can view the other's review until both have submitted or 14 calendar days have passed.
2. Ratings are calculated across all 6 distinct dimensions with weighted score averages.
3. Phone numbers, emails, and UPI handles are automatically stripped from public reviews.
4. Fast2SMS transactional messages conform strictly to Indian TRAI DLT approved templates.
5. Production Java 21 runtime with virtual threads handles 2,500 requests/sec with $< 120\text{ms}$ p95 latency.

---

## 13. Production Go / No-Go Launch Checklist

| Category | Verification Item | Status | Verified By |
| :--- | :--- | :--- | :--- |
| **Database** | All Flyway migrations (`V1` to `V11`) applied cleanly on PostgreSQL 16 | **READY** | Database Architect |
| **Geospatial** | PostGIS zero-cost location provider verified with no Google Places API calls | **READY** | Geo Systems Lead |
| **Payments** | Razorpay Live Webhook secret and HMAC verification operational | **READY** | FinTech Lead |
| **Tax Compliance** | Section 9(5) dual-slab GST (12%/18%) and Section 194-O (1% TDS) verified | **READY** | Chief Compliance Officer |
| **Mobility** | Yellow-plate commercial RC verification and DL checking active | **READY** | Mobility Operations |
| **Escrow** | 24-hour post-check-in / post-return escrow release workers operational | **READY** | Financial Systems Lead |
| **AI Concierge** | Gemini 1.5 Flash client operational with Redis 24h cache and rate limits | **READY** | AI Architect |
| **Telecom** | Fast2SMS DLT Entity ID and Registered Headers active for Indian mobiles | **READY** | Telephony Lead |
| **Infrastructure** | Java 21 Virtual Threads enabled, HikariCP tuned, Cloudflare WAF active | **READY** | Principal SRE |
