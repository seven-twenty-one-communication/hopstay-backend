# Indian Travelgo — API Contracts (All 18 Domains)

> **CONTRACT STATUS NOTICE:**  
> - Endpoints in Domains **1 (Authentication)**, **2 (User Profile)**, **3 (Destinations)**, and **4 (Destination Search)** reference **Existing / Scaffolded** Phase 1 & Phase 2 controllers (`IdentityController.java`, `LocationController.java`) alongside proposed extensions where marked.  
> - All other endpoints (Domains **5 through 18**) are **Proposed API Contracts (Not Yet Implemented)** and serve as the parallel-work specification for Frontend and Backend teams.  
> - All monetary amounts are integers in **paise** (`1 INR = 100 paise`). Sample values are **(Illustrative)**.

---

## Global Conventions

### Base URL & Versioning
`/api/v1`

### Standard Error Envelope
```json
{
  "timestamp": "2026-12-01T10:15:30Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Check-out date must be after check-in date.",
  "fieldErrors": {
    "checkOut": "Must be at least 1 night after checkIn"
  },
  "traceId": "9f2a7c14b8d1"
}
```

### Standard Pagination Envelope (for paginated endpoints)
```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 42,
  "totalPages": 3,
  "hasNext": true
}
```

---

## Domain 1: Authentication (`IdentityController` — Existing / Scaffolded)

### 1.1 Request OTP
- **Status:** Existing (`IdentityController.java` — live SMS/Email provider credentials unconfigured)
- **Method & Endpoint:** `POST /api/v1/auth/otp/request`
- **Purpose:** Issue a 6-digit hashed OTP challenge via `EMAIL` or `PHONE`.
- **Auth Requirement:** Public (IP + target rate limited in Redis).
- **Request Params:** None.
- **Request Body:**
```json
{
  "channel": "PHONE",
  "target": "+919876543210"
}
```
- **Response Body (`202 Accepted`):**
```json
{
  "challengeId": "a1b2c3d4-0000-0000-0000-000000000001",
  "channel": "PHONE",
  "maskedTarget": "+91******3210",
  "expiresInSeconds": 300,
  "resendAfterSeconds": 45
}
```
- **Validation:** `channel` in `["EMAIL", "PHONE"]`; `PHONE` must match E.164 (`^\+91[6-9]\d{9}$` for India); `EMAIL` valid RFC 5322.
- **Error Responses:** `400 VALIDATION_ERROR`, `429 OTP_RATE_LIMITED`, `502 OTP_DELIVERY_FAILED`.
- **Pagination:** N/A.

