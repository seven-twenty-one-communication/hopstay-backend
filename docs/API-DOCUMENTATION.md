# TravellGo Modular Monolith — Master API Reference Specification

**Version:** 1.0.0  
**Base URL:** `http://localhost:8080/api/v1` (Production: `https://api.travellgo.com/api/v1`)  
**Deployment Model:** Modular Monolith (Single Spring Boot JAR, Single PostgreSQL 16 DB with PostGIS, Single JVM)  
**Standard Character Set & Content Type:** `application/json; charset=UTF-8`

---

## 1. Global Conventions & Standards

### 1.1 Architecture & Transport
- **Single Deployable:** All modules (`auth`, `user`, `property`, `search`, `booking`, `payment`, `review`, `notification`, `explore`, `admin`) reside in a single Spring Boot 3.4.x application on port `8080`.
- **Inter-Module Communication:** In-process method calls via Spring Dependency Injection (`@Service`) and event propagation via `ApplicationEventPublisher`. No HTTP hops or external message brokers between modules.
- **Port Allocation:** Backend: `8080`, Frontend (Next.js 15): `3000`.

### 1.2 Currency, Dates, and Identifiers
- **Money Representation:** All monetary values are strictly handled as integer **paise** (`BIGINT` in PostgreSQL, `Long` in Java) to eliminate floating-point rounding errors (e.g., `₹5,500.00` = `550000`).
- **Dates & Times:** Formatted in ISO-8601 UTC timestamp format (`YYYY-MM-DDTHH:mm:ssZ`). Calendar dates are `YYYY-MM-DD`.
- **Identifiers:** Primary and foreign keys are canonical UUIDv4 strings.
- **Telephone Numbers:** E.164 standard with Indian country code: `+91[6-9]\d{9}`.

### 1.3 Uniform Envelope & Error Specifications
#### Success Response Envelope (`ApiResponse<T>`)
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Envelope (RFC 7807 Problem Details)
```json
{
  "type": "https://api.travellgo.com/errors/invalid-argument",
  "title": "Validation Failed",
  "status": 400,
  "detail": "Request body failed constraint validation",
  "instance": "/api/v1/bookings",
  "timestamp": "2026-11-20T17:30:00Z",
  "errors": [
    {
      "field": "checkInDate",
      "rejectedValue": "2024-01-01",
      "message": "Check-in date must be in the future"
    }
  ]
}
```

---

## 2. Authentication Module (`/api/v1/auth`)

### 2.1 Register User
- **Method / Path:** `POST /api/v1/auth/register`
- **Auth:** Public
- **Description:** Registers a new guest or host account with phone number, email, and password.

#### Request Example
```json
{
  "phoneNumber": "+919876543210",
  "email": "aarav.sharma@gmail.com",
  "password": "Password@123",
  "role": "GUEST"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `phoneNumber` | String | Yes | `^\+91[6-9]\d{9}$` |
| `email` | String | Yes | Valid email format, max 100 chars, unique |
| `password` | String | Yes | 8-32 chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special char |
| `role` | String | Yes | Enum: `GUEST`, `HOST` |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "email": "aarav.sharma@gmail.com",
    "phoneNumber": "+919876543210",
    "role": "GUEST"
  },
  "message": "User registered successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Field validation error.
- `409 Conflict`: Phone number or email already registered.

---

### 2.2 Password Login
- **Method / Path:** `POST /api/v1/auth/login`
- **Auth:** Public
- **Description:** Authenticates user via email and password, returning short-lived JWT access token and refresh token.

#### Request Example
```json
{
  "email": "aarav.sharma@gmail.com",
  "password": "Password@123"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `email` | String | Yes | Valid email format |
| `password` | String | Yes | Non-blank |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjFkZWI0ZC0zYjdkLTRiYWQtOWJkZC0yYjBkN2IzZGNiNmQiLCJyb2xlIjoiR1VFU1QiLCJlbWFpbCI6ImFhcmF2LnNoYXJtYUBnbWFpbC5jb20iLCJwaG9uZSI6Iis5MTk4NzY1NDMyMTAiLCJpYXQiOjE3OTUxNjcwMDAsImV4cCI6MTc5NTE2NzkwMH0.sampleAccessTokenSignature",
    "refreshToken": "7c34d8a1-6387-43a9-a9a3-9828d11e138a",
    "expiresIn": 900,
    "user": {
      "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "email": "aarav.sharma@gmail.com",
      "phoneNumber": "+919876543210",
      "role": "GUEST"
    }
  },
  "message": "Login successful",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Malformed email/password payload.
- `401 Unauthorized`: Invalid credentials or account deactivated.

---

### 2.3 Send Mobile OTP
- **Method / Path:** `POST /api/v1/auth/otp/send`
- **Auth:** Public
- **Description:** Triggers 6-digit OTP via Fast2SMS DLT gateway with Redis rate limiting (max 5 OTPs per hour per phone).

#### Request Example
```json
{
  "phoneNumber": "+919876543210"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `phoneNumber` | String | Yes | `^\+91[6-9]\d{9}$` |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "expiresInSeconds": 300
  },
  "message": "OTP sent successfully to registered mobile number",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Invalid phone format.
- `429 Too Many Requests`: Rate limit exceeded (more than 5 requests per hour).

---

### 2.4 Verify Mobile OTP
- **Method / Path:** `POST /api/v1/auth/otp/verify`
- **Auth:** Public
- **Description:** Verifies OTP code, provisions or authenticates user, and issues JWT tokens.

#### Request Example
```json
{
  "phoneNumber": "+919876543210",
  "otpCode": "583921"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `phoneNumber` | String | Yes | `^\+91[6-9]\d{9}$` |
| `otpCode` | String | Yes | Exactly 6 numeric digits `^\d{6}$` |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjFkZWI0ZC0zYjdkLTRiYWQtOWJkZC0yYjBkN2IzZGNiNmQiLCJyb2xlIjoiR1VFU1QiLCJlbWFpbCI6ImFhcmF2LnNoYXJtYUBnbWFpbC5jb20iLCJwaG9uZSI6Iis5MTk4NzY1NDMyMTAiLCJpYXQiOjE3OTUxNjcwMDAsImV4cCI6MTc5NTE2NzkwMH0.sampleAccessTokenSignature",
    "refreshToken": "7c34d8a1-6387-43a9-a9a3-9828d11e138a",
    "user": {
      "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "phoneNumber": "+919876543210",
      "role": "GUEST"
    }
  },
  "message": "OTP verified successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Invalid OTP format or OTP expired.
- `401 Unauthorized`: Incorrect OTP code (attempts exceeded).

---

### 2.5 Refresh JWT Token
- **Method / Path:** `POST /api/v1/auth/token/refresh`
- **Auth:** Public
- **Description:** Rotates refresh token and issues a new 15-minute access token.

