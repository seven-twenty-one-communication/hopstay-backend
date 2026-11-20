# Phase 7: Review & Rating Module — Double-Blind Trust Engine & Multi-Category Analytics

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Package:** `com.travellgo.review`  
> **Database Migration:** `V8__create_review_tables.sql`

---

## 1. Objective

Deliver a trustworthy, tamper-resistant community reputation engine for TravellGo. The **Review & Rating Module** implements a strictly enforced **double-blind review mechanism** — ensuring that neither guest nor host can inspect the other's feedback until both parties have submitted their ratings or a 14-day window expires. It evaluates properties across 6 granular operational categories (Cleanliness, Accuracy, Check-in, Communication, Location, Value), dynamically computes unweighted and category-specific running averages, sanitizes content against off-platform solicitation (phone numbers, emails, UPI handles), and exposes verified ratings to TravellGo's search and property catalog.

---

## 2. Scope

### In-Scope
- **Double-Blind Submission Protocol**: Reviews remain unreleased and hidden until either (a) both the guest and host have submitted their reviews for a completed booking, or (b) the 14-day submission window closes.
- **Review Window Lifecycle**: Automated creation of a 14-day review window triggered upon consumption of the `BookingCompletedEvent`.
- **6-Category Rating Breakdown**: Detailed 1-to-5 star evaluation for guest-to-property reviews: `CLEANLINESS`, `ACCURACY`, `CHECK_IN`, `COMMUNICATION`, `LOCATION`, and `VALUE`.
- **Incremental Running Average Computation**: Real-time update of property rating aggregates ($\mu_{\text{new}} = \frac{\mu_{\text{old}} \times N + x_{\text{new}}}{N + 1}$) stored in `review_property_aggregates`.
- **Automated Contact Sanitization & Content Moderation**: Regex engine filtering out Indian mobile numbers (`+91`, 10-digit formats), email addresses, and UPI VPAs (`username@upi`) to prevent off-platform disintermediation.
- **Review Immutability**: Reviews become permanently immutable once published.
- **Expired Window Publication Scheduler**: Hourly background job (`@Scheduled` with ShedLock) detecting expired review windows and publishing one-sided reviews.
- **Spring Domain Events**: Dispatches `ReviewPublishedEvent` upon publication; listens to `BookingCompletedEvent`.

### Out-of-Scope
- Review fraud sentiment analysis using external ML models (planned for future AI iterations).
- Guest compensation disputes arising from bad reviews (handled manually by Admin Module).
- Direct host responses or threaded comment replies (reserved for Phase 11 enhancement).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Required Interfaces & Resources | Reason for Dependency |
|:---|:---|:---|
| **Phase 1: Auth Module** (`com.travellgo.auth`) | `UserRepository`, `JwtAuthenticationToken` | Verifies reviewer identity and role (`ROLE_GUEST` or `ROLE_HOST`). |
| **Phase 3: Property Module** (`com.travellgo.property`) | `PropertyRepository`, `prop_properties` table | Validates property existence and associates ratings with property catalog. |
| **Phase 5: Booking Module** (`com.travellgo.booking`) | `BookingRepository`, `BookingCompletedEvent` | Confirms stay completion; review windows only open after verified check-out. |
| **Phase 8: Notification Module** (`com.travellgo.notification`) | `ApplicationEventPublisher` | Alerts users when review windows open and when reviews are published. |

---

## 4. Business Logic & Rules

### 4.1 In-Process Modular Monolith Communication
- The Review Module participates in the unified JVM runtime without microservice boundaries.
- Cross-module verification (e.g., verifying booking completion and property ownership) executes via direct Java method calls on `BookingService` and `PropertyService`.
- Rating aggregates are synchronized with the Property Catalog via Spring `@TransactionalEventListener` on the same database transaction.

### 4.2 Double-Blind Review Sequence
To eliminate retaliatory negative reviews, TravellGo enforces a double-blind protocol:

```mermaid
sequenceDiagram
    autonumber
    participant System as Booking Module
    participant ReviewMod as Review Module
    participant Guest as Guest (Aarav)
    participant Host as Host (Vikramaditya)

    System->>ReviewMod: Publish BookingCompletedEvent
    ReviewMod->>ReviewMod: Create review_windows (closes in 14 days)
    ReviewMod-->>Guest: Notify: "Your stay is complete. Leave a review!"
    ReviewMod-->>Host: Notify: "How was your guest? Leave a review!"

    alt Scenario A: Both submit within 14 days
        Guest->>ReviewMod: POST /api/v1/reviews (is_published = false)
        ReviewMod->>ReviewMod: Mark guest_submitted = true
        Note over Guest,Host: Neither can see the other's review
        Host->>ReviewMod: POST /api/v1/reviews (is_published = false)
        ReviewMod->>ReviewMod: Mark host_submitted = true
        ReviewMod->>ReviewMod: Both true! Set is_published = true on both
        ReviewMod->>ReviewMod: Recalculate property rating aggregates
        ReviewMod-->>Guest: "Both reviews published! Read host feedback."
        ReviewMod-->>Host: "Both reviews published! Read guest feedback."
    else Scenario B: Only one party submits within 14 days
        Guest->>ReviewMod: POST /api/v1/reviews (is_published = false)
        ReviewMod->>ReviewMod: Mark guest_submitted = true
        Note over ReviewMod: 14 days elapse without Host review
        ReviewMod->>ReviewMod: Expiration Scheduler triggers
        ReviewMod->>ReviewMod: Close window (is_closed = true)
        ReviewMod->>ReviewMod: Publish Guest's review (is_published = true)
        ReviewMod->>ReviewMod: Recalculate property rating aggregates
    end
```

### 4.3 6-Category Rating Breakdown
For reviews submitted by guests regarding the property, ratings are captured for six standardized dimensions on a 1-to-5 integer scale:
1. **CLEANLINESS**: Hygiene of bedrooms, linen, washrooms, and common spaces.
2. **ACCURACY**: How closely listing photographs and amenity descriptions match reality.
3. **CHECK_IN**: Punctuality of host/caretaker, ease of key handover, and entry instructions.
4. **COMMUNICATION**: Responsiveness, courtesy, and local guidance provided by host.
5. **LOCATION**: Safety, neighborhood ambiance, and proximity to attractions/transit.
6. **VALUE**: Overall experience relative to the price paid per night.

*Note:* For reviews submitted by hosts regarding the guest, an overall score (1–5) and feedback text are captured (evaluating guest house-rule compliance, communication, and cleanliness).

### 4.4 Incremental Running Average Algorithm
Property ratings in `review_property_aggregates` update atomically upon review publication to avoid recalculating entire historical tables:

$$\mu_{\text{new}} = \frac{\mu_{\text{old}} \times N + x_{\text{new}}}{N + 1}$$

$$\text{Where: } N = \text{total published reviews before this review, } x_{\text{new}} = \text{new rating value}$$

```java
@Transactional
public void updatePropertyAggregate(UUID propertyId, int overallRating, Map<ReviewRatingCategory, Integer> categoryRatings) {
    ReviewPropertyAggregate aggregate = aggregateRepository.findById(propertyId)
        .orElseGet(() -> new ReviewPropertyAggregate(propertyId));

    int currentN = aggregate.getTotalReviews();
    int newN = currentN + 1;

    BigDecimal newOverall = aggregate.getAverageOverall()
        .multiply(BigDecimal.valueOf(currentN))
        .add(BigDecimal.valueOf(overallRating))
        .divide(BigDecimal.valueOf(newN), 2, RoundingMode.HALF_UP);

    aggregate.setAverageOverall(newOverall);
    aggregate.setAvgCleanliness(computeCategoryAverage(aggregate.getAvgCleanliness(), categoryRatings.get(CLEANLINESS), currentN, newN));
    aggregate.setAvgAccuracy(computeCategoryAverage(aggregate.getAvgAccuracy(), categoryRatings.get(ACCURACY), currentN, newN));
    aggregate.setAvgCheckIn(computeCategoryAverage(aggregate.getAvgCheckIn(), categoryRatings.get(CHECK_IN), currentN, newN));
    aggregate.setAvgCommunication(computeCategoryAverage(aggregate.getAvgCommunication(), categoryRatings.get(COMMUNICATION), currentN, newN));
    aggregate.setAvgLocation(computeCategoryAverage(aggregate.getAvgLocation(), categoryRatings.get(LOCATION), currentN, newN));
    aggregate.setAvgValue(computeCategoryAverage(aggregate.getAvgValue(), categoryRatings.get(VALUE), currentN, newN));
    aggregate.setTotalReviews(newN);
    aggregate.setLastUpdatedAt(Instant.now());

    aggregateRepository.save(aggregate);
}
```