### 1.2 Verify OTP
- **Status:** Existing (`IdentityController.java`)
- **Method & Endpoint:** `POST /api/v1/auth/otp/verify`
- **Purpose:** Verify OTP and return JWT access + refresh tokens. Creates traveller account (`ROLE_GUEST`) automatically on first login — **zero mandatory Aadhaar/PAN/selfie KYC**.
- **Auth Requirement:** Public.
- **Request Params:** None.
- **Request Body:**
```json
{
  "challengeId": "a1b2c3d4-0000-0000-0000-000000000001",
  "otp": "482910"
}
```
- **Response Body (`200 OK`):**
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "tg_rt_...",
  "expiresInSeconds": 900,
  "user": {
    "userId": "u1111111-...",
    "roles": ["ROLE_GUEST"],
    "isNewUser": true
  }
}
```
- **Validation:** `otp` 6 numeric digits; max 5 attempts per challenge.
- **Error Responses:** `400 OTP_INVALID`, `410 OTP_EXPIRED`, `423 OTP_MAX_ATTEMPTS`.
- **Pagination:** N/A.

### 1.3 Refresh Session & Logout
- **Status:** Existing (`IdentityController.java`)
- **Method & Endpoint:** `POST /api/v1/auth/refresh` (Public with refresh token) | `POST /api/v1/auth/logout` (Bearer JWT)
- **Purpose:** Rotate refresh token or revoke active session.
- **Request Body (`refresh`):** `{ "refreshToken": "tg_rt_..." }` -> `200 OK` returns new `AuthTokens`.
- **Response (`logout`):** `204 No Content`.
- **Validation / Errors:** `401 REFRESH_TOKEN_INVALID` or `REFRESH_TOKEN_REUSED` (revokes entire session family).
- **Pagination:** N/A.

---

## Domain 2: User Profile (`IdentityController` — Existing / Scaffolded + Proposed Extensions)

### 2.1 Get Current User Profile
- **Status:** Existing (`GET /api/v1/users/me`)
- **Method & Endpoint:** `GET /api/v1/users/me`
- **Purpose:** Fetch authenticated user's profile, verified contacts, roles, and consent status.
- **Auth Requirement:** Bearer JWT (`ROLE_GUEST` or any authenticated role).
- **Request Params / Body:** None.
- **Response Body (`200 OK`):**
```json
{
  "userId": "u1111111-...",
  "displayName": "Aarav Sharma",
  "email": "aarav@example.in",
  "phoneE164": "+919876543210",
  "avatarUrl": "https://cdn.travellgo.in/avatars/u111.webp",
  "preferredLanguage": "en",
  "roles": ["ROLE_GUEST"]
}
```
- **Validation / Errors:** `401 UNAUTHORIZED`.
- **Pagination:** N/A.

### 2.2 Update Profile, Consents & Avatar Upload
- **Status:** `PATCH /api/v1/users/me/profile` and `PUT /api/v1/users/me/consents/{type}` **Existing**; `POST /api/v1/users/me/avatar/presign` **Proposed API Contract (Not Yet Implemented)**.
- **Auth Requirement:** Bearer JWT.
- **Request Body (`PATCH /users/me/profile`):** `{ "displayName": "Aarav S.", "preferredLanguage": "hi" }` -> `204 No Content`.
- **Request Body (`PUT /users/me/consents/{type}`):** Path `type` in `["TERMS", "PRIVACY"]`, body `{ "accepted": true }` -> `200 OK` `{ "consentType": "TERMS", "policyVersion": "2026-11", "decision": "ACCEPTED" }`.
- **Proposed Avatar Presign (`POST /api/v1/users/me/avatar/presign`):** Body `{ "contentType": "image/webp", "sizeBytes": 180400 }` -> `200 OK` `{ "uploadUrl": "...", "publicUrl": "..." }`.
- **Validation / Errors:** `displayName` 2–120 chars; `preferredLanguage` ISO code (`en`, `hi`); avatar <= 5MB JPEG/PNG/WebP. `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.
- **Pagination:** N/A.

---

## Domain 3: Destinations (`LocationController` — Existing / Scaffolded)

### 3.1 List Featured Destinations
- **Status:** Existing (`LocationController.java`)
- **Method & Endpoint:** `GET /api/v1/locations/destinations`
- **Purpose:** Return featured Indian destinations for Explore Home rails.
- **Auth Requirement:** Public.
- **Request Params:** Proposed optional `?stateSlug=goa&page=0&size=20` for full directory browsing.
- **Request Body:** None.
- **Response Body (`200 OK` — Illustrative):**
```json
[
  {
    "id": "33333333-3333-3333-3333-333333333301",
    "name": "Baga & Calangute Coast",
    "slug": "baga-beach-goa",
    "cityName": "North Goa",
    "stateName": "Goa",
    "tagline": "Sunlit shacks, water sports & coastal villas",
    "bestSeason": "Nov – Feb",
    "startingPricePaise": 249900,
    "latitude": 15.5553,
    "longitude": 73.7517
  }
]
```
- **Validation / Errors:** `400 INVALID_QUERY_PARAM`.
- **Pagination:** Current scaffold returns `List<DestinationSummary>`; **Proposed extension:** standard paginated envelope for `/destinations/directory`.

### 3.2 Get Destination Detail & Nearby Attractions
- **Status:** Existing (`GET /api/v1/locations/destinations/{slug}`, `GET /api/v1/locations/nearby-attractions`)
- **Method & Endpoint:** `GET /api/v1/locations/destinations/{slug}`
- **Purpose:** Full curated destination guide with coordinates, best season, and curated attractions (`loc_attractions`).
- **Auth Requirement:** Public.
- **Request Params:** Path `{slug}` (e.g., `lake-pichola-udaipur`). For `nearby-attractions`: `lat`, `lng`, `radiusKm` (1–100, default 15), `limit` (1–30, default 12).
- **Response Body (`200 OK`):** Includes destination metadata + `attractions[]` (`id`, `name`, `slug`, `category`, `famousFor`, `entryFeePaise`, `latitude`, `longitude`, `distanceKm`).
- **Validation / Errors:** `404 DESTINATION_NOT_FOUND`, `400 VALIDATION_ERROR`.
- **Pagination:** Bounded by `limit` (1–30).

