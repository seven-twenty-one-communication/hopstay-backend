# HopStay — Master REST API Documentation
**Platform Tagline**: Stay. Explore. Ride. Discover. All in One Place.  
**Version**: 1.0.0  
**Base URL**: `https://api.hopstay.com/api/v1` (Production) / `http://localhost:8080/api/v1` (Local Dev)  
**Protocol**: HTTPS / REST / JSON  
**Content-Type**: `application/json; charset=UTF-8`  

---

## 1. Global API Standards & Conventions

### 1.1 Base URL & Pathing
All REST APIs are namespaced under `/api/v1/` followed by the module plural noun:
- Authentication: `/api/v1/auth/`
- User & Profile: `/api/v1/users/`
- Zero-Cost Locations: `/api/v1/locations/`
- Accommodations: `/api/v1/properties/`
- Vehicle Rentals: `/api/v1/vehicles/`
- Bookings: `/api/v1/bookings/`
- Payments & Ledger: `/api/v1/payments/`
- Reviews & Ratings: `/api/v1/reviews/`
- AskMe AI Assistant: `/api/v1/askme/`
- Admin Operations: `/api/v1/admin/`

### 1.2 Currency & Monetary Conventions
- All monetary fields are transmitted as `BIGINT` in **paise** (1 INR = 100 paise).
- Example: `₹1,25,000.00` is represented as `12500000`.
- Floating-point representations for money (`float`, `double`) are strictly prohibited across all DTOs and contracts.

### 1.3 Standard Success Response Envelope (`ApiResponse<T>`)
Every successful API call returns a standardized envelope:
```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": { },
  "timestamp": "2026-11-23T18:30:00.124Z",
  "correlationId": "req_c9a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c"
}
```

### 1.4 Standard Error Response Envelope (RFC 7807 `ErrorResponse`)
Error responses follow the RFC 7807 Problem Details specification:
```json
{
  "type": "https://api.hopstay.com/errors/RESOURCE_LOCKED",
  "title": "Resource Conflict",
  "status": 409,
  "detail": "The requested dates for Mewar Heritage Haveli are currently locked by another booking transaction.",
  "instance": "/api/v1/bookings/stay",
  "timestamp": "2026-11-23T18:30:00.155Z",
  "correlationId": "req_c9a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
  "errorCode": "BOOKING_DATE_CONFLICT",
  "validationErrors": [
    {
      "field": "checkInDate",
      "rejectedValue": "2026-12-25",
      "reason": "Date 2026-12-25 is already reserved."
    }
  ]
}
```

---

## 2. Authentication & Identity Module (`auth_`)

### 2.1 Authentication API status

The examples below are historical proposals and do not match the implemented API. The current OTP endpoints are:
- Request: `POST /api/v1/auth/otp/request` with `channel` (`EMAIL` or `PHONE`) and `target`. The selected channel is the only one used.
- Verify: `POST /api/v1/auth/otp/verify` with `challengeId`, six-digit `code`, `acceptTerms`, and `acceptPrivacy`.

The request returns `202 Accepted` with `challengeId` and `expiresInSeconds`. OTPs expire in 300 seconds, allow five verification attempts, have a 60-second resend cooldown, and are rate-limited to three requests per 10 minutes per target and IP. SES SMTP delivers email; 2Factor delivers Indian phone OTPs.

Request example:
```json
{
  "channel": "PHONE",
  "target": "+919876543210"
}
```

`channel` is `EMAIL` or `PHONE`. Email requests use an email address as `target`. Phone requests accept a 10-digit Indian number or `+91` E.164 format. Messages are branded for HopStay.

Verification example:
```json
{
  "challengeId": "12e45678-e89b-12d3-a456-426614174000",
  "code": "729415",
  "acceptTerms": true,
  "acceptPrivacy": true
}
```

### Historical proposal: send mobile OTP (not implemented)
The following legacy contract is not active.