#### Request Example
```json
{
  "refreshToken": "7c34d8a1-6387-43a9-a9a3-9828d11e138a"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `refreshToken` | String | Yes | Valid UUIDv4 refresh token string |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjFkZWI0ZC0zYjdkLTRiYWQtOWJkZC0yYjBkN2IzZGNiNmQiLCJyb2xlIjoiR1VFU1QiLCJpYXQiOjE3OTUxNjg4MDAsImV4cCI6MTc5NTE2OTcwMH0.newAccessTokenSignature",
    "refreshToken": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
  },
  "message": "Tokens refreshed successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `401 Unauthorized`: Token expired, revoked, or token reuse detected (security breach).

---

### 2.6 Logout
- **Method / Path:** `POST /api/v1/auth/logout`
- **Auth:** Bearer Token
- **Description:** Revokes active refresh token in database and invalidates session.

#### Request Example
```json
{
  "refreshToken": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `refreshToken` | String | Yes | Non-blank UUID string |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": null,
  "message": "Logged out successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 2.7 Current User Info
- **Method / Path:** `GET /api/v1/auth/me`
- **Auth:** Bearer Token
- **Description:** Retrieves identity context from the validated JWT token.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "email": "aarav.sharma@gmail.com",
    "phoneNumber": "+919876543210",
    "role": "GUEST"
  },
  "message": "Identity details retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 3. User Module (`/api/v1/users`)

### 3.1 Get User Profile
- **Method / Path:** `GET /api/v1/users/profile`
- **Auth:** Bearer Token (`GUEST`, `HOST`, `ADMIN`)
- **Description:** Retrieves the authenticated user's profile details.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "fullName": "Aarav Sharma",
    "displayName": "Aarav S.",
    "bio": "Backpacker and heritage homestay enthusiast based in Jaipur.",
    "avatarUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/avatars/9b1deb4d.jpg",
    "city": "Jaipur",
    "state": "Rajasthan",
    "isHost": true,
    "kycVerified": true
  },
  "message": "Profile retrieved successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 3.2 Update User Profile
- **Method / Path:** `PUT /api/v1/users/profile`
- **Auth:** Bearer Token
- **Description:** Updates non-sensitive profile information.

#### Request Example
```json
{
  "fullName": "Aarav Sharma",
  "displayName": "Aarav",
  "bio": "Heritage enthusiast and traveler across Himachal and Rajasthan.",
  "avatarUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/avatars/9b1deb4d-new.jpg",
  "city": "Jaipur",
  "state": "Rajasthan"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `fullName` | String | Yes | 2-100 characters |
| `displayName` | String | No | Max 50 characters |
| `bio` | String | No | Max 500 characters |
| `avatarUrl` | String | No | Valid URL |
| `city` | String | No | Max 50 characters |
| `state` | String | No | Max 50 characters |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "fullName": "Aarav Sharma",
    "displayName": "Aarav",
    "bio": "Heritage enthusiast and traveler across Himachal and Rajasthan.",
    "avatarUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/avatars/9b1deb4d-new.jpg",
    "city": "Jaipur",
    "state": "Rajasthan"
  },
  "message": "Profile updated successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 3.3 Apply for Host KYC
- **Method / Path:** `POST /api/v1/users/host/apply`
- **Auth:** Bearer Token
- **Description:** Submits KYC documents (Aadhaar, PAN, GSTIN) for host onboarding. Complies with UIDAI by only storing last 4 digits of Aadhaar.

#### Request Example
```json
{
  "aadhaarNumber": "5482",
  "aadhaarDocUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-docs/kyc/aadhaar-masked-9b1d.pdf",
  "panNumber": "ABCPS1234F",
  "panDocUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-docs/kyc/pan-9b1d.pdf",
  "gstin": "08ABCPS1234F1Z5"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `aadhaarNumber` | String | Yes | Exactly 4 numeric digits `^\d{4}$` |
| `aadhaarDocUrl`| String | Yes | S3 document URL (HTTPS) |
| `panNumber` | String | Yes | `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` (4th char 'P' for individual) |
| `panDocUrl` | String | Yes | S3 document URL (HTTPS) |
| `gstin` | String | No | `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$` |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "applicationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "status": "PENDING",
    "submittedAt": "2026-11-20T17:30:00Z"
  },
  "message": "Host KYC application submitted for manual admin verification",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: PAN or Aadhaar format invalid.
- `409 Conflict`: Verification already pending or approved.

---

### 3.4 Check Host Verification Status
- **Method / Path:** `GET /api/v1/users/host/verification-status`
- **Auth:** Bearer Token
- **Description:** Checks KYC approval state.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "status": "APPROVED",
    "adminNotes": "Aadhaar and PAN details verified successfully against NSDL registry.",
    "verifiedAt": "2026-11-20T16:00:00Z"
  },
  "message": "Verification status retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 3.5 Add Payout Account
- **Method / Path:** `POST /api/v1/users/payout-accounts`
- **Auth:** Bearer Token (`HOST`)
- **Description:** Adds an Indian bank account (NEFT/RTGS) or UPI VPA for hosting payouts.

#### Request Example (Bank Account)
```json
{
  "accountType": "BANK_ACCOUNT",
  "bankName": "HDFC Bank",
  "accountNumber": "50100234567890",
  "ifscCode": "HDFC0001234",
  "upiVpa": null
}
```

#### Request Example (UPI)
```json
{
  "accountType": "UPI",
  "bankName": null,
  "accountNumber": null,
  "ifscCode": null,
  "upiVpa": "aarav.sharma@hdfcbank"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `accountType` | String | Yes | Enum: `BANK_ACCOUNT`, `UPI` |
| `bankName` | String | Conditional | Required if `BANK_ACCOUNT` |
| `accountNumber` | String | Conditional | Required if `BANK_ACCOUNT`, 9-18 digits |
| `ifscCode` | String | Conditional | Required if `BANK_ACCOUNT`, `^[A-Z]{4}0[A-Z0-9]{6}$` |
| `upiVpa` | String | Conditional | Required if `UPI`, `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$` |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "payoutAccountId": "4a5c6d7e-8f90-1234-abcd-ef0123456789",
    "accountType": "BANK_ACCOUNT",
    "maskedAccountNumber": "XXXXXXXXXX7890",
    "bankName": "HDFC Bank",
    "ifscCode": "HDFC0001234",
    "isDefault": true
  },
  "message": "Payout account added successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 3.6 List Payout Accounts
- **Method / Path:** `GET /api/v1/users/payout-accounts`
- **Auth:** Bearer Token (`HOST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "payoutAccountId": "4a5c6d7e-8f90-1234-abcd-ef0123456789",
      "accountType": "BANK_ACCOUNT",
      "maskedAccountNumber": "XXXXXXXXXX7890",
      "bankName": "HDFC Bank",
      "ifscCode": "HDFC0001234",
      "isDefault": true
    }
  ],
  "message": "Payout accounts retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 3.7 Delete Payout Account