---

## Domain 4: Destination Search (`LocationController` — Existing / Scaffolded)

### 4.1 Internal Destination & Attraction Autocomplete
- **Status:** Existing (`LocationController.java`, PostgreSQL `pg_trgm` — zero Google Places calls)
- **Method & Endpoint:** `GET /api/v1/locations/autocomplete`
- **Purpose:** Sub-15ms fuzzy autocomplete across Indian states, cities, destinations, and attractions.
- **Auth Requirement:** Public.
- **Request Params:** `q` (required, min 2 chars, max 80 chars), `limit` (optional, 1–15, default 8).
- **Request Body:** None.
- **Response Body (`200 OK` — Illustrative):**
```json
[
  {
    "id": "33333333-3333-3333-3333-333333333303",
    "type": "DESTINATION",
    "title": "Pink City & Amer Foothills",
    "subtitle": "Jaipur, Rajasthan",
    "slug": "pink-city-jaipur",
    "latitude": 26.9239,
    "longitude": 75.8267
  }
]
```
- **Validation:** `q` trimmed non-blank; `limit` between `1` and `15`.
- **Error Responses:** `400 VALIDATION_ERROR`.
- **Pagination:** Top-N bounded by `limit`.

---

## Domain 5: Property Search — **Proposed API Contract (Not Yet Implemented)**

### 5.1 Search Approved Properties (List & Map Bounds)
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `GET /api/v1/properties/search`
- **Purpose:** Filter and rank approved Indian stays by destination/bounding box, dates, guests, stay category, price, amenities, and cancellation terms.
- **Auth Requirement:** Public (authenticated users also receive `isWishlisted: boolean`).
- **Request Params:**
  - `destinationSlug` (string, optional) OR `neLat, neLng, swLat, swLng` (map bounds, optional) OR `lat, lng, radiusKm` (optional)
  - `checkIn` (`YYYY-MM-DD`, optional), `checkOut` (`YYYY-MM-DD`, optional)
  - `adults` (int 1–16, default 2), `children` (int 0–10, default 0)
  - `category` (CSV: `HOMESTAY,VILLA,BOUTIQUE_HOTEL,HERITAGE_HAVELI,HOSTEL,COTTAGE,RESORT,FARMSTAY,HOUSEBOAT`)
  - `minPricePaise`, `maxPricePaise` (long >= 0)
  - `amenities` (CSV: `WIFI,AC,PARKING,POOL,KITCHEN,PET_FRIENDLY,POWER_BACKUP`)
  - `instantBook` (boolean), `freeCancellation` (boolean)
  - `sort` (`RECOMMENDED | PRICE_ASC | PRICE_DESC | RATING_DESC | DISTANCE_ASC`)
  - `page` (int >= 0, default 0), `size` (int 1–40, default 20)
- **Request Body:** None.
- **Response Body (`200 OK` — Illustrative):**
```json
{
  "items": [
    {
      "propertyId": "p1000001-...",
      "title": "Casa Anjuna Laterite Villa",
      "stayType": "VILLA",
      "cityName": "North Goa",
      "locality": "Anjuna",
      "latitude": 15.5752,
      "longitude": 73.7421,
      "coverImageUrl": "https://cdn.travellgo.in/props/p1000001/1.webp",
      "thumbnailUrls": ["..."],
      "nightlyBasePaise": 450000,
      "totalStayEstimatePaise": 1008000,
      "ratingAvg": 4.82,
      "reviewCount": 34,
      "maxGuests": 6,
      "bedrooms": 3,
      "instantBook": true,
      "freeCancellation": true,
      "isWishlisted": false
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 18,
  "totalPages": 1,
  "hasNext": false
}
```
- **Validation:** `checkOut > checkIn`; max stay window 60 nights; bounding box coordinates within valid lat/lng ranges.
- **Error Responses:** `400 INVALID_DATE_RANGE`, `400 INVALID_FILTER`.
- **Pagination:** Standard `{ items, page, size, totalElements, totalPages, hasNext }`.