#### Request Body
```json
{
  "phoneNumber": "+919876543210",
  "purpose": "LOGIN"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "OTP has been dispatched successfully via SMS.",
  "data": {
    "phoneNumber": "+919876543210",
    "otpExpirySeconds": 300,
    "resendCooldownSeconds": 60,
    "verificationSessionId": "sess_otp_9a8b7c6d5e4f3a2b"
  },
  "timestamp": "2026-11-23T18:31:00.000Z",
  "correlationId": "req_otp_send_01"
}
```

### Historical proposal: verify OTP (not implemented)
- **Endpoint**: `POST /api/v1/auth/otp/verify`
- **Description**: Validates OTP and returns JWT Access Token (15-min expiry) and Refresh Token (30-day expiry in HTTP-only cookie).

#### Request Body
```json
{
  "phoneNumber": "+919876543210",
  "otp": "729415",
  "verificationSessionId": "sess_otp_9a8b7c6d5e4f3a2b"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Authentication successful.",
  "data": {
    "userId": "usr_99887766-5544-3322-1100-aabbccddeeff",
    "fullName": "Vikramaditya Rathore",
    "phoneNumber": "+919876543210",
    "roles": ["ROLE_GUEST", "ROLE_HOST"],
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTk4ODc3NjYtNTU0NC0zMzIyLTExMDAtYWFiYmNjZGRlZWZmIiwicm9sZXMiOlsiUk9MRV9HVUVTVCIsIlJPTEVfSE9TVCJdLCJleHAiOjE3NjM5MjI3MDB9...",
    "tokenType": "Bearer",
    "expiresInSeconds": 900
  },
  "timestamp": "2026-11-23T18:31:15.000Z",
  "correlationId": "req_otp_verify_01"
}
```

---

## 3. Accommodation Marketplace Module (`prop_`)

### 3.1 Create Draft Listing
- **Endpoint**: `POST /api/v1/properties/draft`
- **Authorization**: Bearer Token (`ROLE_HOST`)
- **Stay Types**: `HAVELI`, `HOUSEBOAT`, `HOMESTAY`, `VILLA`, `FARMHOUSE`, `COTTAGE`, `TREEHOUSE`, `HERITAGE_PALACE`, `GLAMPING_DOME`

#### Request Body
```json
{
  "stayType": "HAVELI",
  "title": "Mewar Heritage Haveli & Rooftop Lake View",
  "tagline": "Authentic 18th Century Rajputana Architecture overlooking Lake Pichola",
  "description": "Restored Rajasthani haveli with carved jharokhas, traditional courtyards, hand-painted murals, and royal lake hospitality.",
  "destinationSlug": "udaipur",
  "address": {
    "street": "14 Gangaur Ghat Marg, Near Bagore Ki Haveli",
    "locality": "Old City",
    "city": "Udaipur",
    "state": "Rajasthan",
    "pincode": "313001",
    "latitude": 24.5797,
    "longitude": 73.6823
  },
  "capacity": {
    "maxGuests": 8,
    "bedrooms": 4,
    "beds": 5,
    "bathrooms": 4
  },
  "basePricePerNightPaise": 1450000,
  "weekendPricePerNightPaise": 1750000,
  "cleaningFeePaise": 150000,
  "checkInTime": "14:00",
  "checkOutTime": "11:00",
  "houseRules": [
    "VEG_ONLY",
    "NO_ALCOHOL",
    "SHOES_OFF",
    "NO_SMOKING",
    "QUIET_HOURS_22_07"
  ]
}
```

#### Response (201 Created)
```json
{
  "success": true,
  "message": "Property draft created successfully.",
  "data": {
    "propertyId": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
    "status": "DRAFT",
    "stayType": "HAVELI",
    "title": "Mewar Heritage Haveli & Rooftop Lake View",
    "basePricePerNightPaise": 1450000,
    "basePriceFormatted": "₹14,500.00",
    "createdAt": "2026-11-23T18:32:00.000Z"
  },
  "timestamp": "2026-11-23T18:32:00.120Z",
  "correlationId": "req_prop_draft_01"
}
```

### 3.2 Request Presigned S3/R2 Media Upload URLs
- **Endpoint**: `POST /api/v1/properties/{propertyId}/media/presign`
- **Authorization**: Bearer Token (`ROLE_HOST` owner)
- **Constraint**: Minimum 5 photos required for listing submission, maximum 25.