- **Method / Path:** `DELETE /api/v1/users/payout-accounts/{id}`
- **Auth:** Bearer Token (`HOST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": null,
  "message": "Payout account deleted successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 4. Property Module (`/api/v1/properties`)

### 4.1 Create Property Listing (Draft)
- **Method / Path:** `POST /api/v1/properties`
- **Auth:** Bearer Token (`HOST`)
- **Description:** Creates a property listing in `DRAFT` state.

#### Request Example
```json
{
  "title": "Heritage Haveli in Old Udaipur",
  "description": "Exquisite 18th-century royal haveli overlooking Lake Pichola with traditional jharokhas and courtyards.",
  "propertyType": "HAVELI",
  "address": {
    "addressLine1": "14 Gangaur Ghat Marg",
    "addressLine2": "Near Jagdish Mandir",
    "city": "Udaipur",
    "state": "Rajasthan",
    "pincode": "313001",
    "latitude": 24.5797,
    "longitude": 73.6836
  },
  "basePricePaise": 850000,
  "cleaningFeePaise": 100000,
  "maxGuests": 6,
  "bedrooms": 3,
  "beds": 4,
  "bathrooms": 3,
  "cancellationPolicy": "MODERATE"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `title` | String | Yes | 5-150 characters |
| `description`| String | Yes | 20-5000 characters |
| `propertyType`| String | Yes | Enum: `HOMESTAY`, `HAVELI`, `HOUSEBOAT`, `FARMHOUSE`, `VILLA`, `TEA_ESTATE_COTTAGE`, `TREEHOUSE`, `APARTMENT`, `BUNGALOW` |
| `address.pincode`| String | Yes | Indian 6-digit pincode `^[1-9][0-9]{5}$` |
| `address.latitude` | Number | Yes | Between -90.0 and 90.0 |
| `address.longitude`| Number | Yes | Between -180.0 and 180.0 |
| `basePricePaise` | Integer | Yes | > 0 (in paise: ₹8,500.00 = 850000) |
| `cleaningFeePaise`| Integer | No | >= 0 (in paise) |
| `maxGuests` | Integer | Yes | Min 1, Max 50 |
| `cancellationPolicy`| String | Yes | `FLEXIBLE`, `MODERATE`, `STRICT` |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "title": "Heritage Haveli in Old Udaipur",
    "status": "DRAFT",
    "basePricePaise": 850000,
    "displayBasePrice": "₹8,500.00",
    "createdAt": "2026-11-20T17:30:00Z"
  },
  "message": "Listing draft created successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.2 Get Property Details
- **Method / Path:** `GET /api/v1/properties/{id}`
- **Auth:** Public
- **Description:** Retrieves full property details including amenities, house rules, and verified host summary.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "title": "Heritage Haveli in Old Udaipur",
    "description": "Exquisite 18th-century royal haveli overlooking Lake Pichola with traditional jharokhas and courtyards.",
    "propertyType": "HAVELI",
    "status": "PUBLISHED",
    "address": {
      "addressLine1": "14 Gangaur Ghat Marg",
      "addressLine2": "Near Jagdish Mandir",
      "city": "Udaipur",
      "state": "Rajasthan",
      "pincode": "313001",
      "latitude": 24.5797,
      "longitude": 73.6836
    },
    "basePricePaise": 850000,
    "displayBasePrice": "₹8,500.00",
    "cleaningFeePaise": 100000,
    "displayCleaningFee": "₹1,000.00",
    "gstPercentage": 18,
    "maxGuests": 6,
    "bedrooms": 3,
    "beds": 4,
    "bathrooms": 3,
    "cancellationPolicy": "MODERATE",
    "host": {
      "hostId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "displayName": "Aarav S.",
      "avatarUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/avatars/9b1deb4d.jpg",
      "isKycVerified": true,
      "memberSince": "2025-01-15T00:00:00Z"
    },
    "amenities": [
      {"name": "Wi-Fi", "category": "INTERNET", "icon": "wifi"},
      {"name": "Air Conditioning", "category": "CLIMATE", "icon": "air-vent"},
      {"name": "Rooftop Lake View", "category": "OUTDOOR", "icon": "sunset"}
    ],
    "houseRules": [
      {"rule": "Vegetarian cooking allowed only", "type": "DIETARY"},
      {"rule": "Quiet hours after 10:00 PM", "type": "NOISE"}
    ],
    "media": [
      {
        "mediaId": "c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f",
        "url": "https://s3.ap-south-1.amazonaws.com/travellgo-properties/3b2c1d0e/lake-view.jpg",
        "isCover": true,
        "caption": "Panoramic sunset over Lake Pichola"
      }
    ]
  },
  "message": "Property details retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.3 Update Property Listing
- **Method / Path:** `PUT /api/v1/properties/{id}`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Updates property configuration while in draft or published mode.

#### Request Example
```json
{
  "title": "Royal Heritage Haveli - Lake View Udaipur",
  "description": "Restored 18th-century lakeside haveli offering rooftop lake dining and traditional courtyard suites.",
  "basePricePaise": 950000,
  "cleaningFeePaise": 120000,
  "maxGuests": 8,
  "bedrooms": 4,
  "beds": 5,
  "bathrooms": 4,
  "cancellationPolicy": "MODERATE"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "title": "Royal Heritage Haveli - Lake View Udaipur",
    "basePricePaise": 950000,
    "displayBasePrice": "₹9,500.00"
  },
  "message": "Listing updated successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.4 Submit Property for Admin Approval
- **Method / Path:** `PATCH /api/v1/properties/{id}/submit`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Moves property from `DRAFT` to `PENDING_APPROVAL` status. Requires at least 3 photos, valid address, and pricing.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "status": "PENDING_APPROVAL"
  },
  "message": "Listing submitted for moderation",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.5 List Host's Own Properties
- **Method / Path:** `GET /api/v1/properties/my-listings`
- **Auth:** Bearer Token (`HOST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
      "title": "Royal Heritage Haveli - Lake View Udaipur",
      "status": "PUBLISHED",
      "basePricePaise": 950000,
      "displayBasePrice": "₹9,500.00",
      "city": "Udaipur",
      "coverPhotoUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-properties/3b2c1d0e/lake-view.jpg"
    }
  ],
  "message": "Host listings retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.6 Configure Amenities
- **Method / Path:** `POST /api/v1/properties/{id}/amenities`
- **Auth:** Bearer Token (`HOST` owner only)

#### Request Example
```json
{
  "amenityIds": [
    "11111111-2222-3333-4444-555555555555",
    "22222222-3333-4444-5555-666666666666",
    "33333333-4444-5555-6666-777777777777"
  ]
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "amenityCount": 3
  },
  "message": "Amenities updated successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.7 Configure House Rules
- **Method / Path:** `POST /api/v1/properties/{id}/house-rules`
- **Auth:** Bearer Token (`HOST` owner only)

#### Request Example
```json
{
  "rules": [
    {"rule": "Vegetarian food only inside the haveli", "isCustom": true},
    {"rule": "No smoking allowed in rooms or courtyards", "isCustom": false},
    {"rule": "Check-in after 1:00 PM, Check-out before 11:00 AM", "isCustom": false}
  ]
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "ruleCount": 3
  },
  "message": "House rules saved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.8 Generate S3 Presigned Upload URL
- **Method / Path:** `POST /api/v1/properties/{id}/media/upload-url`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Generates presigned AWS S3 upload URL for direct client browser uploads with server-side encryption.