---

## Domain 6: Property Details — **Proposed API Contract (Not Yet Implemented)**

### 6.1 Get Property Full Details
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `GET /api/v1/properties/{propertyId}`
- **Purpose:** Retrieve full stay metadata, photo gallery, verified amenities, house rules, check-in/out times, cancellation policy, host summary, and nearby curated TravelGo attractions.
- **Auth Requirement:** Public (optional Bearer JWT for `isWishlisted`).
- **Request Params:** Path `{propertyId}` (UUID).
- **Request Body:** None.
- **Response Body (`200 OK` — Illustrative):**
```json
{
  "propertyId": "p1000001-...",
  "status": "PUBLISHED",
  "title": "Casa Anjuna Laterite Villa",
  "stayType": "VILLA",
  "description": "Restored Goan laterite courtyard villa 700m from Anjuna shoreline.",
  "location": {
    "addressLineMasked": "Near St. Michael's Church, Anjuna, North Goa",
    "city": "North Goa",
    "state": "Goa",
    "latitude": 15.5752,
    "longitude": 73.7421,
    "exactAddressDisclosedAfterBooking": true
  },
  "capacity": { "maxGuests": 6, "bedrooms": 3, "beds": 3, "bathrooms": 3 },
  "checkInTime": "14:00",
  "checkOutTime": "11:00",
  "amenities": ["WIFI", "AC", "POWER_BACKUP", "PARKING", "KITCHEN"],
  "houseRules": ["No loud music after 22:00", "Valid govt photo ID required at property check-in"],
  "cancellationPolicy": {
    "tier": "MODERATE",
    "summary": "Free cancellation up to 5 days before check-in."
  },
  "host": {
    "hostId": "h999-...",
    "displayName": "Rohan Naik",
    "verifiedHost": true,
    "memberSinceYear": 2026
  },
  "gallery": [
    { "id": "img1", "url": "https://cdn.travellgo.in/props/p1000001/1.webp", "caption": "Courtyard Pool" }
  ],
  "nearbyAttractions": [
    { "id": "44444444-4444-4444-4444-444444444403", "name": "Anjuna Flea & Coastline", "distanceKm": 0.9 }
  ],
  "ratingAvg": 4.82,
  "reviewCount": 34,
  "isWishlisted": false
}
```
- **Validation / Errors:** `404 PROPERTY_NOT_FOUND` (also returned if listing is `DRAFT`/`SUSPENDED` for non-owners).
- **Pagination:** N/A (reviews fetched via paginated sub-resource `GET /api/v1/properties/{propertyId}/reviews`).

---

## Domain 7: Property Availability — **Proposed API Contract (Not Yet Implemented)**

### 7.1 Get Monthly / Range Availability Calendar
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `GET /api/v1/properties/{propertyId}/availability`
- **Purpose:** Return per-date availability (`AVAILABLE`, `BOOKED`, `BLOCKED`, `HELD`), minimum nights, and indicative nightly tariff in paise.
- **Auth Requirement:** Public.
- **Request Params:** `from` (`YYYY-MM-DD`, required), `to` (`YYYY-MM-DD`, required, max 180 days from `from`).
- **Request Body:** None.
- **Response Body (`200 OK` — Illustrative):**
```json
{
  "propertyId": "p1000001-...",
  "days": [
    { "date": "2026-12-24", "status": "AVAILABLE", "nightlyPaise": 650000, "minNights": 2 },
    { "date": "2026-12-25", "status": "BOOKED", "nightlyPaise": 650000, "minNights": 2 }
  ]
}
```
- **Validation:** `to >= from`, range `<= 180` days, `from >= today - 1 day`.
- **Error Responses:** `400 INVALID_DATE_RANGE`, `404 PROPERTY_NOT_FOUND`.
- **Pagination:** N/A (date-windowed).

---

## Domain 8: Pricing — **Proposed API Contract (Not Yet Implemented)**