#### Request Body
```json
{
  "files": [
    {
      "fileName": "haveli_facade_courtyard.webp",
      "contentType": "image/webp",
      "fileSizeBytes": 1245000,
      "photoType": "COVER_PHOTO",
      "sortOrder": 1
    },
    {
      "fileName": "jharokha_lake_view.webp",
      "contentType": "image/webp",
      "fileSizeBytes": 980400,
      "photoType": "GALLERY",
      "sortOrder": 2
    },
    {
      "fileName": "royal_bedroom_sheesh_mahal.webp",
      "contentType": "image/webp",
      "fileSizeBytes": 1102000,
      "photoType": "BEDROOM",
      "sortOrder": 3
    },
    {
      "fileName": "traditional_marble_bath.webp",
      "contentType": "image/webp",
      "fileSizeBytes": 820300,
      "photoType": "BATHROOM",
      "sortOrder": 4
    },
    {
      "fileName": "rooftop_sunset_dining.webp",
      "contentType": "image/webp",
      "fileSizeBytes": 1450200,
      "photoType": "OUTDOOR",
      "sortOrder": 5
    }
  ]
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Presigned upload URLs generated. Upload directly to storage within 15 minutes.",
  "data": {
    "propertyId": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
    "uploadTargets": [
      {
        "photoId": "pho_1a2b3c4d-01",
        "fileName": "haveli_facade_courtyard.webp",
        "presignedUploadUrl": "https://storage.hopstay.com/properties/prop_8a2f1b4c/photos/pho_1a2b3c4d-01.webp?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=900...",
        "publicCdnUrl": "https://cdn.hopstay.com/properties/prop_8a2f1b4c/photos/pho_1a2b3c4d-01.webp",
        "expiresAt": "2026-11-23T18:47:00Z"
      }
    ]
  },
  "timestamp": "2026-11-23T18:32:15.000Z",
  "correlationId": "req_prop_presign_01"
}
```

### 3.3 Configure Seasonal & Festival Pricing
- **Endpoint**: `PUT /api/v1/properties/{propertyId}/pricing/seasonal`
- **Authorization**: Bearer Token (`ROLE_HOST` owner)

#### Request Body
```json
{
  "seasonalRules": [
    {
      "seasonName": "Diwali Festival Surge",
      "startDate": "2026-11-05",
      "endDate": "2026-11-15",
      "pricePerNightPaise": 2400000,
      "minimumStayNights": 3
    },
    {
      "seasonName": "New Year Lake Pichola Gala",
      "startDate": "2026-12-24",
      "endDate": "2027-01-03",
      "pricePerNightPaise": 3200000,
      "minimumStayNights": 4
    }
  ]
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Seasonal pricing rules updated successfully.",
  "data": {
    "propertyId": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
    "configuredRulesCount": 2,
    "currency": "INR"
  },
  "timestamp": "2026-11-23T18:32:30.000Z",
  "correlationId": "req_prop_season_01"
}
```

### 3.4 Submit Listing for Verification & Approval
- **Endpoint**: `POST /api/v1/properties/{propertyId}/submit`
- **Authorization**: Bearer Token (`ROLE_HOST` owner)

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Property submitted for verification. Admin KYC and inspection review in progress.",
  "data": {
    "propertyId": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
    "status": "PENDING_VERIFICATION",
    "submittedAt": "2026-11-23T18:33:00.000Z",
    "slaHours": 24
  },
  "timestamp": "2026-11-23T18:33:00.100Z",
  "correlationId": "req_prop_submit_01"
}
```

### 3.5 Check Property Availability Calendar
- **Endpoint**: `GET /api/v1/properties/{propertyId}/availability?year=2026&month=12`
- **Authorization**: Public (Guest)

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Availability calendar retrieved.",
  "data": {
    "propertyId": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
    "year": 2026,
    "month": 12,
    "days": [
      {
        "date": "2026-12-24",
        "isAvailable": false,
        "pricePaise": 3200000,
        "reason": "BOOKED"
      },
      {
        "date": "2026-12-25",
        "isAvailable": false,
        "pricePaise": 3200000,
        "reason": "BOOKED"
      },
      {
        "date": "2026-12-26",
        "isAvailable": true,
        "pricePaise": 3200000,
        "reason": "AVAILABLE"
      }
    ]
  },
  "timestamp": "2026-11-23T18:33:10.000Z",
  "correlationId": "req_prop_avail_01"
}
```