#### Request Example
```json
{
  "fileName": "bedroom_suite_1.jpg",
  "contentType": "image/jpeg",
  "fileSizeBytes": 2451200
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `fileName` | String | Yes | Alphanumeric with `.jpg`, `.jpeg`, `.png`, `.webp` |
| `contentType` | String | Yes | `image/jpeg`, `image/png`, `image/webp` |
| `fileSizeBytes`| Integer | Yes | Max 10,485,760 bytes (10 MB) |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://travellgo-media.s3.ap-south-1.amazonaws.com/properties/3b2c1d0e/bedroom_suite_1.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=...",
    "mediaKey": "properties/3b2c1d0e/bedroom_suite_1.jpg",
    "expiresInSeconds": 900
  },
  "message": "Presigned upload URL generated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.9 Confirm S3 Media Upload
- **Method / Path:** `POST /api/v1/properties/{id}/media/confirm`
- **Auth:** Bearer Token (`HOST` owner only)

#### Request Example
```json
{
  "mediaKey": "properties/3b2c1d0e/bedroom_suite_1.jpg",
  "caption": "King Bedroom Suite with Jharokha View",
  "isCover": false,
  "displayOrder": 2
}
```

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "mediaId": "9f8e7d6c-5b4a-3a2b-1c0d-e1f2a3b4c5d6",
    "url": "https://s3.ap-south-1.amazonaws.com/travellgo-media/properties/3b2c1d0e/bedroom_suite_1.jpg",
    "caption": "King Bedroom Suite with Jharokha View",
    "isCover": false,
    "displayOrder": 2
  },
  "message": "Media confirmed and linked to property",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.10 Delete Property Media
- **Method / Path:** `DELETE /api/v1/properties/{id}/media/{mediaId}`
- **Auth:** Bearer Token (`HOST` owner only)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": null,
  "message": "Media deleted successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 4.11 Set Seasonal & Weekend Pricing
- **Method / Path:** `POST /api/v1/properties/{id}/seasonal-pricing`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Sets pricing rules for peak tourist seasons (e.g., Diwali, New Year in Rajasthan/Goa).

#### Request Example
```json
{
  "seasonName": "New Year & Peak Winter in Udaipur",
  "startDate": "2026-12-20",
  "endDate": "2027-01-05",
  "pricePaise": 1500000,
  "minimumStayDays": 3
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `seasonName` | String | Yes | 3-100 characters |
| `startDate` | String | Yes | `YYYY-MM-DD`, must be >= today |
| `endDate` | String | Yes | `YYYY-MM-DD`, must be >= `startDate` |
| `pricePaise` | Integer | Yes | > 0 (₹15,000.00 = 1500000) |
| `minimumStayDays`| Integer | No | Min 1 |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "ruleId": "6c7d8e9f-0a1b-2c3d-4e5f-6a7b8c9d0e1f",
    "seasonName": "New Year & Peak Winter in Udaipur",
    "startDate": "2026-12-20",
    "endDate": "2027-01-05",
    "pricePaise": 1500000,
    "displayPrice": "₹15,000.00",
    "minimumStayDays": 3
  },
  "message": "Seasonal pricing rule applied",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 5. Search Module (`/api/v1/search`)

### 5.1 PostGIS Geo-Spatial Property Search
- **Method / Path:** `GET /api/v1/search`
- **Auth:** Public
- **Description:** Searches published properties using PostgreSQL PostGIS `ST_DWithin` spatial indexing, calendar availability checks, price ranges, and amenity filters.

#### Query Parameters
| Parameter | Type | Required | Description | Example |
| :--- | :--- | :--- | :--- | :--- |
| `location` | String | No | Search query for city/region | `Udaipur` |
| `lat` | Number | No | Latitude coordinate | `24.5797` |
| `lng` | Number | No | Longitude coordinate | `73.6836` |
| `radius_km` | Integer | No | Distance radius (default 25) | `30` |
| `check_in` | String | No | Check-in date (`YYYY-MM-DD`) | `2027-01-01` |
| `check_out` | String | No | Check-out date (`YYYY-MM-DD`) | `2027-01-05` |
| `guests` | Integer | No | Number of guests | `4` |
| `min_price` | Integer | No | Minimum price in paise | `500000` |
| `max_price` | Integer | No | Maximum price in paise | `1500000` |
| `property_type`| String | No | Property type enum | `HAVELI` |
| `amenities` | String | No | Comma-separated amenity keys | `WIFI,AC` |
| `sort_by` | String | No | `PRICE_ASC`, `PRICE_DESC`, `RATING_DESC`, `DISTANCE` | `PRICE_ASC` |
| `page` | Integer | No | Page number (zero-indexed) | `0` |
| `size` | Integer | No | Page size (max 50) | `20` |

#### Request URL Example
```http
GET /api/v1/search?lat=24.5797&lng=73.6836&radius_km=25&check_in=2027-01-01&check_out=2027-01-05&guests=4&min_price=500000&max_price=1500000&property_type=HAVELI&amenities=WIFI,AC&sort_by=PRICE_ASC&page=0&size=20 HTTP/1.1
Host: localhost:8080
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
        "title": "Heritage Haveli in Old Udaipur",
        "propertyType": "HAVELI",
        "city": "Udaipur",
        "state": "Rajasthan",
        "distanceKm": 1.2,
        "basePricePaise": 850000,
        "displayBasePrice": "₹8,500.00",
        "averageRating": 4.92,
        "reviewCount": 38,
        "coverPhotoUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-properties/3b2c1d0e/lake-view.jpg",
        "coordinates": {
          "latitude": 24.5797,
          "longitude": 73.6836
        }
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Properties retrieved successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 5.2 Search Autocomplete
- **Method / Path:** `GET /api/v1/search/autocomplete?q=Mun`
- **Auth:** Public
- **Description:** Fast prefix-based autocomplete for Indian tourist destinations and cities.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "text": "Munnar, Kerala",
      "type": "DESTINATION",
      "latitude": 10.0889,
      "longitude": 77.0595
    },
    {
      "text": "Mumbai, Maharashtra",
      "type": "CITY",
      "latitude": 19.0760,
      "longitude": 72.8777
    }
  ],
  "message": "Autocomplete suggestions retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 5.3 Property Availability Calendar
- **Method / Path:** `GET /api/v1/search/properties/{id}/availability?month=2027-01`
- **Auth:** Public
- **Description:** Returns daily booking availability and applicable dynamic price per night for the specified month.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "month": "2027-01",
    "days": [
      {
        "date": "2027-01-01",
        "isAvailable": false,
        "pricePaise": 1500000,
        "displayPrice": "₹15,000.00"
      },
      {
        "date": "2027-01-02",
        "isAvailable": true,
        "pricePaise": 1500000,
        "displayPrice": "₹15,000.00"
      },
      {
        "date": "2027-01-10",
        "isAvailable": true,
        "pricePaise": 850000,
        "displayPrice": "₹8,500.00"
      }
    ]
  },
  "message": "Availability calendar retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 6. Booking Module (`/api/v1/bookings`)

### 6.1 Create Booking Reservation
- **Method / Path:** `POST /api/v1/bookings`
- **Auth:** Bearer Token (`GUEST`)
- **Description:** Acquires a 10-minute distributed Redis lock on `lock:property:{id}:{date}` for the requested stay period, computes GST (12% if daily price <= ₹7,500; 18% if > ₹7,500), creates a `PENDING_PAYMENT` booking, and fires `BookingCreatedEvent`.

#### Request Example
```json
{
  "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
  "checkInDate": "2027-01-15",
  "checkOutDate": "2027-01-18",
  "numGuests": 3,
  "guestNote": "Late check-in anticipated around 6:00 PM after Udaipur train arrival."
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `propertyId` | String | Yes | Valid UUIDv4 |
| `checkInDate` | String | Yes | `YYYY-MM-DD`, future date |
| `checkOutDate` | String | Yes | `YYYY-MM-DD`, strictly after `checkInDate` |
| `numGuests` | Integer | Yes | Between 1 and property max guest limit |
| `guestNote` | String | No | Max 500 characters |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "status": "PENDING_PAYMENT",
    "checkInDate": "2027-01-15",
    "checkOutDate": "2027-01-18",
    "numNights": 3,
    "numGuests": 3,
    "pricing": {
      "baseAmountPaise": 2550000,
      "displayBaseAmount": "₹25,500.00",
      "cleaningFeePaise": 100000,
      "displayCleaningFee": "₹1,000.00",
      "gstRatePercent": 18,
      "gstAmountPaise": 477000,
      "displayGstAmount": "₹4,770.00",
      "platformFeePaise": 76500,
      "displayPlatformFee": "₹765.00",
      "totalAmountPaise": 3203500,
      "displayTotalAmount": "₹32,035.00"
    },
    "expiresAt": "2026-11-20T17:40:00Z"
  },
  "message": "Booking reservation created. Please initiate payment within 10 minutes.",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Dates invalid or checkout before checkin.