### 8.1 Calculate Authoritative Price Quote
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `POST /api/v1/properties/{propertyId}/pricing/quote`
- **Purpose:** Compute server-authoritative itemized INR price breakdown (base nights, weekend/festival rules, extra guest fee, cleaning fee, GST, total payable) and validate availability.
- **Auth Requirement:** Public (or Bearer JWT if promo/user context applies).
- **Request Params:** Path `{propertyId}`.
- **Request Body:**
```json
{
  "checkIn": "2026-12-20",
  "checkOut": "2026-12-23",
  "adults": 2,
  "children": 1
}
```
- **Response Body (`200 OK` — Illustrative):**
```json
{
  "quoteId": "q777-...",
  "propertyId": "p1000001-...",
  "nights": 3,
  "available": true,
  "currency": "INR",
  "breakdown": {
    "baseNightlyTotalPaise": 1350000,
    "extraGuestFeePaise": 150000,
    "cleaningFeePaise": 50000,
    "platformServiceFeePaise": 0,
    "gstPaise": 186000,
    "gstRatePercent": 12,
    "totalPayablePaise": 1736000
  },
  "quoteExpiresAt": "2026-12-01T10:30:00Z"
}
```
> *Note on commission/service fee:* Accommodation commission & guest service fee model is still to be finalized; backend configurability determines whether `platformServiceFeePaise` is 0 or itemized.
- **Validation:** `checkOut > checkIn`, `adults >= 1`, `adults + children <= maxGuests`.
- **Error Responses:** `400 VALIDATION_ERROR`, `409 DATES_UNAVAILABLE`, `422 MIN_NIGHTS_NOT_MET`.
- **Pagination:** N/A.

---

## Domain 9: Booking — **Proposed API Contract (Not Yet Implemented)**

### 9.1 Create Booking Hold (Checkout Initiation)
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `POST /api/v1/bookings`
- **Purpose:** Acquire Redis Redlock mutex for requested dates, persist booking in `PENDING_PAYMENT` state with 10-minute hold (`lockExpiresAt`), and return authoritative booking ID + payable total. **Never returns `CONFIRMED` on creation.**
- **Auth Requirement:** Bearer JWT (`ROLE_GUEST`), `Idempotency-Key` header required.
- **Request Body:**
```json
{
  "propertyId": "p1000001-...",
  "checkIn": "2026-12-20",
  "checkOut": "2026-12-23",
  "adults": 2,
  "children": 1,
  "primaryGuestName": "Aarav Sharma",
  "primaryGuestPhone": "+919876543210",
  "specialRequests": "Arriving around 15:00"
}
```
- **Response Body (`201 Created` — Illustrative):**
```json
{
  "bookingId": "b555-...",
  "bookingReference": "TG-2026-849201",
  "bookingStatus": "PENDING_PAYMENT",
  "paymentStatus": "UNPAID",
  "totalPayablePaise": 1736000,
  "lockExpiresAt": "2026-12-01T10:25:00Z"
}
```
- **Validation:** `Idempotency-Key` UUID; valid dates; guest count `<= maxGuests`.
- **Error Responses:** `401 UNAUTHORIZED`, `409 DATES_LOCKED_OR_BOOKED`, `422 VALIDATION_ERROR`.
- **Pagination:** N/A.

### 9.2 Get Booking Status & Cancel Booking
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Endpoints:** `GET /api/v1/bookings/{bookingId}` | `POST /api/v1/bookings/{bookingId}/cancel`
- **Purpose:** Poll authoritative booking/payment status or request cancellation with server-computed refund amount.
- **Auth Requirement:** Bearer JWT (booking guest or property host for host-scoped view).
- **Cancel Body:** `{ "reason": "Change of travel dates" }` -> `200 OK` `{ "bookingStatus": "CANCELLED", "refundAmountPaise": 1736000, "refundStatus": "INITIATED" }`.
- **Error Responses:** `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`, `409 CANCELLATION_WINDOW_CLOSED`.

---

## Domain 10: Payment — **Proposed API Contract (Not Yet Implemented)**