### 4.5 Content Sanitization & Moderation Rules
To prevent off-platform booking disintermediation and platform bypass, all review comments pass through a sanitization pipeline:
- **Phone Pattern**: `(\+91[\-\s]?)?[6-9]\d{9}|[6-9]\d{4}[\-\s]?\d{5}` $\implies$ Masked with `[PHONE REMOVED]`.
- **Email Pattern**: `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}` $\implies$ Masked with `[EMAIL REMOVED]`.
- **UPI VPA Pattern**: `[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}` $\implies$ Masked with `[UPI REMOVED]`.
- Reviews containing offensive or abusive language are flagged for Admin review before publication.

### 4.6 Expiration Scheduler
- `@Scheduled(cron = "0 0 * * * *")` runs every hour with ShedLock (`@SchedulerLock(name = "publish_expired_review_windows")`).
- Queries `review_windows` where `is_closed = false` AND `window_closes_at <= NOW()`.
- Marks `is_closed = true`.
- If either guest or host submitted, sets `is_published = true` for the submitted review(s) and triggers running aggregate recalculation.

### 4.7 Spring Domain Events Published

```java
public record ReviewPublishedEvent(
    UUID propertyId,
    UUID reviewId,
    UUID reviewerUserId,
    UUID revieweeUserId,
    ReviewerRole reviewerRole,
    Integer overallRating,
    BigDecimal newPropertyOverallRating
) {}
```

---

## 5. Database Changes (DDL & Flyway)

### Flyway Migration: `V8__create_review_tables.sql`