---

## 4. Commercial Vehicle Rental Module (`veh_`)

> [!IMPORTANT]
> **Strict Regulatory Mandate**: HopStay strictly facilitates commercial rental vehicles with **yellow-on-black commercial number plates**, compliant with the *Rent a Cab Scheme 1989* and *Rent a Motorcycle Scheme 1997*. Private white-plate P2P rentals are illegal and strictly rejected during verification.

### 4.1 Register Commercial Vehicle
- **Endpoint**: `POST /api/v1/vehicles`
- **Authorization**: Bearer Token (`ROLE_VEHICLE_PROVIDER`)

#### Request Body
```json
{
  "category": "SCOOTY",
  "make": "Honda",
  "model": "Activa 6G Premium",
  "yearOfManufacture": 2024,
  "registrationNumber": "GA03Z9812",
  "plateType": "COMMERCIAL_YELLOW_ON_BLACK",
  "fuelType": "PETROL",
  "transmission": "AUTOMATIC",
  "engineCapacityCc": 110,
  "odometerCurrentKm": 4200,
  "hubLocation": {
    "hubName": "Calangute Circle Hub #1",
    "address": "Opposite St. Anthony Chapel, Calangute-Baga Road",
    "locality": "Calangute",
    "city": "North Goa",
    "state": "Goa",
    "pincode": "403516",
    "latitude": 15.5432,
    "longitude": 73.7554
  },
  "rates": {
    "perDayRatePaise": 45000,
    "depositPaise": 200000,
    "freeKmPerDay": 120,
    "excessKmRatePaise": 600,
    "lateReturnFeePerHourPaise": 10000
  },
  "mandatoryAccessoriesProvided": [
    "HELMET_DRIVER_ISI_CERTIFIED",
    "HELMET_PILLION_ISI_CERTIFIED",
    "TOOLKIT_AND_FIRST_AID"
  ]
}
```

#### Response (201 Created)
```json
{
  "success": true,
  "message": "Commercial vehicle registered. Please upload commercial permit and fitness certificates.",
  "data": {
    "vehicleId": "veh_4c2d1e0f-9a8b-7c6d-5e4f-3a2b1c0d9e8f",
    "registrationNumber": "GA03Z9812",
    "category": "SCOOTY",
    "status": "PENDING_PERMIT_UPLOAD",
    "perDayRatePaise": 45000,
    "perDayRateFormatted": "₹450.00",
    "securityDepositPaise": 200000,
    "securityDepositFormatted": "₹2,000.00"
  },
  "timestamp": "2026-11-23T18:34:00.000Z",
  "correlationId": "req_veh_create_01"
}
```

### 4.2 Upload Commercial Permit & Compliance Documents
- **Endpoint**: `POST /api/v1/vehicles/{vehicleId}/documents`
- **Authorization**: Bearer Token (`ROLE_VEHICLE_PROVIDER`)

#### Request Body
```json
{
  "documents": [
    {
      "documentType": "COMMERCIAL_PERMIT",
      "documentNumber": "GA/RMC/2024/7781",
      "validFrom": "2024-01-01",
      "validUntil": "2029-12-31",
      "s3Key": "documents/veh_4c2d1e0f/commercial_permit.pdf"
    },
    {
      "documentType": "FITNESS_CERTIFICATE",
      "documentNumber": "FC-GA03-2024-902",
      "validFrom": "2024-01-15",
      "validUntil": "2026-01-14",
      "s3Key": "documents/veh_4c2d1e0f/fitness_cert.pdf"
    },
    {
      "documentType": "COMMERCIAL_INSURANCE",
      "documentNumber": "HDFC-ERGO-COM-883199",
      "validFrom": "2026-01-01",
      "validUntil": "2027-01-01",
      "s3Key": "documents/veh_4c2d1e0f/commercial_insurance.pdf"
    },
    {
      "documentType": "PUC_CERTIFICATE",
      "documentNumber": "PUC/GA03/2026/410",
      "validFrom": "2026-09-01",
      "validUntil": "2027-03-01",
      "s3Key": "documents/veh_4c2d1e0f/puc.pdf"
    }
  ]
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Commercial compliance documents submitted for RTO permit verification.",
  "data": {
    "vehicleId": "veh_4c2d1e0f-9a8b-7c6d-5e4f-3a2b1c0d9e8f",
    "verificationStatus": "UNDER_AUDIT",
    "documentsCount": 4
  },
  "timestamp": "2026-11-23T18:34:20.000Z",
  "correlationId": "req_veh_doc_01"
}
```