### 10.1 Create Payment Order
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `POST /api/v1/payments/orders`
- **Purpose:** Generate a Payment Gateway order (e.g., Razorpay Order ID) for an active `PENDING_PAYMENT` booking.
- **Auth Requirement:** Bearer JWT (booking owner), `Idempotency-Key` header required.
- **Request Body:** `{ "bookingId": "b555-..." }`
- **Response Body (`201 Created` — Illustrative):**
```json
{
  "paymentId": "pay_991-...",
  "gateway": "RAZORPAY",
  "gatewayOrderId": "order_P8kL92x...",
  "amountPaise": 1736000,
  "currency": "INR",
  "status": "CREATED",
  "expiresAt": "2026-12-01T10:25:00Z"
}
```
- **Validation:** Booking must belong to caller, be `PENDING_PAYMENT`, and `lockExpiresAt > now`.
- **Error Responses:** `409 BOOKING_HOLD_EXPIRED`, `409 ALREADY_PAID`, `502 PAYMENT_GATEWAY_UNAVAILABLE`.
- **Pagination:** N/A.

### 10.2 Verify Client Payment Callback (Non-Authoritative Trigger)
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `POST /api/v1/payments/{paymentId}/verify`
- **Purpose:** Submit client gateway signature for synchronous server verification; backend verifies signature & queries gateway API before confirming booking.
- **Auth Requirement:** Bearer JWT.
- **Request Body:** `{ "gatewayOrderId": "order_...", "gatewayPaymentId": "pay_...", "gatewaySignature": "hmac_..." }`
- **Response Body (`200 OK`):** `{ "paymentStatus": "CAPTURED", "bookingStatus": "CONFIRMED", "bookingReference": "TG-2026-849201" }`.
- **Error Responses:** `400 SIGNATURE_MISMATCH`, `409 PAYMENT_PENDING_WEBHOOK`.

---

## Domain 11: Payment Webhooks — **Proposed API Contract (Not Yet Implemented)**

### 11.1 Payment Gateway Webhook Receiver
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `POST /api/v1/webhooks/payments/{gateway}` (e.g., `razorpay`)
- **Purpose:** Authoritative asynchronous reconciliation of `payment.captured`, `payment.failed`, and `refund.processed` events.
- **Auth Requirement:** Public endpoint secured by **raw-body HMAC-SHA256 signature header** (e.g., `X-Razorpay-Signature`) + replay/event-ID deduplication in `pay_webhook_events`.
- **Request Params:** Path `{gateway}`.
- **Request Body:** Raw JSON payload from gateway.
- **Response Body (`200 OK`):** `{ "received": true, "deduplicated": false }`
- **Validation / Errors:** `401 INVALID_WEBHOOK_SIGNATURE` (logged to security audit).
- **Pagination:** N/A.

---

## Domain 12: Wishlist — **Proposed API Contract (Not Yet Implemented)**

### 12.1 List, Add, and Remove Saved Items
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/wishlist` (paginated)
  - `PUT /api/v1/wishlist/items/{itemType}/{itemId}` (`itemType`: `PROPERTY | DESTINATION`)
  - `DELETE /api/v1/wishlist/items/{itemType}/{itemId}`
- **Purpose:** Persist traveller's saved stays and destinations across Mobile and Web.
- **Auth Requirement:** Bearer JWT (`ROLE_GUEST`).
- **Query Params (`GET`):** `itemType` (optional), `page` (default 0), `size` (default 20, max 50).
- **Request Body (`PUT`):** Optional `{ "collectionName": "Goa December" }`.
- **Response (`GET` `200 OK`):** Standard pagination envelope with saved property/destination summary cards (`startingPricePaise`, `coverImageUrl`, `cityName`, `savedAt`).
- **Response (`PUT` / `DELETE`):** `200 OK` `{ "saved": true }` / `204 No Content`.
- **Errors:** `401 UNAUTHORIZED`, `404 ITEM_NOT_FOUND`.

---

## Domain 13: Trips — **Proposed API Contract (Not Yet Implemented)**

### 13.1 List Traveller Trips
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `GET /api/v1/trips`
- **Purpose:** Retrieve grouped/filtered bookings (`UPCOMING`, `ONGOING`, `PAST`, `CANCELLED`) for the **Trips** tab.
- **Auth Requirement:** Bearer JWT (`ROLE_GUEST`).
- **Request Params:** `bucket` (`UPCOMING | PAST | CANCELLED`, default `UPCOMING`), `page` (default 0), `size` (default 20).
- **Response Body (`200 OK`):** Standard pagination envelope of trip summaries (`bookingId`, `bookingReference`, `bookingStatus`, `paymentStatus`, `propertyTitle`, `cityName`, `coverImageUrl`, `checkIn`, `checkOut`, `totalPayablePaise`, `canCancel`).
- **Error Responses:** `401 UNAUTHORIZED`, `400 INVALID_BUCKET`.
- **Pagination:** Standard `{ items, page, size, totalElements, totalPages, hasNext }`.

### 13.2 Get Trip Itinerary & Disclosed Check-In Details
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Method & Endpoint:** `GET /api/v1/trips/{bookingId}`
- **Purpose:** Full confirmed trip pass, exact property address (disclosed only when `CONFIRMED`), host phone/support contact, price receipt, and nearby local rental vendors.
- **Auth Requirement:** Bearer JWT (booking owner only).
- **Error Responses:** `403 FORBIDDEN`, `404 TRIP_NOT_FOUND`.

---

## Domain 14: Ask Me — **Proposed API Contract (Not Yet Implemented)**

### 14.1 Create / List Ask Me Threads & Send Message
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/askme/threads` (paginated history, Auth required)
  - `POST /api/v1/askme/messages` (send user prompt, create or continue `threadId`)
  - `DELETE /api/v1/askme/threads/{threadId}` (user privacy deletion)
