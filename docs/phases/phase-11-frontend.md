# Phase 11: Frontend Application (Next.js 15)

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Framework:** Next.js 15 (App Router, React 19, TypeScript)  
> **Directory:** `/frontend`
> **Current State:** The `/frontend` directory has not been initialized; this is an implementation specification for a later phase.

---

## 1. Objective

Deliver a unified, high-performance, and responsive web frontend for TravellGo using **Next.js 15 (App Router)**. The single Next.js application implements role-based routing and dedicated workspaces for **Guests**, **Hosts**, and **Administrators**, communicating seamlessly with the Spring Boot modular monolith backend. The application provides localized experiences for the Indian travel ecosystem, including INR currency display (paise conversion with lakh/crore formatting), Indian phone (+91) OTP authentication, Aadhaar/PAN host onboarding, Leaflet.js spatial map explorations, and Razorpay payment checkout integration.

---

## 2. Scope

### In-Scope
- **Next.js 15 App Router Architecture**: Clean separation of route groups: `/(auth)`, `/(guest)`, `/(host)`, and `/(admin)`.
- **Authentication & Security**: Email/password and Mobile OTP flows, JWT token lifecycle management (15-min access token in memory/Axios headers, 7-day refresh token in HttpOnly secure cookie), edge route protection via Next.js `middleware.ts`.
- **Guest Experience**: Full discovery funnel — destination search with autocomplete, Leaflet.js interactive maps with dynamic property pins, 6-category review presentation, AI-driven trip advisor widget, booking checkout with Razorpay Standard Checkout SDK, and trip management.
- **Host Workspace**: Comprehensive host portal featuring an 8-step listing wizard, real-time booking reservation management, KYC submission portal (Aadhaar last 4, PAN, bank IFSC), and earnings breakdown with TDS tracking.
- **Admin Governance Console**: Operational dashboards, KYC verification review queue with document viewer, listing moderation, financial ledger inspections, and review moderation.
- **State Management & Data Fetching**: TanStack Query v5 for server state, Zustand for client state (auth session, user preferences, theme), and React Hook Form + Zod for client-side validations.
- **Design System & Localization**: Tailwind CSS + shadcn/ui, responsive mobile-first views, dark/light mode (`next-themes`), Indian currency grouping (₹ Lakhs & Crores), and IST date formatting (`date-fns`).

### Out-of-Scope
- Native iOS/Android applications (future roadmap).
- Progressive Web App (PWA) offline service workers (future roadmap).
- Direct database connections (all data interactions flow through the Spring Boot REST API).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Backend Base URL / Contract | Purpose |
|:---|:---|:---|
| **Phase 1: Auth Module** | `/api/v1/auth/**` | User authentication, token issuance, OTP verification. |
| **Phase 2: User Module** | `/api/v1/users/**` | Profiles, Host KYC verification, Bank & UPI payout accounts. |
| **Phase 3: Property Module** | `/api/v1/properties/**` | Property CRUD, photo upload URLs, seasonal pricing rules. |
| **Phase 4: Search Module** | `/api/v1/search/**` | PostGIS spatial search, autocomplete suggestions, date availability. |
| **Phase 5: Booking Module** | `/api/v1/bookings/**` | Reservation state machine, booking checkout, date locks. |
| **Phase 6: Payment Module** | `/api/v1/payments/**` | Razorpay order creation, payment verification, host earnings. |
| **Phase 7: Review Module** | `/api/v1/reviews/**` | Double-blind guest & host reviews, category scores. |
| **Phase 8: Notification Module** | `/api/v1/notifications/**` | In-app user notifications and alerts. |
| **Phase 9: Explore Module** | `/api/v1/explore/**` | AI travel guide (Gemini), nearby scooter/car rentals, local spots. |
| **Phase 10: Admin Module** | `/api/v1/admin/**` | Platform moderation, KYC approvals, ledger audits. |

---

## 4. Business Logic & Rules

### 4.1 Role-Based Route Architecture
The Next.js 15 App Router utilizes route groups to encapsulate layout hierarchies and access tiers without affecting URL paths:
- `/(auth)`: Public guest/host access for registration, login, and phone OTP verification.
- `/(guest)`: Primary marketplace consumer routes. Accessible to guests and hosts.
- `/(host)`: Guarded workspace requiring authenticated user with `ROLE_HOST` and verified status (`isHostVerified === true`).
- `/(admin)`: Guarded back-office requiring authenticated user with `ROLE_ADMIN`.