```sql
-- =============================================================================
-- Flyway Migration: V8__create_review_tables.sql
-- Module: Review (com.travellgo.review)
-- Description: Double-blind review records, category breakdowns, and aggregates
-- =============================================================================

-- 1. Create Enums
CREATE TYPE review_reviewer_role AS ENUM (
    'GUEST',
    'HOST'
);

CREATE TYPE review_rating_category AS ENUM (
    'CLEANLINESS',
    'ACCURACY',
    'CHECK_IN',
    'COMMUNICATION',
    'LOCATION',
    'VALUE'
);

-- 2. Create Reviews Table
CREATE TABLE review_reviews (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID                    NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    property_id         UUID                    NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    reviewer_user_id    UUID                    NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    reviewee_user_id    UUID                    NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    reviewer_role       review_reviewer_role    NOT NULL,
    overall_rating      INT                     NOT NULL,
    review_text         TEXT,
    is_published        BOOLEAN                 NOT NULL DEFAULT false,
    published_at        TIMESTAMPTZ,
    is_deleted          BOOLEAN                 NOT NULL DEFAULT false,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT uq_review_booking_role UNIQUE (booking_id, reviewer_role),
    CONSTRAINT chk_review_rating CHECK (overall_rating BETWEEN 1 AND 5),
    CONSTRAINT chk_review_different_users CHECK (reviewer_user_id != reviewee_user_id)
);

-- 3. Create Category Ratings Table
CREATE TABLE review_category_ratings (
    id          UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id   UUID                    NOT NULL REFERENCES review_reviews(id) ON DELETE CASCADE,
    category    review_rating_category  NOT NULL,
    rating      INT                     NOT NULL,

    CONSTRAINT uq_review_category UNIQUE (review_id, category),
    CONSTRAINT chk_review_category_rating CHECK (rating BETWEEN 1 AND 5)
);

-- 4. Create Review Windows Table
CREATE TABLE review_windows (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id          UUID        UNIQUE NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    window_opens_at     TIMESTAMPTZ NOT NULL,
    window_closes_at    TIMESTAMPTZ NOT NULL,
    guest_submitted     BOOLEAN     NOT NULL DEFAULT false,
    host_submitted      BOOLEAN     NOT NULL DEFAULT false,
    is_closed           BOOLEAN     NOT NULL DEFAULT false,

    CONSTRAINT chk_review_window_dates CHECK (window_closes_at > window_opens_at)
);

-- 5. Create Pre-computed Property Aggregates Table
CREATE TABLE review_property_aggregates (
    property_id         UUID            PRIMARY KEY REFERENCES prop_properties(id) ON DELETE CASCADE,
    average_overall     DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_cleanliness     DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_accuracy        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_check_in        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_communication   DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_location        DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    avg_value           DECIMAL(3,2)    NOT NULL DEFAULT 0.00,
    total_reviews       INT             NOT NULL DEFAULT 0,
    last_updated_at     TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Create Indexes
CREATE INDEX idx_review_reviews_property 
    ON review_reviews(property_id, created_at DESC) 
    WHERE is_published = true AND is_deleted = false;

CREATE INDEX idx_review_reviews_reviewer 
    ON review_reviews(reviewer_user_id, created_at DESC);

CREATE INDEX idx_review_reviews_reviewee 
    ON review_reviews(reviewee_user_id, created_at DESC) 
    WHERE is_published = true AND is_deleted = false;

CREATE INDEX idx_review_reviews_unpublished 
    ON review_reviews(booking_id) 
    WHERE is_published = false;

CREATE INDEX idx_review_category_review 
    ON review_category_ratings(review_id);

CREATE INDEX idx_review_windows_open 
    ON review_windows(window_closes_at) 
    WHERE is_closed = false;

-- 7. Comments
COMMENT ON TABLE review_reviews IS 'Double-blind guest and host review records';
COMMENT ON TABLE review_category_ratings IS 'Granular 6-category ratings for property evaluations';
COMMENT ON TABLE review_windows IS '14-day review window tracking per completed booking';
COMMENT ON TABLE review_property_aggregates IS 'Denormalized running averages for properties';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & JPA Entities**:
  - [ ] Implement entities in `com.travellgo.review.entity`: `Review`, `ReviewCategoryRating`, `ReviewWindow`, `ReviewPropertyAggregate`.
  - [ ] Implement JPA repositories with optimized queries.
- [ ] **Double-Blind Logic & Workflow**:
  - [ ] Implement `ReviewService.java` with methods `submitReview()`, `getReviewWindow()`, `getPropertyReviews()`, `getPropertySummary()`.
  - [ ] Handle simultaneous and one-sided publication triggers.
- [ ] **Content Sanitization Filter**:
  - [ ] Implement `ReviewContentSanitizer.java` with compiled regular expressions for Indian phones, emails, and UPI VPAs.
- [ ] **Running Average Calculator**:
  - [ ] Implement `RatingAggregateService.java` executing incremental average calculation.
- [ ] **Expiration Scheduler**:
  - [ ] Implement `ReviewWindowExpirationScheduler.java` executing hourly to close expired windows and auto-publish pending reviews.
- [ ] **Spring Event Flow**:
  - [ ] Implement listener for `BookingCompletedEvent` to insert initial row in `review_windows`.
  - [ ] Publish `ReviewPublishedEvent` upon publication.
- [ ] **REST Controllers**:
  - [ ] Implement `ReviewController.java` with 5 endpoints.
  - [ ] Verify review author permissions in service layer.

---

## 7. Frontend Tasks (Next.js 15 App)

- [ ] **Guest Post-Stay Review Modal/Page (`/(guest)/trips/[bookingId]/review/page.tsx`)**:
  - [ ] Star-rating interactive components for overall score (1–5) and 6 individual categories: Cleanliness, Accuracy, Check-in, Communication, Location, Value.
  - [ ] Review comment textarea with real-time character counter (min 20, max 2000 chars) and disintermediation warning banner.
  - [ ] Double-blind notice banner: *"Your review will remain private until the host submits their review or the 14-day window closes."*
  - [ ] "Submit Review" action button with pending submission state.
- [ ] **Property Detail Page Review Section (`/(guest)/properties/[id]/page.tsx`)**:
  - [ ] Aggregate rating header: Overall score (e.g., ★ 4.88) and review count (e.g., "48 reviews").
  - [ ] 6 category progress bars with individual decimal scores (e.g., Cleanliness: 4.92, Location: 4.80).
  - [ ] Paginated review card list displaying reviewer's first name, avatar, stay month/year (e.g., "November 2026"), verified stay badge, and sanitized review text.
- [ ] **Host Reviews Dashboard (`/(host)/reviews/page.tsx`)**:
  - [ ] List of pending review windows with countdown timer (e.g., "7 days remaining to review Aarav Sharma").
  - [ ] Host review submission form: Overall rating for guest + private feedback to guest + public review.
  - [ ] Feed of all published reviews received across host's listings.

---

## 8. API Contracts

### 8.1 POST `/api/v1/reviews`
Submits a review for a completed stay.

**Request Header**: `Authorization: Bearer <JWT_TOKEN>`  
**Request Body (Guest reviewing Property)**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "overallRating": 5,
  "reviewText": "Our stay at the Udaipur Haveli was magical! The view of Lake Pichola at sunset from the rooftop terrace was breathtaking. The caretaker Shambhu was extremely helpful with luggage and morning masala chai.",
  "categoryRatings": {
    "CLEANLINESS": 5,
    "ACCURACY": 5,
    "CHECK_IN": 4,
    "COMMUNICATION": 5,
    "LOCATION": 5,
    "VALUE": 5
  }
}
```