- **Purpose:** Grounded Indian trip-planning assistant returning structured UI blocks strictly backed by TravelGo DB records.
- **Auth Requirement:** Optional for ephemeral guest trial (strict IP rate limit); Bearer JWT for persistent threads.
- **Request Body (`POST /messages`):**
```json
{
  "threadId": null,
  "message": "Plan a 3-day trip to Udaipur in December under ₹4,000/night with scooter rental",
  "context": {
    "destinationSlug": "lake-pichola-udaipur",
    "checkIn": "2026-12-18",
    "checkOut": "2026-12-21",
    "guests": 2
  }
}
```
- **Response Body (`200 OK` — Illustrative):**
```json
{
  "threadId": "th_901-...",
  "messageId": "msg_102-...",
  "groundingNotice": "Prices and availability reflect TravelGo verified records at response time.",
  "blocks": [
    {
      "type": "text",
      "content": "Here is a 3-day Lake Pichola plan with verified stays under ₹4,000/night and local scooter options."
    },
    {
      "type": "property_cards",
      "source": "VERIFIED_INVENTORY",
      "items": [
        {
          "propertyId": "p2000001-...",
          "title": "Haveli Courtyard Udaipur",
          "nightlyBasePaise": 349900,
          "canonicalPath": "/stays/p2000001-..."
        }
      ]
    },
    {
      "type": "vendor_cards",
      "source": "VERIFIED_LOCAL_VENDORS",
      "items": [
        {
          "vendorId": "v3000001-...",
          "businessName": "Mewar Two-Wheeler Rentals",
          "vehicleCategory": "SCOOTER",
          "startingDailyPaise": 45000,
          "canonicalPath": "/vendors/v3000001-..."
        }
      ]
    },
    {
      "type": "clarifying_questions",
      "options": ["Prefer lakeside view?", "Include Day 2 Kumbhalgarh trip?"]
    }
  ]
}
```
- **Validation:** `message` 2–1000 chars; rate-limited per user/IP.
- **Error Responses:** `429 ASKME_RATE_LIMITED`, `503 AI_PROVIDER_UNAVAILABLE` (falls back gracefully to deterministic destination/stay cards).
- **Pagination:** `GET /threads` uses standard pagination (`page`, `size`).

---

## Domain 15: Local Vendors — **Proposed API Contract (Not Yet Implemented)**