- `409 Conflict`: Property is already booked or currently locked by another checkout session for the selected dates.

---

### 6.2 Get Booking Details
- **Method / Path:** `GET /api/v1/bookings/{id}`
- **Auth:** Bearer Token (Guest who booked, Property Host, or Admin)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "property": {
      "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
      "title": "Heritage Haveli in Old Udaipur",
      "city": "Udaipur",
      "state": "Rajasthan"
    },
    "guest": {
      "guestId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "name": "Aarav Sharma",
      "phoneNumber": "+919876543210"
    },
    "status": "CONFIRMED",
    "checkInDate": "2027-01-15",
    "checkOutDate": "2027-01-18",
    "totalAmountPaise": 3203500,
    "displayTotalAmount": "₹32,035.00",
    "paymentStatus": "CAPTURED",
    "createdAt": "2026-11-20T17:30:00Z"
  },
  "message": "Booking details retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 6.3 List Guest Bookings
- **Method / Path:** `GET /api/v1/bookings/my-bookings?status=CONFIRMED&page=0&size=20`
- **Auth:** Bearer Token (`GUEST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
        "propertyTitle": "Heritage Haveli in Old Udaipur",
        "checkInDate": "2027-01-15",
        "checkOutDate": "2027-01-18",
        "status": "CONFIRMED",
        "totalAmountPaise": 3203500,
        "displayTotalAmount": "₹32,035.00",
        "coverPhotoUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-properties/3b2c1d0e/lake-view.jpg"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Guest bookings retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 6.4 List Host Reservations
- **Method / Path:** `GET /api/v1/bookings/host/reservations?status=CONFIRMED&page=0&size=20`
- **Auth:** Bearer Token (`HOST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
        "guestName": "Aarav Sharma",
        "guestPhone": "+919876543210",
        "propertyTitle": "Heritage Haveli in Old Udaipur",
        "checkInDate": "2027-01-15",
        "checkOutDate": "2027-01-18",
        "numGuests": 3,
        "hostPayoutPaise": 2499000,
        "displayHostPayout": "₹24,990.00",
        "status": "CONFIRMED"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Host reservations retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 6.5 Cancel Booking
- **Method / Path:** `PATCH /api/v1/bookings/{id}/cancel`
- **Auth:** Bearer Token (Guest or Host)
- **Description:** Cancels booking, releases calendar locks, calculates refund according to property cancellation policy (`FLEXIBLE`, `MODERATE`, `STRICT`), and publishes `BookingCancelledEvent`.

#### Request Example
```json
{
  "reason": "Change in family travel plans due to personal emergency."
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "status": "CANCELLED",
    "cancellationPolicy": "MODERATE",
    "refundAmountPaise": 3203500,
    "displayRefundAmount": "₹32,035.00",
    "cancelledAt": "2026-11-20T17:35:00Z"
  },
  "message": "Booking cancelled and full refund initiated per policy",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 6.6 Host Check-In Guest
- **Method / Path:** `PATCH /api/v1/bookings/{id}/check-in`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Marks guest arrived at property, transitioning booking state from `CONFIRMED` to `CHECKED_IN`.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "status": "CHECKED_IN",
    "checkedInAt": "2027-01-15T13:45:00Z"
  },
  "message": "Guest checked in successfully",
  "timestamp": "2027-01-15T13:45:00Z"
}
```

---

## 7. Payment Module (`/api/v1/payments`)

### 7.1 Initiate Razorpay Payment Order
- **Method / Path:** `POST /api/v1/payments/initiate`
- **Auth:** Bearer Token (`GUEST`)
- **Description:** Creates Razorpay order in INR paise and logs pending transaction in escrow ledger.

#### Request Example
```json
{
  "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `bookingId` | String | Yes | Valid UUIDv4 of active booking |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "orderId": "order_NXg9fK5LmNpQrS",
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "amountPaise": 3203500,
    "currency": "INR",
    "razorpayKeyId": "rzp_test_1DP5mmOlF5G5ag",
    "customer": {
      "name": "Aarav Sharma",
      "email": "aarav.sharma@gmail.com",
      "contact": "+919876543210"
    }
  },
  "message": "Razorpay order initiated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 7.2 Razorpay Webhook Callback
- **Method / Path:** `POST /api/v1/payments/webhook`
- **Auth:** Public (HMAC-SHA256 signature verified against `X-Razorpay-Signature`)
- **Description:** Captures payment settlement, moves funds to platform escrow, transitions booking to `CONFIRMED`, and publishes `PaymentCompletedEvent`.

#### Headers Required
- `X-Razorpay-Signature`: HMAC hex digest of raw request payload using `RAZORPAY_WEBHOOK_SECRET`.

#### Request Example
```json
{
  "entity": "event",
  "account_id": "acc_BFsOcGQn57qCLD",
  "event": "payment.captured",
  "contains": ["payment"],
  "payload": {
    "payment": {
      "entity": {
        "id": "pay_NXh3c7KLo88LmZ",
        "order_id": "order_NXg9fK5LmNpQrS",
        "amount": 3203500,
        "currency": "INR",
        "status": "captured",
        "method": "upi",
        "vpa": "aarav.sharma@okhdfcbank",
        "captured": true
      }
    }
  },
  "created_at": 1795167000
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "status": "PROCESSED",
    "paymentId": "pay_NXh3c7KLo88LmZ"
  },
  "message": "Webhook processed successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

#### Error Responses
- `400 Bad Request`: Invalid signature or payload malformed.

---

### 7.3 Get Payment Status
- **Method / Path:** `GET /api/v1/payments/{bookingId}/status`
- **Auth:** Bearer Token

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "paymentId": "pay_NXh3c7KLo88LmZ",
    "orderId": "order_NXg9fK5LmNpQrS",
    "status": "CAPTURED",
    "method": "UPI",
    "amountPaise": 3203500,
    "displayAmount": "₹32,035.00",
    "paidAt": "2026-11-20T17:32:00Z"
  },
  "message": "Payment status retrieved",
  "timestamp": "2026-11-20T17:32:00Z"
}
```

---

### 7.4 Trigger Refund
- **Method / Path:** `POST /api/v1/payments/refunds/{bookingId}`
- **Auth:** Bearer Token (`ADMIN` or internal event-driven trigger)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "refundId": "rfnd_NXh8e7Lk019MmQ",
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "amountPaise": 3203500,
    "displayAmount": "₹32,035.00",
    "status": "PROCESSED"
  },
  "message": "Full refund processed via Razorpay",
  "timestamp": "2026-11-20T17:36:00Z"
}
```