### 4.3 Search Commercial Rentals (By Radius & Hub)
- **Endpoint**: `GET /api/v1/vehicles/search?lat=15.5432&lng=73.7554&radius_km=5&category=SCOOTY&startDate=2026-12-25&endDate=2026-12-28`
- **Authorization**: Public

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Available commercial vehicles found.",
  "data": {
    "totalFound": 18,
    "vehicles": [
      {
        "vehicleId": "veh_4c2d1e0f-9a8b-7c6d-5e4f-3a2b1c0d9e8f",
        "make": "Honda",
        "model": "Activa 6G Premium",
        "category": "SCOOTY",
        "plateType": "COMMERCIAL_YELLOW_ON_BLACK",
        "perDayRatePaise": 45000,
        "perDayRateFormatted": "₹450.00",
        "securityDepositPaise": 200000,
        "securityDepositFormatted": "₹2,000.00",
        "provider": {
          "businessName": "Goa Beach Wheels Rentals",
          "rating": 4.88,
          "totalRentals": 412
        },
        "pickupHub": {
          "hubName": "Calangute Circle Hub #1",
          "distanceMeters": 140,
          "latitude": 15.5432,
          "longitude": 73.7554
        }
      }
    ]
  },
  "timestamp": "2026-11-23T18:34:40.000Z",
  "correlationId": "req_veh_search_01"
}
```

### 4.4 Submit Digital Handover Inspection (Pickup)
- **Endpoint**: `POST /api/v1/vehicles/handover`
- **Authorization**: Bearer Token (`ROLE_VEHICLE_PROVIDER`)
- **Inspection Rules**: 4 photos required (Front, Rear, Left, Right), Odometer KM, Fuel % (0-100), and Customer OTP verification.

#### Request Body
```json
{
  "bookingId": "book_veh_7f8a9b0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
  "inspectionType": "PICKUP_HANDOVER",
  "odometerKm": 4215,
  "fuelLevelPercentage": 95,
  "existingScratchesRemarks": "Minor 2cm scuff on right front mudguard; documented in photo 3.",
  "photoUrls": {
    "front": "https://cdn.hopstay.com/inspections/book_veh_7f8a/pickup_front.webp",
    "rear": "https://cdn.hopstay.com/inspections/book_veh_7f8a/pickup_rear.webp",
    "leftSide": "https://cdn.hopstay.com/inspections/book_veh_7f8a/pickup_left.webp",
    "rightSide": "https://cdn.hopstay.com/inspections/book_veh_7f8a/pickup_right.webp"
  },
  "customerDrivingLicenseVerified": true,
  "customerDlNumber": "GA0320210008412",
  "helmetsIssuedCount": 2,
  "customerVerificationOtp": "482019"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Handover protocol completed. Ride officially initiated.",
  "data": {
    "bookingId": "book_veh_7f8a9b0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
    "handoverStatus": "ACTIVE_RIDE",
    "startOdometerKm": 4215,
    "handoverTimestamp": "2026-12-25T10:05:00.000Z",
    "securityDepositStatus": "HELD_IN_ESCROW"
  },
  "timestamp": "2026-11-23T18:35:00.000Z",
  "correlationId": "req_veh_handover_01"
}
```

### 4.5 Submit Digital Return Inspection (Drop-off & Deposit Release)
- **Endpoint**: `POST /api/v1/vehicles/return`
- **Authorization**: Bearer Token (`ROLE_VEHICLE_PROVIDER`)

#### Request Body
```json
{
  "bookingId": "book_veh_7f8a9b0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
  "inspectionType": "RETURN_DROP_OFF",
  "odometerKm": 4480,
  "fuelLevelPercentage": 90,
  "damagesFound": false,
  "excessKmDeductionPaise": 0,
  "fuelShortageDeductionPaise": 5000,
  "damageClaimPaise": 0,
  "photoUrls": {
    "front": "https://cdn.hopstay.com/inspections/book_veh_7f8a/return_front.webp",
    "rear": "https://cdn.hopstay.com/inspections/book_veh_7f8a/return_rear.webp",
    "leftSide": "https://cdn.hopstay.com/inspections/book_veh_7f8a/return_left.webp",
    "rightSide": "https://cdn.hopstay.com/inspections/book_veh_7f8a/return_right.webp"
  },
  "helmetsReturnedCount": 2,
  "customerReturnOtp": "918374"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Vehicle returned and inspected. Security deposit refund initiated to guest account.",
  "data": {
    "bookingId": "book_veh_7f8a9b0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
    "rideStatus": "COMPLETED",
    "totalKmTraveled": 265,
    "depositRefundDetails": {
      "originalDepositPaise": 200000,
      "fuelDeductionPaise": 5000,
      "damageDeductionPaise": 0,
      "netRefundPaise": 195000,
      "netRefundFormatted": "₹1,950.00",
      "payoutStatus": "REFUND_INITIATED",
      "refundSlaHours": 24
    }
  },
  "timestamp": "2026-11-23T18:35:30.000Z",
  "correlationId": "req_veh_return_01"
}
```

---

## 5. AskMe AI Assistant Module (`askme_`)

> [!NOTE]
> Powered by **Google Gemini 1.5 Flash** integrated directly in Java 21 via Spring Boot WebClient (no separate Python service). Utilizes our internal PostgreSQL PostGIS attractions & inventory for zero hallucination.

### 5.1 Chat with Travel AI
- **Endpoint**: `POST /api/v1/askme/chat`
- **Rate Limit**: 20 queries per user per hour (backed by Redis sliding window).
- **Caching**: 24 hours query hash response cache.

#### Request Body
```json
{
  "prompt": "I am traveling to Udaipur for 3 days with my family. Recommend top vegetarian dining spots and heritage stays near Lake Pichola.",
  "destinationSlug": "udaipur",
  "conversationSessionId": "conv_99182736-45ef-4a1b"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "AI assistant response generated.",
  "data": {
    "conversationSessionId": "conv_99182736-45ef-4a1b",
    "answerMarkdown": "Here is a curated 3-day itinerary and recommendations for your family in Udaipur:\n\n### 🏰 Recommended Heritage Stay\n- **Mewar Heritage Haveli**: Located on Gangaur Ghat Marg, offering traditional vegetarian Rajasthani thali and direct sunset views over Lake Pichola (Starting at ₹14,500/night).\n\n### 🥗 Pure Vegetarian Dining Spots\n1. **Millets of Mewar**: Located near Hanuman Ghat, renowned for gluten-free and healthy heritage recipes.\n2. **Upre by 1559 AD**: Exceptional Lake Pichola & City Palace views from Lake Pichola Hotel roof.\n3. **Ambrai Ghat Restaurant**: Atmospheric dining directly opposite Jag Mandir.\n\n### 🚗 Exploring the City\nRent a commercial scooter or self-drive vehicle from our verified hub at Gangaur Ghat for convenient local travel.",
    "groundedEntities": [
      {
        "type": "PROPERTY",
        "id": "prop_8a2f1b4c-3d5e-4a6f-9c8b-1e2f3a4b5c6d",
        "name": "Mewar Heritage Haveli & Rooftop Lake View",
        "startingPricePaise": 1450000
      },
      {
        "type": "ATTRACTION",
        "id": "att_city_palace_udaipur",
        "name": "City Palace Complex",
        "distanceKm": 0.4
      }
    ],
    "cachedResponse": false,
    "creditsRemaining": 19
  },
  "timestamp": "2026-11-23T18:36:00.000Z",
  "correlationId": "req_askme_chat_01"
}
```

### 5.2 Generate Personalized Day-by-Day Itinerary
- **Endpoint**: `POST /api/v1/askme/itinerary`

#### Request Body
```json
{
  "destinationSlug": "north-goa",
  "tripDurationDays": 3,
  "budgetPreference": "MODERATE",
  "travelStyle": ["BEACH", "HERITAGE", "CAFES", "SCOOTER_EXPLORATION"],
  "travelersGroup": "COUPLE"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Itinerary created successfully.",
  "data": {
    "destination": "North Goa",
    "tripDurationDays": 3,
    "itinerary": [
      {
        "dayNumber": 1,
        "theme": "Historic Forts & Coastal Sunset",
        "activities": [
          {
            "timeSlot": "09:30 AM",
            "activityTitle": "Pick up Honda Activa 6G at Calangute Hub",
            "hubReference": "Calangute Circle Hub #1"
          },
          {
            "timeSlot": "11:00 AM",
            "activityTitle": "Visit Aguada Fort & Lighthouse",
            "attractionSlug": "aguada-fort"
          },
          {
            "timeSlot": "05:30 PM",
            "activityTitle": "Sunset at Vagator Beach & Chapora Fort",
            "attractionSlug": "chapora-fort"
          }
        ]
      }
    ]
  },
  "timestamp": "2026-11-23T18:36:20.000Z",
  "correlationId": "req_askme_itin_01"
}
```

### 5.3 How to Reach Guide
- **Endpoint**: `POST /api/v1/askme/how-to-reach`

#### Request Body
```json
{
  "originCity": "Mumbai",
  "destinationSlug": "udaipur"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Transit route instructions calculated.",
  "data": {
    "origin": "Mumbai, Maharashtra",
    "destination": "Udaipur, Rajasthan",
    "modes": [
      {
        "mode": "FLIGHT",
        "duration": "1 hr 20 min",
        "details": "Direct flights from BOM (Chhatrapati Shivaji Maharaj Intl) to UDR (Maharana Pratap Airport Dabok). Airport is 22 km from Old City."
      },
      {
        "mode": "TRAIN",
        "duration": "16 hr 30 min",
        "details": "Mewar Express or Bandra Terminus Udaipur SF Express terminating at Udaipur City Railway Station (UDZ)."
      },
      {
        "mode": "ROAD",
        "distanceKm": 760,
        "duration": "13 hr 45 min",
        "route": "NH 48 via Vadodara and Ahmedabad."
      }
    ]
  },
  "timestamp": "2026-11-23T18:36:40.000Z",
  "correlationId": "req_askme_reach_01"
}
```

---

## 6. Financial & Payment Module (`pay_`)

### 6.1 Initiate Payment Order (Razorpay Order)
- **Endpoint**: `POST /api/v1/payments/initiate`
- **Authorization**: Bearer Token (`ROLE_GUEST`)

#### Request Body
```json
{
  "bookingType": "PROPERTY_STAY",
  "bookingReferenceId": "book_prop_1234-5678-90ab",
  "paymentMethod": "RAZORPAY_UPI",
  "customerNotes": "Trip to Udaipur Mewar Haveli"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Payment order generated with Razorpay.",
  "data": {
    "paymentOrderId": "pay_ord_9900aabbccddeeff",
    "razorpayOrderId": "order_Oq3wP9a1b2c3d4",
    "totalAmountPaise": 3480000,
    "totalAmountFormatted": "₹34,800.00",
    "currency": "INR",
    "taxBreakdown": {
      "baseTariffPaise": 2900000,
      "cleaningFeePaise": 150000,
      "gstPercentage": 12.0,
      "cgstPaise": 215000,
      "sgstPaise": 215000,
      "totalGstPaise": 430000,
      "gstSectionApplied": "GST_SECTION_9_5_CGST_ACT"
    },
    "keyId": "rzp_live_abcdef12345678"
  },
  "timestamp": "2026-11-23T18:37:00.000Z",
  "correlationId": "req_pay_init_01"
}
```

### 6.2 Razorpay Webhook Handler
- **Endpoint**: `POST /api/v1/payments/webhook/razorpay`
- **Security**: Validates `X-Razorpay-Signature` HMAC-SHA256 signature against secret.
- **Payload Event**: `payment.captured`

#### Request Body
```json
{
  "entity": "event",
  "account_id": "acc_771829",
  "event": "payment.captured",
  "contains": ["payment"],
  "payload": {
    "payment": {
      "entity": {
        "id": "pay_Oq4xR1s2t3u4v5",
        "amount": 3480000,
        "currency": "INR",
        "status": "captured",
        "order_id": "order_Oq3wP9a1b2c3d4",
        "method": "upi",
        "vpa": "vikramaditya@okhdfcbank",
        "fee": 6960,
        "tax": 1252
      }
    }
  },
  "created_at": 1763923050
}
```

#### Response (200 OK)
```json
{
  "status": "SUCCESS",
  "message": "Webhook processed, double-entry ledger created, booking confirmed."
}
```

### 6.3 Payout Calculation & Ledger Inspection
- **Endpoint**: `GET /api/v1/payments/ledger/{bookingId}`
- **Authorization**: Bearer Token (`ROLE_ADMIN` or property owner)

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Immutable double-entry ledger records retrieved.",
  "data": {
    "bookingId": "book_prop_1234-5678-90ab",
    "ledgerEntries": [
      {
        "entryId": "led_01",
        "accountType": "GUEST_ESCROW",
        "entryType": "CREDIT",
        "amountPaise": 3480000,
        "narration": "Guest payment received via Razorpay pay_Oq4xR1s2t3u4v5"
      },
      {
        "entryId": "led_02",
        "accountType": "PLATFORM_COMMISSION_REVENUE",
        "entryType": "CREDIT",
        "amountPaise": 244000,
        "narration": "Platform 8% commission on base accommodation tariff"
      },
      {
        "entryId": "led_03",
        "accountType": "GOVERNMENT_TDS_194O_LIABILITY",
        "entryType": "CREDIT",
        "amountPaise": 30500,
        "narration": "1% TDS withheld under Section 194-O Income Tax Act"
      },
      {
        "entryId": "led_04",
        "accountType": "GOVERNMENT_GST_9_5_LIABILITY",
        "entryType": "CREDIT",
        "amountPaise": 430000,
        "narration": "12% GST collected under Section 9(5) CGST Act"
      },
      {
        "entryId": "led_05",
        "accountType": "HOST_PAYABLE",
        "entryType": "CREDIT",
        "amountPaise": 2775500,
        "narration": "Net host payable after commission and TDS deduction"
      }
    ]
  },
  "timestamp": "2026-11-23T18:37:30.000Z",
  "correlationId": "req_pay_ledger_01"
}
```