### 15.1 Search & View Local Rental Vendors
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/vendors` (search by `destinationSlug` or `lat, lng, radiusKm`, `category`: `SCOOTER | BIKE | CAR | LOCAL_TRANSPORT`, `page`, `size`)
  - `GET /api/v1/vendors/{vendorId}`
- **Purpose:** Discover approved local commercial vehicle & transport vendors near stays/destinations (free listing & 0% initial platform commission).
- **Auth Requirement:** Public.
- **Response (`GET /vendors` `200 OK` — Illustrative):** Standard pagination envelope returning `vendorId`, `businessName`, `cityName`, `categories`, `startingDailyPaise`, `securityDepositPaise`, `commercialPlateVerified: true`, `pickupAddress`, `contactMode`.
- **Validation / Errors:** `400 VALIDATION_ERROR`, `404 VENDOR_NOT_FOUND`.

---

## Domain 16: Vendor Onboarding — **Proposed API Contract (Not Yet Implemented)**

### 16.1 Separate Local Vendor Onboarding Flow (`ROLE_VEHICLE_PROVIDER`)
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/onboarding/vendor/application` (fetch current draft/status)
  - `PUT /api/v1/onboarding/vendor/application` (save multi-step draft: business details, pickup hub coordinates, vehicle categories `SCOOTER/BIKE/CAR/LOCAL_TRANSPORT`, yellow-on-black commercial plate declaration, rental permit metadata)
  - `POST /api/v1/onboarding/vendor/documents/presign` (S3 presigned URL for commercial RC/permit/insurance upload)
  - `POST /api/v1/onboarding/vendor/submit` (submit for admin review)
- **Purpose:** Separate lightweight onboarding for local rental vendors with **0% initial commission and free listing** (explicitly noted as initial launch policy, not permanent).
- **Auth Requirement:** Bearer JWT (`ROLE_GUEST` applying for `ROLE_VEHICLE_PROVIDER`).
- **Response (`submit` `200 OK`):** `{ "applicationId": "va_...", "status": "UNDER_REVIEW", "feePolicy": "INITIAL_FREE_ZERO_COMMISSION" }`.
- **Validation / Errors:** Must attest commercial yellow-on-black registration; private white-plate P2P vehicles rejected (`422 COMMERCIAL_PLATE_REQUIRED`).
- **Pagination:** N/A.

---

## Domain 17: Partner Onboarding — **Proposed API Contract (Not Yet Implemented)**

### 17.1 Separate Accommodation Partner Onboarding Flow (`ROLE_HOST`)
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/onboarding/partner/application`
  - `PUT /api/v1/onboarding/partner/application` (host profile, payout bank/UPI metadata for payment-provider compliance, property draft metadata, 9 Indian stay types, amenities, house rules, base nightly rate in paise)
  - `POST /api/v1/onboarding/partner/media/presign` (S3 presigned URL for property photos & ownership/compliance proof)
  - `POST /api/v1/onboarding/partner/submit`
- **Purpose:** Separate onboarding flow for accommodation hosts; commission rate is **still to be finalized** (8% previously proposed/open) and surfaced via `commissionTermsSummary` from backend config.
- **Auth Requirement:** Bearer JWT.
- **Response (`submit` `200 OK`):** `{ "applicationId": "pa_...", "propertyDraftId": "p_...", "status": "UNDER_REVIEW" }`.
- **Validation / Errors:** Minimum 5 property photos required before submit; valid Indian PIN code & city; `422 INCOMPLETE_ONBOARDING_STEPS`.
- **Pagination:** N/A.

---

## Domain 18: Notifications — **Proposed API Contract (Not Yet Implemented)**

### 18.1 In-App Notifications & Push Device Registration
- **Status:** **Proposed API Contract (Not Yet Implemented)**
- **Methods & Endpoints:**
  - `GET /api/v1/notifications` (`unreadOnly` boolean, `page`, `size`)
  - `POST /api/v1/notifications/{notificationId}/read`
  - `POST /api/v1/notifications/read-all`
  - `PUT /api/v1/notifications/devices` (register/update FCM device token + platform `ANDROID | IOS | WEB`)
- **Purpose:** Deliver auditable booking updates, check-in reminders, and onboarding status alerts.
- **Auth Requirement:** Bearer JWT.
- **Response (`GET /notifications` `200 OK`):** Standard pagination envelope (`notificationId`, `type`, `title`, `body`, `deepLinkPath`, `isRead`, `createdAt`).
- **Validation / Errors:** `401 UNAUTHORIZED`, `404 NOTIFICATION_NOT_FOUND`.