---

### 7.5 List Host Payouts
- **Method / Path:** `GET /api/v1/payments/host/payouts?page=0&size=20`
- **Auth:** Bearer Token (`HOST`)
- **Description:** Payout records disbursed to host's registered bank or UPI account after guest check-in (T+1 day), minus 1% TDS under Section 194-O and 3% platform commission.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "payoutId": "pot_8f7e6d5c4b3a2a1b",
        "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
        "grossAmountPaise": 2550000,
        "platformCommissionPaise": 76500,
        "tdsAmountPaise": 25500,
        "netPayoutPaise": 2448000,
        "displayNetPayout": "₹24,480.00",
        "status": "SETTLED",
        "utrNumber": "HDFCN2611200001",
        "payoutDate": "2027-01-16T10:00:00Z"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Host payouts retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 7.6 Host Earnings Summary
- **Method / Path:** `GET /api/v1/payments/host/earnings-summary`
- **Auth:** Bearer Token (`HOST`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "lifetimeEarningsPaise": 48500000,
    "displayLifetimeEarnings": "₹4,85,000.00",
    "currentMonthEarningsPaise": 9500000,
    "displayCurrentMonthEarnings": "₹95,000.00",
    "pendingEscrowPaise": 2448000,
    "displayPendingEscrow": "₹24,480.00",
    "totalTdsDeductedPaise": 485000,
    "displayTotalTds": "₹4,850.00"
  },
  "message": "Earnings summary calculated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 7.7 Download GST Tax Invoice
- **Method / Path:** `GET /api/v1/payments/invoices/{bookingId}`
- **Auth:** Bearer Token (Guest or Host of the booking)
- **Description:** Returns full breakdown compliant with Indian GST laws, indicating SAC code 996311 (Accommodation services).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "invoiceNumber": "TG/2026-27/RJ-00492",
    "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
    "invoiceDate": "2026-11-20",
    "sacCode": "996311",
    "placeOfSupply": "08-Rajasthan",
    "customer": {
      "name": "Aarav Sharma",
      "address": "B-42 Malviya Nagar, Jaipur, Rajasthan - 302017",
      "gstin": null
    },
    "supplier": {
      "legalName": "TravellGo Hospitality Private Limited",
      "gstin": "08AABCT0123P1Z4",
      "state": "08-Rajasthan"
    },
    "taxableAmountPaise": 2650000,
    "cgstPaise": 238500,
    "sgstPaise": 238500,
    "igstPaise": 0,
    "totalInvoiceAmountPaise": 3203500,
    "displayTotalAmount": "₹32,035.00"
  },
  "message": "GST tax invoice retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 8. Review Module (`/api/v1/reviews`)

### 8.1 Submit Review (Double-Blind)
- **Method / Path:** `POST /api/v1/reviews/bookings/{bookingId}`
- **Auth:** Bearer Token (Guest or Host after checkout)
- **Description:** Submits review. Stays hidden until either both parties submit or the 14-day review window closes.

#### Request Example
```json
{
  "overallRating": 5,
  "reviewText": "Staying at this haveli was the highlight of our Udaipur trip. The sunset view over Lake Pichola from the terrace is breathtaking, and the traditional Rajasthani breakfast was delicious.",
  "categoryRatings": [
    {"category": "CLEANLINESS", "rating": 5},
    {"category": "ACCURACY", "rating": 5},
    {"category": "CHECK_IN", "rating": 5},
    {"category": "COMMUNICATION", "rating": 5},
    {"category": "LOCATION", "rating": 5},
    {"category": "VALUE", "rating": 4}
  ]
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `overallRating` | Integer | Yes | Between 1 and 5 |
| `reviewText` | String | Yes | 10 to 2000 characters |
| `categoryRatings` | Array | Yes | Exactly 6 items: `CLEANLINESS`, `ACCURACY`, `CHECK_IN`, `COMMUNICATION`, `LOCATION`, `VALUE` |
| `categoryRatings[].rating`| Integer| Yes | Between 1 and 5 |

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "reviewId": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d",
    "isPublished": false,
    "visibilityStatus": "PENDING_COUNTERPART_REVIEW",
    "windowClosesAt": "2027-02-01T23:59:59Z"
  },
  "message": "Review submitted. It will be published once the host reviews or when the 14-day window closes.",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 8.2 Get Booking Review Status
- **Method / Path:** `GET /api/v1/reviews/bookings/{bookingId}/status`
- **Auth:** Bearer Token

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "guestReviewed": true,
    "hostReviewed": false,
    "isDoubleBlindComplete": false,
    "daysRemaining": 11
  },
  "message": "Review status retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 8.3 Get Property Reviews
- **Method / Path:** `GET /api/v1/reviews/properties/{propertyId}?page=0&size=10`
- **Auth:** Public

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "reviewId": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d",
        "authorName": "Aarav Sharma",
        "authorAvatarUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/avatars/9b1deb4d.jpg",
        "overallRating": 5,
        "reviewText": "Staying at this haveli was the highlight of our Udaipur trip.",
        "createdAt": "2027-01-20T14:30:00Z"
      }
    ],
    "page": 0,
    "size": 10,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Property reviews retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 8.4 Get Property Review Summary
- **Method / Path:** `GET /api/v1/reviews/properties/{propertyId}/summary`
- **Auth:** Public

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "averageOverallRating": 4.92,
    "totalReviews": 38,
    "categories": {
      "cleanliness": 4.9,
      "accuracy": 4.95,
      "checkIn": 5.0,
      "communication": 4.9,
      "location": 5.0,
      "value": 4.8
    }
  },
  "message": "Review summary retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 8.5 Get User Reviews
- **Method / Path:** `GET /api/v1/reviews/users/{userId}`
- **Auth:** Public

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "totalReviewsAsGuest": 5,
    "averageRating": 4.9
  },
  "message": "User reputation retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 9. Notification Module (`/api/v1/notifications`)

### 9.1 Get Notification Preferences
- **Method / Path:** `GET /api/v1/notifications/preferences`
- **Auth:** Bearer Token

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "emailEnabled": true,
    "smsEnabled": true,
    "bookingUpdates": true,
    "promotionalUpdates": false
  },
  "message": "Notification preferences retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 9.2 Update Notification Preferences
- **Method / Path:** `PUT /api/v1/notifications/preferences`
- **Auth:** Bearer Token

#### Request Example
```json
{
  "emailEnabled": true,
  "smsEnabled": true,
  "bookingUpdates": true,
  "promotionalUpdates": false
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "emailEnabled": true,
    "smsEnabled": true,
    "bookingUpdates": true,
    "promotionalUpdates": false
  },
  "message": "Notification preferences updated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 10. Explore Module (`/api/v1/explore`) 🆕