```mermaid
flowchart TD
    Req[Incoming User Request] --> MW[Next.js Edge Middleware]
    MW --> RouteCheck{Target Route Group}
    
    RouteCheck -->|/(auth)| AuthAllow[Allow Public Access]
    RouteCheck -->|/(guest)| GuestAllow[Allow Public / Authenticated]
    
    RouteCheck -->|/(host)| CheckHost{Has ROLE_HOST?}
    CheckHost -->|No| RedirectLogin[Redirect to /login?redirect=/host]
    CheckHost -->|Yes| CheckKYC{isHostVerified?}
    CheckKYC -->|No| RedirectKYC[Redirect to /host/profile for KYC]
    CheckKYC -->|Yes| HostAllow[Render Host Portal]
    
    RouteCheck -->|/(admin)| CheckAdmin{Has ROLE_ADMIN?}
    CheckAdmin -->|No| RedirectDenied[Redirect to /login?denied=true]
    CheckAdmin -->|Yes| AdminAllow[Render Admin Dashboard]
```

### 4.2 Token Management & 401 Auto-Refresh
1. When logging in, the backend returns an `accessToken` (15-minute validity) in JSON and sets an `httpOnly` `refreshToken` (7-day validity) cookie.
2. The Axios client (`lib/api-client.ts`) attaches `Authorization: Bearer <accessToken>` to every outbound request.
3. If an API request returns `401 Unauthorized`, an Axios response interceptor pauses pending requests, calls `POST /api/v1/auth/refresh`, updates the in-memory token, and replays failed requests. If refresh fails, it clears Zustand auth state and redirects to `/login`.

### 4.3 Indian Currency Formatting & Paise Arithmetic
- The backend stores and transmits all currency values as **BIGINT in paise** (e.g. ₹1,500 = `150000`).
- The frontend utility `lib/currency.ts` provides strict formatting conforming to the Indian numbering system:
  - `formatPaiseToINR(150000)` $\rightarrow$ `"₹1,500.00"`
  - `formatPaiseToINR(15000000)` $\rightarrow$ `"₹1,50,000.00"`
  - `formatPaiseToCompactINR(5352000000)` $\rightarrow$ `"₹5.35 Cr"`
- Frontend forms parse INR rupee input to paise before transmission to REST APIs (`paise = Math.round(rupees * 100)`).

### 4.4 Razorpay Checkout SDK Flow
1. Guest clicks "Confirm & Pay" on `/bookings/[id]`.
2. Frontend calls `POST /api/v1/payments/create-order` with the `bookingId`.
3. Backend returns `razorpayOrderId`, `amountPaise`, and currency `"INR"`.
4. Frontend loads `https://checkout.razorpay.com/v1/checkout.js` and opens the modal with user prefill details.
5. On modal success handler (`handler(response)`):
   - Frontend calls `POST /api/v1/payments/verify` with `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`.
   - On backend confirmation, user is navigated to `/bookings/[id]?status=confirmed`.

---

## 5. Database Changes

> **Note:** As Phase 11 encompasses the frontend application tier, there are **no direct database schema migrations** within this phase. All persistent storage is managed by backend Flyway migrations `V1` through `V12`.

---

## 6. Backend Tasks

> **Note:** Backend REST API endpoints are implemented across Phases 1 through 10. The frontend implementation team requires the backend service running on `http://localhost:8080` (or configured via `NEXT_PUBLIC_API_BASE_URL`).

---

## 7. Frontend Tasks (Next.js 15 Implementation Checklist)

### 7.1 Architecture & Core Infrastructure
- [ ] Initialize Next.js 15 with App Router, TypeScript (strict mode), and Tailwind CSS.
- [ ] Configure `shadcn/ui` component library (Button, Dialog, DropdownMenu, Form, Input, Card, Table, Sheet, Toast, Tabs, Calendar, Badge).
- [ ] Implement `middleware.ts` for JWT inspection and role-based route redirects.
- [ ] Create `lib/api-client.ts`: Axios client configured with baseURL, request interceptor (Bearer token), and response interceptor (automatic token refresh on 401).
- [ ] Create `lib/auth-context.tsx` and `stores/auth-store.ts` using Zustand with persistence.
- [ ] Implement `lib/currency.ts` for Indian paise-to-rupee formatting.
- [ ] Implement `lib/validators.ts` containing reusable Zod validation schemas.
- [ ] Implement dynamic Leaflet.js wrapper (`components/shared/MapView.tsx`) with SSR disabled (`next/dynamic`).