---

## 7. HTTP Status Code Catalog & Error Mapping

| HTTP Code | Platform Meaning | Primary Trigger |
|:---|:---|:---|
| `200 OK` | Successful Read / Action | GET queries, successful state transitions |
| `201 Created` | Successful Resource Creation | Property draft, vehicle registration, booking creation |
| `400 Bad Request` | Validation Failure | Invalid phone, malformed Aadhaar/PAN, missing photo |
| `401 Unauthorized` | Missing / Expired JWT | Token missing, invalid Bearer header |
| `403 Forbidden` | Role or Ownership Violation | Guest accessing provider handover, host editing other's listing |
| `404 Not Found` | Entity Does Not Exist | Unknown property ID, unknown destination slug |
| `409 Conflict` | Concurrency / Redlock Lock | Date conflict on accommodation or vehicle rental |
| `422 Unprocessable` | Domain Rule Violation | Submitting accommodation with fewer than 5 photos |
| `429 Too Many Requests`| Rate Limit Exceeded | AI chat >20 queries/hr or OTP >3/10 mins |
| `500 Server Error` | Unhandled System Exception | Database connection failure, critical unexpected error |

---

## 8. Postman & OpenAPI 3.1 Specification Export
The OpenAPI 3.1 document matching this specification is hosted dynamically at:
- **JSON Format**: `GET /api/v1/v3/api-docs`
- **Swagger UI Interactive Explorer**: `GET /api/v1/swagger-ui.html`