### 10.1 Nearby Vehicle Rentals
- **Method / Path:** `GET /api/v1/explore/properties/{propertyId}/nearby-rentals?vehicle_type=SCOOTER&radius_km=10`
- **Auth:** Public
- **Description:** Returns nearby self-drive cars and scooters in Goa, Himachal, Rajasthan, etc.

#### Query Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `vehicle_type` | String | No | Enum: `CAR`, `SCOOTER`, `BIKE`, `ALL` (default `ALL`) |
| `radius_km` | Integer | No | Radius in kilometers (default 10, max 50) |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "rentalId": "rn-1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
      "vendorName": "Lake City Scooter & Bike Rentals",
      "vehicleModel": "Honda Activa 6G",
      "vehicleType": "SCOOTER",
      "dailyRatePaise": 50000,
      "displayDailyRate": "₹500.00 / day",
      "distanceKm": 0.8,
      "contactPhone": "+919829012345",
      "pickupLocation": "Near Jagdish Temple, Old City Udaipur"
    },
    {
      "rentalId": "rn-2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e",
      "vendorName": "Mewar Self-Drive Cars",
      "vehicleModel": "Maruti Suzuki Swift (Manual Petrol)",
      "vehicleType": "CAR",
      "dailyRatePaise": 220000,
      "displayDailyRate": "₹2,200.00 / day",
      "distanceKm": 1.5,
      "contactPhone": "+919829098765",
      "pickupLocation": "Delhi Gate, Udaipur"
    }
  ],
  "message": "Nearby rental options retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 10.2 Nearby Attractions & Heritage Places
- **Method / Path:** `GET /api/v1/explore/properties/{propertyId}/nearby-places?category=HERITAGE&radius_km=20`
- **Auth:** Public

#### Query Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `category` | String | No | Enum: `TEMPLE`, `HERITAGE`, `CAFE`, `VIEWPOINT`, `MARKET` |
| `radius_km`| Integer| No | Distance radius (default 15, max 50) |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "placeId": "plc-9901-city-palace",
      "name": "City Palace Complex Udaipur",
      "category": "HERITAGE",
      "distanceKm": 0.4,
      "estimatedDriveTimeMinutes": 5,
      "entryFeePaise": 30000,
      "displayEntryFee": "₹300.00",
      "openHours": "09:30 AM - 05:30 PM",
      "coverPhotoUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/places/city-palace.jpg",
      "summary": "Majestic palace complex built over 400 years by the Mewar dynasty on the banks of Lake Pichola."
    },
    {
      "placeId": "plc-9902-jagdish-temple",
      "name": "Jagdish Temple",
      "category": "TEMPLE",
      "distanceKm": 0.2,
      "estimatedDriveTimeMinutes": 2,
      "entryFeePaise": 0,
      "displayEntryFee": "Free Entry",
      "openHours": "05:00 AM - 09:00 PM",
      "coverPhotoUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-media/places/jagdish-temple.jpg",
      "summary": "Historic Indo-Aryan stone temple dedicated to Lord Vishnu, built in 1651 AD."
    }
  ],
  "message": "Nearby attractions retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 10.3 Attraction Place Details
- **Method / Path:** `GET /api/v1/explore/places/{placeId}`
- **Auth:** Public

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "placeId": "plc-9901-city-palace",
    "name": "City Palace Complex Udaipur",
    "category": "HERITAGE",
    "description": "Constructed atop a hill on the east bank of Lake Pichola, the City Palace is Rajasthan's largest royal palace complex, featuring delicate mirror work, marble balconies, and ornate courtyards.",
    "tips": "Book museum tickets online before 10 AM to skip long queues. The light and sound show begins at 7:00 PM.",
    "latitude": 24.5764,
    "longitude": 73.6835,
    "recommendedDuration": "2.5 to 3 hours"
  },
  "message": "Place details retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 10.4 AI Travel Concierge (Ask Question)
- **Method / Path:** `POST /api/v1/explore/concierge/ask`
- **Auth:** Bearer Token
- **Description:** Invokes Google Gemini LLM with context injected from the property's location, house rules, and nearby attractions to provide culturally authentic travel advice.

#### Request Example
```json
{
  "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
  "question": "What is the best spot near this haveli for traditional Dal Baati Churma and watching the sunset?"
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `propertyId` | String | Yes | Valid UUIDv4 |
| `question` | String | Yes | 5 to 500 characters |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "answer": "From your haveli at Gangaur Ghat, walk 3 minutes across Daiji Footbridge to Ambrai Ghat for the most iconic sunset view of the Lake Palace. For an authentic Rajasthani Dal Baati Churma, head to Krishna Dal Bati Restro near Jal Mahal (7 mins away) or enjoy rooftop dining right by the ghat at Upre by 1559 AD.",
    "suggestedFollowUps": [
      "Where can I hire a boat for Lake Pichola sunset cruise?",
      "What are the best shopping markets for Rajasthani bandhej and silver jewelry nearby?"
    ]
  },
  "message": "Concierge response generated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 10.5 AI Route Guidance ("How To Reach")
- **Method / Path:** `POST /api/v1/explore/concierge/how-to-reach`
- **Auth:** Public
- **Description:** Computes multimodal transit options (Air, Train, Taxi, Auto) to the property from key transit hubs (e.g., Udaipur Airport UDR, Udaipur City Railway Station UDZ).

#### Request Example
```json
{
  "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
  "fromLocation": "Maharana Pratap Airport (UDR)"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "destination": "Heritage Haveli in Old Udaipur, Gangaur Ghat",
    "distanceKm": 24.5,
    "recommendedMode": "PREPAID_TAXI",
    "options": [
      {
        "mode": "Prepaid Airport Cab",
        "durationMinutes": 45,
        "estimatedFarePaise": 80000,
        "displayFare": "₹800 - ₹900",
        "instructions": "Book prepaid taxi counter at arrival terminal. Since Old Udaipur lanes near Gangaur Ghat are narrow, cabs stop at Chandpole or Jagdish Chowk. The host will meet you or arrange an auto-rickshaw for the final 200 meters."
      },
      {
        "mode": "Auto Rickshaw from City Bus Stand",
        "durationMinutes": 20,
        "estimatedFarePaise": 15000,
        "displayFare": "₹150 - ₹200",
        "instructions": "Direct drop at Gangaur Ghat Chowk."
      }
    ]
  },
  "message": "Route guidance calculated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 10.6 AI Host Listing Description Generator
- **Method / Path:** `POST /api/v1/explore/host/generate-description`
- **Auth:** Bearer Token (`HOST` owner only)
- **Description:** Leverages Google Gemini LLM to generate an enticing, SEO-friendly listing description incorporating property type, amenities, and local vibes.