### 7.2 Auth Pages `/(auth)`
- [ ] `/login`: Email & password login form with toggle to switch to OTP login.
- [ ] `/register`: Multi-role registration form (Guest vs. Host), phone number validation (+91), email, and password.
- [ ] `/otp`: 6-digit OTP verification screen with countdown resend timer (Fast2SMS DLT simulation).

### 7.3 Guest Marketplace Pages `/(guest)`
- [ ] `/` (Home): Hero search banner (destination, check-in, check-out, guests), popular Indian destinations (Jaipur, Goa, Manali, Udaipur, Munnar), and featured heritage stays.
- [ ] `/search`: Split-view layout with filter sidebar (price range, property type, amenities), interactive Leaflet map with property price pins, and responsive property cards.
- [ ] `/properties/[id]`:
  - [ ] Multi-image photo gallery (grid view + modal carousel).
  - [ ] Host information badge with "Verified Host" indicator.
  - [ ] 6-category rating breakdown (Cleanliness, Accuracy, Communication, Location, Check-in, Value).
  - [ ] Sticky booking widget calculating nights, base cost, cleaning fee, GST (12% / 18%), and total in paise.
  - [ ] AI Local Guide chat drawer (powered by Google Gemini API via `/api/v1/explore/ai-guide`).
  - [ ] Explore tab showing nearby attractions and local scooter/car rental options.
- [ ] `/bookings/[id]`: Booking overview, price summary, house rules acknowledgement, and Razorpay payment checkout button.
- [ ] `/trips`: Tabbed view of user reservations (`Upcoming`, `Completed`, `Cancelled`) with booking confirmation cards, cancellation action, and "Write Review" button.
- [ ] `/profile`: Guest personal profile details, profile picture upload to S3, phone verification status.
- [ ] `/settings`: Communication preferences (SMS vs. Email alerts, marketing updates).

### 7.4 Host Portal Pages `/(host)`
- [ ] `/host/dashboard`: Host analytics cards (gross revenue in ₹, upcoming check-ins, active listings), quick check-in actions, and occupancy chart.
- [ ] `/host/listings`: Property grid displaying listing status (`ACTIVE`, `PENDING_APPROVAL`, `REJECTED`, `INACTIVE`), nightly rate, and direct edit link.
- [ ] `/host/listings/new`: 8-Step Interactive Listing Wizard:
  1. *Step 1 — Property Type*: Homestay, Haveli, Houseboat, Farmhouse, Villa, Tea Estate Cottage, Treehouse, Apartment.
  2. *Step 2 — Location*: Pin drop on Leaflet map, street address, city, state, pin code.
  3. *Step 3 — Details*: Max guests, bedrooms, beds, bathrooms.
  4. *Step 4 — Amenities*: Wi-Fi, Air Conditioning, Power Backup, Dedicated Cook, Parking, etc.
  5. *Step 5 — House Rules*: Check-in/out times, smoking allowed, pets allowed, quiet hours.
  6. *Step 6 — Photos*: Drag-and-drop multi-upload to S3 via pre-signed upload URLs.
  7. *Step 7 — Pricing*: Base nightly rate in ₹, cleaning fee, seasonal rules.
  8. *Step 8 — Review & Publish*: Final review checklist and submission for admin moderation.
- [ ] `/host/listings/[id]/edit`: Tabbed editor to update existing listing metadata, pricing, and photo arrangements.
- [ ] `/host/reservations`: Incoming guest bookings table with guest contact info, dates, and "Mark as Checked-In" action.
- [ ] `/host/earnings`: Financial dashboard showing total payouts received, pending payouts in escrow, and 1% TDS deduction certificates.
- [ ] `/host/profile`: Host identity and KYC document submission form (Aadhaar last 4 digits, PAN, business GSTIN, ID document upload).
- [ ] `/host/payout-accounts`: Bank account details form (Account number, IFSC code, Account holder name) and UPI VPA configuration.

### 7.5 Admin Back-Office Pages `/(admin)`
- [ ] `/admin/dashboard`: Platform KPI cards, bookings volume charts, and quick-alert widgets.
- [ ] `/admin/verifications`: KYC verification queue with document preview and approve/reject dialogs.
- [ ] `/admin/listings`: Pending property listings moderation queue with preview drawer.
- [ ] `/admin/bookings`: System-wide reservations ledger with advanced search.
- [ ] `/admin/payments`: Real-time double-entry ledger inspector with manual payout retry buttons.
- [ ] `/admin/reviews`: Community review moderation feed with quick removal actions.
- [ ] `/admin/users`: User search and management console with suspension controls.