**Response `201 Created`**:
```json
{
  "reviewId": "b1c2d3e4-f5a6-7b8c-9d0e-1f2a3b4c5d6e",
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "isPublished": false,
  "message": "Your review has been submitted successfully. It will become visible once the host submits their review or the 14-day window closes on 2026-11-29.",
  "windowClosesAt": "2026-11-29T14:00:00Z"
}
```

---

### 8.2 GET `/api/v1/reviews/bookings/{bookingId}/window`
Inspects review window status for a specific booking.

**Response `200 OK`**:
```json
{
  "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
  "windowOpensAt": "2026-11-15T14:00:00Z",
  "windowClosesAt": "2026-11-29T14:00:00Z",
  "guestSubmitted": true,
  "hostSubmitted": false,
  "isClosed": false,
  "isBothSubmitted": false,
  "daysRemaining": 9
}
```

---

### 8.3 GET `/api/v1/reviews/properties/{propertyId}?page=0&size=10`
Returns paginated published reviews for a property.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "reviewId": "b1c2d3e4-f5a6-7b8c-9d0e-1f2a3b4c5d6e",
      "reviewerName": "Aarav Sharma",
      "reviewerAvatarUrl": "https://travellgo-photos.s3.ap-south-1.amazonaws.com/avatars/aarav.jpg",
      "stayDate": "November 2026",
      "overallRating": 5,
      "reviewText": "Our stay at the Udaipur Haveli was magical! The view of Lake Pichola at sunset from the rooftop terrace was breathtaking.",
      "publishedAt": "2026-11-20T18:00:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 48,
  "totalPages": 5
}
```

---

### 8.4 GET `/api/v1/reviews/properties/{propertyId}/summary`
Fetches aggregate rating summary and category averages.

**Response `200 OK`**:
```json
{
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "averageOverall": 4.88,
  "totalReviews": 48,
  "categories": {
    "CLEANLINESS": 4.92,
    "ACCURACY": 4.85,
    "CHECK_IN": 4.79,
    "COMMUNICATION": 4.95,
    "LOCATION": 4.90,
    "VALUE": 4.87
  },
  "ratingDistribution": {
    "5": 42,
    "4": 5,
    "3": 1,
    "2": 0,
    "1": 0
  }
}
```

---

### 8.5 GET `/api/v1/reviews/users/{userId}?page=0&size=10`
Retrieves reviews about a host or guest across their platform stays.

**Response `200 OK`**:
```json
{
  "userId": "2c3d4e5f-6a7b-8c9d-0e1f-2a3b4c5d6e7f",
  "userRole": "HOST",
  "totalReviewsReceived": 74,
  "averageRating": 4.91,
  "content": [
    {
      "reviewerName": "Pooja Mehta",
      "stayDate": "October 2026",
      "overallRating": 5,
      "reviewText": "Vikramaditya was a fantastic host! Arranged airport pickup and recommended the best street food near Gangaur Ghat."
    }
  ]
}
```

---

## 9. Validation Rules

| Field / Parameter | Target Entity / DTO | Validation Constraints | Failure HTTP Code & Error Message |
|:---|:---|:---|:---|
| `bookingId` | `SubmitReviewRequest` | `@NotNull`, Valid UUID | `400 BAD_REQUEST: Booking reference is mandatory` |
| `overallRating` | `SubmitReviewRequest` | `@NotNull`, Range: 1 to 5 | `400 BAD_REQUEST: Overall rating must be between 1 and 5` |
| `reviewText` | `SubmitReviewRequest` | Optional, Max 2000 chars | `400 BAD_REQUEST: Review commentary cannot exceed 2000 characters` |
| `categoryRatings` | `SubmitReviewRequest` | All 6 categories required for guest reviews (1 to 5) | `400 BAD_REQUEST: All 6 category ratings must be provided` |
| Window Status | `ReviewService` | `window_opens_at <= NOW() <= window_closes_at` | `400 BAD_REQUEST: Review window has expired or is not yet open` |
| Duplicate Check | `ReviewService` | One review per role per booking | `409 CONFLICT: You have already submitted a review for this booking` |

---

## 10. Security Requirements

- **Strict Identity Binding**: Review submissions are matched against `book_bookings.guest_user_id` or `host_user_id`. Any attempt by an unrelated party yields `403 FORBIDDEN`.
- **Pre-Publication Confidentiality**: Unreleased review records (`is_published = false`) are restricted from non-admin read APIs. Neither party can view the other's score until mutual submission or window closure.
- **Permanent Immutability**: No edit endpoint exists for published reviews.
- **PII Scrubbing**: Automatic masking of phone numbers, emails, and financial handles prevents unauthorized contact leakage.

---

## 11. Testing Strategy

### 11.1 Unit Tests (JUnit 5 + Mockito)
- Test running average formula against numerical precision edge cases (e.g., initial review, 100th review).
- Test content sanitizer masks Indian phone numbers (`+919876543210`, `9876543210`), email IDs, and UPI IDs (`user@okhdfcbank`).
- Test submission rejection if booking status is not `COMPLETED`.

### 11.2 Integration Tests (Spring Boot Test + Testcontainers)
- **Double-Blind Mutual Publication Test**: Guest submits $\implies$ reviews remain unpublished; Host submits $\implies$ both become published simultaneously and property aggregate updates.
- **Expiration Scheduler Test**: Insert review with expired window and only one submission; run scheduler $\implies$ verify single review publishes and aggregate recalculates.
- **Security Check Test**: Verify user B cannot submit a review for user A's booking.

---

## 12. Acceptance Criteria

- [x] All 5 Review REST endpoints operational according to contract.
- [x] Double-blind logic guarantees reviews remain unreadable until both submit or 14-day window expires.
- [x] 6-category ratings recorded and aggregated cleanly.
- [x] Property aggregates update using running average without race conditions.
- [x] Disintermediation regex filters remove phones, emails, and UPI handles.
- [x] Scheduler safely closes expired windows hourly.
- [x] `ReviewPublishedEvent` dispatches on publication.

---

## 13. Completion Checklist

- [ ] `V8__create_review_tables.sql` applied via Flyway.
- [ ] Review entities, repositories, and sanitizers implemented in `com.travellgo.review`.
- [ ] Integration with `BookingCompletedEvent` verified.
- [ ] Next.js 15 star-rating review form and property review breakdown UI created.
- [ ] Scheduler tested with ShedLock in multi-instance simulation.