#### Request Example
```json
{
  "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "generatedTitle": "Lakeside Royal Haveli with Panoramic Pichola Sunset Terraces",
    "generatedDescription": "Immerse yourself in authentic Mewari royalty at this restored 18th-century heritage haveli. Perched steps from the shimmering waters of Lake Pichola, this homestay seamlessly blends antique Rajput jharokhas with modern luxury amenities. Sip morning masala chai while listening to temple bells, watch radiant crimson sunsets from the private rooftop, and stroll through historic cobblestone bazaars.",
    "highlights": [
      "Unrivaled panoramic views of Lake Pichola and the City Palace",
      "Authentic heritage architecture with traditional stone carvings",
      "Walkable distance to Jagdish Temple and Bagore Ki Haveli"
    ]
  },
  "message": "AI description generated successfully",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 11. Admin Module (`/api/v1/admin`)

### 11.1 List Pending Host KYC Verifications
- **Method / Path:** `GET /api/v1/admin/verifications?status=PENDING&page=0&size=20`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "verificationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
        "fullName": "Aarav Sharma",
        "panNumber": "ABCPS1234F",
        "panDocUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-docs/kyc/pan-9b1d.pdf",
        "aadhaarLast4": "5482",
        "aadhaarDocUrl": "https://s3.ap-south-1.amazonaws.com/travellgo-docs/kyc/aadhaar-masked-9b1d.pdf",
        "gstin": "08ABCPS1234F1Z5",
        "submittedAt": "2026-11-20T17:30:00Z"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Pending verifications retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 11.2 Approve Host KYC
- **Method / Path:** `PUT /api/v1/admin/verifications/{id}/approve`
- **Auth:** Bearer Token (`ADMIN`)

#### Request Example
```json
{
  "adminNotes": "Aadhaar UIDAI checksum matched and PAN card name verified with Income Tax portal."
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "verificationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "status": "APPROVED",
    "approvedAt": "2026-11-20T17:35:00Z"
  },
  "message": "Host KYC approved. User role promoted to HOST.",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 11.3 Reject Host KYC
- **Method / Path:** `PUT /api/v1/admin/verifications/{id}/reject`
- **Auth:** Bearer Token (`ADMIN`)

#### Request Example
```json
{
  "adminNotes": "PAN document copy is blurred and unreadable. Please re-upload high-resolution scan."
}
```

#### Validation Rules
| Field | Type | Required | Rule |
| :--- | :--- | :--- | :--- |
| `adminNotes` | String | Yes | Minimum 10 characters |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "verificationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "status": "REJECTED"
  },
  "message": "Host KYC rejected with notification dispatched to applicant",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 11.4 List Properties Pending Moderation
- **Method / Path:** `GET /api/v1/admin/properties/pending`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
      "title": "Heritage Haveli in Old Udaipur",
      "hostName": "Aarav Sharma",
      "propertyType": "HAVELI",
      "city": "Udaipur",
      "basePricePaise": 850000,
      "submittedAt": "2026-11-20T17:30:00Z"
    }
  ],
  "message": "Pending properties retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 11.5 Approve Property Listing
- **Method / Path:** `PATCH /api/v1/admin/properties/{id}/approve`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "status": "PUBLISHED"
  },
  "message": "Property approved and published to public search",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 11.6 Reject Property Listing
- **Method / Path:** `PATCH /api/v1/admin/properties/{id}/reject`
- **Auth:** Bearer Token (`ADMIN`)

#### Request Example
```json
{
  "reason": "Cover photo resolution does not meet 1920x1080 minimum quality standard."
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "propertyId": "3b2c1d0e-9f8a-7b6c-5d4e-3f2a1b0c9d8e",
    "status": "REJECTED"
  },
  "message": "Property rejected and feedback sent to host",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 11.7 Global Bookings Overview
- **Method / Path:** `GET /api/v1/admin/bookings?page=0&size=50`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
        "guestName": "Aarav Sharma",
        "propertyTitle": "Heritage Haveli in Old Udaipur",
        "checkInDate": "2027-01-15",
        "checkOutDate": "2027-01-18",
        "totalAmountPaise": 3203500,
        "status": "CONFIRMED",
        "createdAt": "2026-11-20T17:30:00Z"
      }
    ],
    "page": 0,
    "size": 50,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Admin bookings retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 11.8 Financial Escrow Ledger
- **Method / Path:** `GET /api/v1/admin/payments/ledger?page=0&size=50`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "ledgerId": "ldg-100234",
        "bookingId": "8f7e6d5c-4b3a-2a1b-0c9d-8e7f6a5b4c3d",
        "entryType": "CREDIT_ESCROW",
        "amountPaise": 3203500,
        "displayAmount": "₹32,035.00",
        "paymentReference": "pay_NXh3c7KLo88LmZ",
        "recordedAt": "2026-11-20T17:32:00Z"
      }
    ],
    "page": 0,
    "size": 50,
    "totalElements": 1,
    "totalPages": 1,
    "last": true
  },
  "message": "Financial ledger retrieved",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

### 11.9 Moderate / Delete Review
- **Method / Path:** `DELETE /api/v1/admin/reviews/{id}`
- **Auth:** Bearer Token (`ADMIN`)

#### Request Example
```json
{
  "reason": "Violates content policy: contains profane language and commercial spam."
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": null,
  "message": "Review removed by administrator",
  "timestamp": "2026-11-20T17:35:00Z"
}
```

---

### 11.10 Platform Dashboard Stats
- **Method / Path:** `GET /api/v1/admin/dashboard/stats`
- **Auth:** Bearer Token (`ADMIN`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "totalUsers": 14250,
    "activeHosts": 1820,
    "activeListings": 2940,
    "totalBookings": 8540,
    "gmvPaise": 4270000000,
    "displayGmv": "₹4,27,00,000.00",
    "totalPlatformRevenuePaise": 128100000,
    "displayPlatformRevenue": "₹12,81,000.00",
    "pendingKycCount": 14,
    "pendingPropertyModerations": 8
  },
  "message": "Platform stats generated",
  "timestamp": "2026-11-20T17:30:00Z"
}
```

---

## 12. Complete HTTP Status Code & RFC 7807 Error Catalog

| HTTP Status | Problem Detail `type` | Typical Trigger |
| :--- | :--- | :--- |
| `400 Bad Request` | `https://api.travellgo.com/errors/invalid-argument` | Missing required payload field, invalid regex pattern, or constraint failure |
| `401 Unauthorized` | `https://api.travellgo.com/errors/unauthorized` | Missing, expired, or corrupted Bearer JWT token |
| `403 Forbidden` | `https://api.travellgo.com/errors/forbidden` | Insufficient role privilege (e.g., Guest calling Host endpoint) |
| `404 Not Found` | `https://api.travellgo.com/errors/not-found` | Property, Booking, User, or Media entity does not exist |
| `409 Conflict` | `https://api.travellgo.com/errors/conflict` | Duplicate email/phone, or concurrent booking lock on calendar date |
| `429 Too Many Requests` | `https://api.travellgo.com/errors/rate-limit-exceeded` | OTP generation rate limit (max 5/hr) or search DDoS throttle |
| `500 Internal Server Error` | `https://api.travellgo.com/errors/server-error` | Unhandled runtime exception; safe error response generated without leaking stack traces |

---
*End of Master API Reference Specification.*