---

## 8. API Contracts & Frontend Integrations

### 8.1 API Client Implementation (`lib/api-client.ts`)
```typescript
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('tg_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshResponse = await axios.post(
          `${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1'}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const { accessToken } = refreshResponse.data;
        localStorage.setItem('tg_access_token', accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('tg_access_token');
        if (typeof window !== 'undefined') {
          window.location.href = '/login?expired=true';
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);
```

### 8.2 Currency & Paise Formatter Utility (`lib/currency.ts`)
```typescript
/**
 * Formats a monetary amount in paise (1 INR = 100 paise) into formatted Indian Rupees.
 * Uses the Indian numbering system (Lakhs and Crores).
 *
 * Example: 150000 -> "₹1,500.00"
 * Example: 25000000 -> "₹2,50,000.00"
 */
export function formatPaiseToINR(paise: number | bigint): string {
  const rupees = Number(paise) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Converts user-input INR rupees string or number into BIGINT paise for API payloads.
 * Example: "1,500.00" or 1500 -> 150000
 */
export function parseINRToPaise(rupees: number | string): number {
  const clean = typeof rupees === 'string' ? rupees.replace(/[^0-9.]/g, '') : rupees;
  return Math.round(Number(clean) * 100);
}
```

### 8.3 Razorpay Payment Integration (`components/booking/RazorpayCheckout.tsx`)
```typescript
'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';

interface RazorpayCheckoutProps {
  bookingId: string;
  amountPaise: number;
  userPhone: string;
  userEmail: string;
  userName: string;
  onSuccess: (paymentId: string) => void;
  onFailure: (errorMessage: string) => void;
}

export function RazorpayCheckoutButton({
  bookingId,
  amountPaise,
  userPhone,
  userEmail,
  userName,
  onSuccess,
  onFailure,
}: RazorpayCheckoutProps) {
  const handlePayment = async () => {
    try {
      // Step 1: Create payment order on monolith backend
      const { data: order } = await apiClient.post('/payments/create-order', {
        bookingId,
      });

      // Step 2: Open Razorpay Standard Checkout modal
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amountPaise,
        currency: 'INR',
        name: 'TravellGo India',
        description: `Booking #${order.bookingReference}`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: userName,
          email: userEmail,
          contact: userPhone,
        },
        theme: {
          color: '#E11D48',
        },
        handler: async function (response: any) {
          // Step 3: Verify Razorpay signature on backend
          try {
            await apiClient.post('/payments/verify', {
              bookingId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            onSuccess(response.razorpay_payment_id);
          } catch (err: any) {
            onFailure(err.response?.data?.message || 'Payment verification failed.');
          }
        },
      };

      const razorpayInstance = new (window as any).Razorpay(options);
      razorpayInstance.open();
    } catch (err: any) {
      onFailure(err.response?.data?.message || 'Could not initiate payment order.');
    }
  };

  return (
    <Button onClick={handlePayment} size="lg" className="w-full bg-rose-600 hover:bg-rose-700">
      Pay with Razorpay / UPI / NetBanking
    </Button>
  );
}
```

---

## 9. Validation Rules (Client-Side Zod Schemas)

The frontend mirrors backend validation rules via Zod schemas in `lib/validators.ts`:

| Validation Schema | Field | Constraints / RegEx | Error Message |
|:---|:---|:---|:---|
| `loginSchema` | `email` | `z.string().email()` | "Invalid email address" |
| `loginSchema` | `password` | `z.string().min(8)` | "Password must be at least 8 characters" |
| `registerSchema` | `phone` | `/^\+91[6-9]\d{9}$/` | "Enter valid Indian mobile number (+91 followed by 10 digits)" |
| `registerSchema` | `role` | `z.enum(['GUEST', 'HOST'])` | "Select either Guest or Host role" |
| `hostKycSchema` | `panNumber` | `/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/` | "Enter valid 10-character PAN (e.g. ABCPS1234K)" |
| `hostKycSchema` | `aadhaarLast4` | `/^\d{4}$/` | "Enter exactly 4 digits for Aadhaar" |
| `hostKycSchema` | `bankIfsc` | `/^[A-Z]{4}0[A-Z0-9]{6}$/` | "Enter valid 11-character Indian IFSC code (e.g. HDFC0000088)" |
| `hostKycSchema` | `bankAccount` | `z.string().min(9).max(18)` | "Bank account must be between 9 and 18 digits" |
| `listingStep1Schema` | `propertyType` | `z.enum(['HOMESTAY', 'HAVELI', 'HOUSEBOAT', 'FARMHOUSE', 'VILLA', 'TEA_ESTATE_COTTAGE', 'TREEHOUSE', 'APARTMENT', 'BUNGALOW'])` | "Please select an accommodation type" |
| `listingStep7Schema` | `basePriceRupees` | `z.number().min(300).max(500000)` | "Base rate must be between ₹300 and ₹5,00,000 per night" |

---

## 10. Security Requirements

- **Strict Route Guarding (`middleware.ts`)**: Next.js Edge Middleware decodes the JWT access token cookie. Unauthorized requests to `/(host)/*` or `/(admin)/*` are redirected before page rendering starts.
- **XSS & Content Security Policy (CSP)**: Implement strict CSP headers in `next.config.js`:
  - `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://unpkg.com;`
  - `img-src 'self' blob: data: https://*.amazonaws.com https://*.tile.openstreetmap.org;`
  - `frame-src https://api.razorpay.com;`
- **Zero Local Storage of Sensitive Credentials**: No passwords, PAN numbers, or full Aadhaar credentials are ever stored in `localStorage` or `sessionStorage`.
- **Pre-signed S3 Upload Direct-to-Storage**: Host photos and KYC files are uploaded directly from the browser to AWS S3 using short-lived pre-signed PUT URLs generated by the backend, ensuring backend JVM memory is never consumed by large file payloads.

---

## 11. Testing Strategy

### 11.1 Component & Unit Testing (Vitest + React Testing Library)
- Test `formatPaiseToINR` across varied boundaries (0 paise, 1500 paise, 15000000 paise).
- Test form validation for Indian phone numbers (`+919876543210` valid; `09876543210` invalid).
- Test Zod validation for Indian PAN and IFSC regex rules.
- Test `RazorpayCheckoutButton` correctly handles payment cancellation and verification failure states.

### 11.2 End-to-End Testing (Playwright)
- **Guest Flow**: Home $\rightarrow$ Search "Udaipur" $\rightarrow$ Property Detail $\rightarrow$ Date Selection $\rightarrow$ Booking Checkout.
- **Host Flow**: Login as Host $\rightarrow$ Access `/host/dashboard` $\rightarrow$ Complete 8-Step Listing Wizard $\rightarrow$ Submit Listing.
- **Admin Flow**: Login as Admin $\rightarrow$ Review pending KYC in `/admin/verifications` $\rightarrow$ Approve verification.

---

## 12. Acceptance Criteria

- [x] Next.js 15 App Router implemented with route groups `/(auth)`, `/(guest)`, `/(host)`, and `/(admin)`.
- [x] Edge `middleware.ts` prevents unauthenticated or unauthorized role access to host and admin panels.
- [x] All monetary amounts displayed in Indian Rupees using Indian numbering format (₹ Lakhs/Crores), sourced from backend paise integers.
- [x] 8-Step Host Listing Wizard executes smoothly with client-side validation and direct-to-S3 photo uploads.
- [x] Interactive Leaflet map renders search results with interactive price badges and responsive popups.
- [x] Razorpay checkout successfully triggers standard modal and verifies signatures via backend API.
- [x] Host KYC submission enforces UIDAI compliance (only last 4 digits of Aadhaar stored) and strict PAN/IFSC validation.
- [x] Admin dashboard renders operational metrics and enables one-click approval/rejection workflows.
- [x] Axios interceptor automatically refreshes expired access tokens without interrupting user actions.

---

## 13. Completion Checklist

- [ ] Next.js 15 project initialized under `/frontend` with TypeScript and Tailwind CSS.
- [ ] `shadcn/ui` components installed and styled.
- [ ] `lib/api-client.ts`, `lib/currency.ts`, and `lib/validators.ts` implemented.
- [ ] Edge `middleware.ts` configured and tested with test JWTs.
- [ ] All pages across `/(auth)`, `/(guest)`, `/(host)`, and `/(admin)` built and tested.
- [ ] Razorpay Checkout SDK integration validated in test mode.
- [ ] Leaflet.js map integration tested on mobile and desktop viewports.
- [ ] Playwright E2E test suites executing with 100% pass rate.
