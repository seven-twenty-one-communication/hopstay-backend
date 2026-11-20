# Phase 10: Admin Module — Governance, KYC Moderation & Financial Oversight

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Target Package:** `com.travellgo.admin`  
> **Database Migration:** `V12__create_admin_tables.sql`

---

## 1. Objective

Deliver a secure, auditable, and centralized governance back-office within the TravellGo Modular Monolith. The **Admin Module** empowers platform operations personnel to inspect and approve host KYC submissions (PAN, Aadhaar last-4, bank details, GSTIN), moderate property listings before publication, supervise reservations across the ecosystem, inspect the platform double-entry financial ledger, moderate inappropriate community reviews, manage user lifecycle states (active, suspended), and monitor core platform health and KPIs via an aggregate executive dashboard.

---

## 2. Scope

### In-Scope
- **Host KYC Moderation**: Real-time review queue of submitted host identities; approval elevates user to `ROLE_HOST`; rejection captures mandatory administrative feedback.
- **Listing Moderation**: Inspection of new/updated property listings (photos, descriptions, house rules, pricing) prior to public discoverability; triggers `ListingApprovedEvent` or `ListingRejectedEvent`.
- **System-Wide Booking Supervision**: Global view of all reservations with status filtering, guest/host metadata, cancellation override, and issue escalation.
- **Financial Ledger & Payout Oversight**: Read-only inspection of the double-entry accounting ledger (`pay_ledger_entries`), platform commission verification, TDS deduction audits, and manual triggering/re-trying of host payouts via Razorpay Payouts.
- **Review Moderation**: Soft-deletion of flagged or defamatory guest/host reviews with audit logging and in-process recalculation of property aggregate scores.
- **User Lifecycle Management**: Searchable user directory across all roles (`GUEST`, `HOST`, `ADMIN`); administrative suspension, activation, and role upgrades.
- **Tamper-Evident Audit Logging**: Append-only transactional audit trail (`admin_audit_logs`) tracking administrative user ID, action, entity type, entity ID, previous/new JSON snapshots, and client IP address.
- **Executive KPI Dashboard**: High-performance aggregate statistics across database tables (`auth_users`, `prop_properties`, `book_bookings`, `pay_payment_orders`) for operational metrics.

### Out-of-Scope
- Microservice API gateway or proxy layer (all operations run in-process via direct Java `@Service` injection).
- Direct end-user payment processing (delegated to the Payment Module).
- Automated ML image moderation (handled through manual staff queue; external computer vision is future roadmap).
- Customer support live-chat ticketing engine (Zendesk/Freshdesk integration handled externally).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Required Interfaces & Resources | Reason for Dependency |
|:---|:---|:---|
| **Phase 1: Auth Module** (`com.travellgo.auth`) | `UserRepository`, `ROLE_ADMIN` authority, JWT token verification filter | Secures administrative endpoints with `@PreAuthorize("hasRole('ADMIN')")`. |
| **Phase 2: User Module** (`com.travellgo.user`) | `HostKycRepository`, `UserService.updateHostKycStatus()` | Fetches KYC dossiers and updates verification state. |
| **Phase 3: Property Module** (`com.travellgo.property`) | `PropertyService.updateListingStatus()`, `PropertyRepository` | Approves or rejects listings and alters property visibility. |
| **Phase 5: Booking Module** (`com.travellgo.booking`) | `BookingRepository`, `BookingService.adminCancelBooking()` | Supplies global reservation search and dispute cancellation. |
| **Phase 6: Payment Module** (`com.travellgo.payment`) | `PaymentLedgerRepository`, `PayoutService.triggerManualPayout()` | Exposes double-entry ledger records and payout execution. |
| **Phase 7: Review Module** (`com.travellgo.review`) | `ReviewService.deleteReviewByAdmin()` | Soft-deletes reviews and recomputes property rating aggregates. |
| **Phase 8: Notification Module** (`com.travellgo.notification`) | `ApplicationEventPublisher` (Spring Events) | Dispatches SMS (DLT-compliant) and emails on approval/rejection. |

---

## 4. Business Logic & Rules

### 4.1 In-Process Modular Monolith Communication
- The Admin Module does **not** duplicate business logic or make external HTTP/REST calls.
- It injects peer module service interfaces directly via Spring IoC (`UserService`, `PropertyService`, `BookingService`, `PayoutService`, `ReviewService`).
- Asynchronous notifications are dispatched via Spring `ApplicationEventPublisher`. All events execute within the same JVM instance.

### 4.2 Append-Only Audit Trail Rule
- Every state mutation executed by an admin must create an immutable record in `admin_audit_logs`.
- The `admin_audit_logs` table has **no** SQL `UPDATE` or `DELETE` grants in application database user permissions.
- Captures `old_value` and `new_value` as PostgreSQL `JSONB` structures to record full diff snapshots.
- Captures client IP address (`X-Forwarded-For` or `HttpServletRequest.getRemoteAddr()`).

### 4.3 KYC Verification State Machine
- When an admin approves KYC (`PUT /api/v1/admin/verifications/{id}/approve`):
  1. Status updates from `PENDING` to `VERIFIED`.
  2. `is_host_verified` on `user_profiles` is set to `true`.
  3. `auth_users.role` is upgraded to `HOST` if currently `GUEST`.
  4. Spring event `HostKycApprovedEvent` is published to trigger SMS and Email via Notification module.
- When an admin rejects KYC (`PUT /api/v1/admin/verifications/{id}/reject`):
  1. Rejection requires a mandatory reason string (`adminNotes`, minimum 10 characters).
  2. Status updates to `REJECTED`.
  3. Spring event `HostKycRejectedEvent` is published with the reason for user remediation.

```mermaid
stateDiagram-v2
    [*] --> PENDING : Host submits Aadhaar/PAN/Bank
    PENDING --> VERIFIED : Admin approves KYC
    PENDING --> REJECTED : Admin rejects with reason
    REJECTED --> PENDING : Host resubmits documents
    VERIFIED --> SUSPENDED : Admin fraud/compliance action
    SUSPENDED --> VERIFIED : Admin compliance reinstatement
```

### 4.4 Property Listing Moderation
- Newly published properties enter `PENDING_APPROVAL` status.
- Admin reviews listing photographs (hosted on AWS S3, accessed via temporary pre-signed GET URLs), amenities, description, base price, and safety rules.
- **Approval**: Sets status to `ACTIVE`. Fires `ListingApprovedEvent`.
- **Rejection**: Requires `reason` (min 15 chars). Sets status to `REJECTED`. Fires `ListingRejectedEvent`.

### 4.5 Financial Ledger & Payout Controls
- Admin can review the immutable platform balance sheet across escrow, commissions, host payables, and TDS.
- In-process manual payout trigger: If an automated Razorpay payout fails due to bank webhook timeout or invalid IFSC, an admin can retry the payout via `POST /api/v1/admin/payments/payouts/{id}/retry`.

### 4.6 Review Removal & Score Recomputation
- Deleting an abusive review sets `is_deleted = true` in `rev_reviews`.
- Admin service immediately calls `ReviewService.recalculatePropertyRating(propertyId)` within a shared database transaction (`@Transactional`), ensuring zero rating drift.

---

## 5. Database Changes (DDL & Flyway)

### Flyway Migration: `V12__create_admin_tables.sql`

```sql
-- Flyway Migration: V12__create_admin_tables.sql
-- Module: Admin (com.travellgo.admin)
-- Description: Audit logging and administrative governance tables

CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    old_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(45) NOT NULL,
    user_agent VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance and historical queries
CREATE INDEX idx_admin_audit_created_at ON admin_audit_logs(created_at DESC);
CREATE INDEX idx_admin_audit_entity ON admin_audit_logs(entity_type, entity_id);
CREATE INDEX idx_admin_audit_admin_user ON admin_audit_logs(admin_user_id);
CREATE INDEX idx_admin_audit_action ON admin_audit_logs(action);

-- Comment documentation
COMMENT ON TABLE admin_audit_logs IS 'Append-only audit ledger of all administrative interventions and moderation actions';
COMMENT ON COLUMN admin_audit_logs.old_value IS 'JSON snapshot of entity state prior to administrative modification';
COMMENT ON COLUMN admin_audit_logs.new_value IS 'JSON snapshot of entity state following administrative modification';
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Data Model & Entity Mapping**:
  - [ ] Create `AdminAuditLog.java` entity extending `BaseAuditEntity` (with `adminUserId`, `action`, `entityType`, `entityId`, `oldValue`, `newValue`, `ipAddress`, `userAgent`).
  - [ ] Implement `AdminAuditLogRepository` with pagination and date-range filters.
- [ ] **Audit Logging Infrastructure**:
  - [ ] Implement `AdminAuditService` to log mutations asynchronously or within transaction boundaries.
  - [ ] Implement `AuditTrailAspect` or helper utility to extract client IP address and user-agent from `RequestContextHolder`.
- [ ] **Admin Controller & REST Endpoints**:
  - [ ] Create `AdminController.java` with `@PreAuthorize("hasRole('ADMIN')")` at class level.
  - [ ] Implement KYC verification endpoints: `GET /api/v1/admin/verifications`, `PUT /api/v1/admin/verifications/{id}/approve`, `PUT /api/v1/admin/verifications/{id}/reject`.
  - [ ] Implement listing moderation endpoints: `GET /api/v1/admin/properties/pending`, `PATCH /api/v1/admin/properties/{id}/approve`, `PATCH /api/v1/admin/properties/{id}/reject`.
  - [ ] Implement booking supervision endpoint: `GET /api/v1/admin/bookings`.
  - [ ] Implement financial ledger view: `GET /api/v1/admin/payments/ledger`.
  - [ ] Implement review moderation: `DELETE /api/v1/admin/reviews/{id}`.
  - [ ] Implement user lifecycle management: `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/status`.
  - [ ] Implement executive stats: `GET /api/v1/admin/dashboard/stats`.
- [ ] **Service Orchestration**:
  - [ ] Implement `AdminServiceImpl.java` delegating to `UserService`, `PropertyService`, `BookingService`, `PaymentService`, and `ReviewService`.
  - [ ] Ensure all moderation actions record snapshots in `AdminAuditLog`.
- [ ] **Dashboard Aggregation Queries**:
  - [ ] Write optimized native queries in `AdminDashboardRepository` to fetch user counts by role, listing counts by status, booking GMV in paise, platform commission revenue, and pending KYC counts.

---

## 7. Frontend Tasks (Next.js 15 App)

All admin views reside under the `/(admin)` route group with restricted layout validation:

- [ ] **Admin Layout & Navigation (`/(admin)/layout.tsx`)**:
  - [ ] Persistent sidebar with active status indicators: Dashboard, KYC Queue, Listings, Bookings, Ledger, Reviews, Users, Audit Logs.
  - [ ] Top bar with admin profile display, environment badge (e.g. `PRODUCTION - IN`), and quick-logout.
- [ ] **Dashboard Overview (`/(admin)/admin/dashboard/page.tsx`)**:
  - [ ] Metric cards: Total Platform Users, Active Listings, Monthly GMV (₹ formatted), Platform Commission (paise converted), Pending KYC count.
  - [ ] Weekly booking trends chart (Recharts) and quick-action alerts.
- [ ] **KYC Verification Queue (`/(admin)/admin/verifications/page.tsx`)**:
  - [ ] Data table listing pending host profiles with filtering by submission date.
  - [ ] Verification modal displaying: Legal Name, PAN number (masked `ABCDE****F`), Aadhaar last 4 digits (`XXXX-XXXX-8921`), verified bank account / IFSC, GSTIN.
  - [ ] S3 document viewer with secure pre-signed image display.
  - [ ] "Approve" dialog with confirmation, "Reject" dialog with mandatory multi-line reason textarea.
- [ ] **Listing Moderation (`/(admin)/admin/listings/page.tsx`)**:
  - [ ] Grid/table of `PENDING_APPROVAL` listings.
  - [ ] Property preview modal: Photo carousel, property category badge (`HAVELI`, `HOMESTAY`, `HOUSEBOAT`, etc.), base price in ₹, location address, house rules.
  - [ ] One-click "Approve" and "Reject with Feedback" actions.
- [ ] **Bookings Supervision (`/(admin)/admin/bookings/page.tsx`)**:
  - [ ] Searchable table by Booking Reference (`TGO-BK-202611-XXXX`), guest phone, host name, or property city.
  - [ ] Status filters (`CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`).
  - [ ] Modal showing price breakdown: Base amount, cleaning fee, GST (12%/18%), platform fee, and payment status.
- [ ] **Financial Ledger (`/(admin)/admin/payments/page.tsx`)**:
  - [ ] Tabular view of double-entry ledger records with account names (`ESCROW_ACCOUNT`, `PLATFORM_REVENUE`, `HOST_PAYABLE`, `TDS_PAYABLE`).
  - [ ] Payouts tab with Razorpay Payout ID, status (`PROCESSED`, `FAILED`), and manual "Retry Payout" button.
- [ ] **Review Moderation (`/(admin)/admin/reviews/page.tsx`)**:
  - [ ] Flagged reviews feed with reporter notes, original rating (1 to 5 stars), sub-ratings breakdown, and quick "Remove Review" action.
- [ ] **User Management (`/(admin)/admin/users/page.tsx`)**:
  - [ ] Search by email, name, or phone (`+91XXXXXXXXXX`). Role filter dropdown (`GUEST`, `HOST`, `ADMIN`).
  - [ ] Action menu: "Suspend Account", "Reactivate Account", "Promote to Admin".

---

## 8. API Contracts

### 8.1 GET `/api/v1/admin/dashboard/stats`
Retrieves consolidated platform metrics.

**Response `200 OK`**:
```json
{
  "totalUsers": 14250,
  "totalHosts": 1820,
  "pendingKycCount": 14,
  "activeListings": 2450,
  "pendingListingsCount": 8,
  "totalBookings": 8920,
  "totalGmvPaise": 5352000000,
  "displayTotalGmv": "₹5,35,20,000.00",
  "platformRevenuePaise": 428160000,
  "displayPlatformRevenue": "₹42,81,600.00",
  "monthlyBookingsCount": 642,
  "systemHealth": "HEALTHY"
}
```

### 8.2 GET `/api/v1/admin/verifications?status=PENDING&page=0&size=10`
Fetches pending host KYC records.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "verificationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "fullName": "Rajesh Kumar Sharma",
      "phone": "+919876543210",
      "email": "rajesh.sharma.jaipur@gmail.com",
      "aadhaarLast4": "4829",
      "panNumber": "ABCPS1234K",
      "gstin": "08ABCPS1234K1Z5",
      "bankAccountMasked": "XXXXXXXX9012",
      "bankIfsc": "HDFC0000088",
      "bankBeneficiaryName": "Rajesh Kumar Sharma",
      "documentUrls": [
        "https://travellgo-secure.s3.ap-south-1.amazonaws.com/kyc/pan_9b1d.jpg?X-Amz-Expires=900...",
        "https://travellgo-secure.s3.ap-south-1.amazonaws.com/kyc/aadhaar_9b1d.pdf?X-Amz-Expires=900..."
      ],
      "submittedAt": "2026-11-20T10:15:30Z",
      "status": "PENDING"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 14,
  "totalPages": 2
}
```

### 8.3 PUT `/api/v1/admin/verifications/{id}/approve`
Approves host verification and unlocks hosting.

**Request Body**:
```json
{
  "adminNotes": "Aadhaar and PAN details verified against NSDL/UIDAI records. Bank beneficiary name matches legal identity."
}
```

**Response `200 OK`**:
```json
{
  "verificationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "status": "VERIFIED",
  "isHostVerified": true,
  "verifiedAt": "2026-11-20T11:45:00Z",
  "adminNotes": "Aadhaar and PAN details verified against NSDL/UIDAI records. Bank beneficiary name matches legal identity."
}
```

### 8.4 PUT `/api/v1/admin/verifications/{id}/reject`
Rejects host verification with actionable feedback.

**Request Body**:
```json
{
  "adminNotes": "The provided PAN card image is blurry and the last 4 digits of Aadhaar do not match the address proof document."
}
```

**Response `200 OK`**:
```json
{
  "verificationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "userId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "status": "REJECTED",
  "isHostVerified": false,
  "rejectedAt": "2026-11-20T11:47:10Z",
  "adminNotes": "The provided PAN card image is blurry and the last 4 digits of Aadhaar do not match the address proof document."
}
```

### 8.5 PATCH `/api/v1/admin/properties/{id}/approve`
Approves listing for search indexing.

**Response `200 OK`**:
```json
{
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "title": "Heritage Haveli with Rooftop View of Lake Pichola",
  "status": "ACTIVE",
  "moderatedBy": "superadmin@travellgo.com",
  "moderatedAt": "2026-11-20T12:00:00Z"
}
```

### 8.6 PATCH `/api/v1/admin/properties/{id}/reject`
Rejects property listing.

**Request Body**:
```json
{
  "reason": "Property images contain external booking phone numbers and watermarks, violating community listing guidelines."
}
```

**Response `200 OK`**:
```json
{
  "propertyId": "7d9e4a3b-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
  "title": "Heritage Haveli with Rooftop View of Lake Pichola",
  "status": "REJECTED",
  "rejectionReason": "Property images contain external booking phone numbers and watermarks, violating community listing guidelines.",
  "moderatedAt": "2026-11-20T12:05:00Z"
}
```

### 8.7 GET `/api/v1/admin/payments/ledger?page=0&size=20`
Fetches double-entry accounting records.

**Response `200 OK`**:
```json
{
  "content": [
    {
      "ledgerEntryId": "91a2b3c4-d5e6-4f7a-8b9c-0d1e2f3a4b5c",
      "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
      "bookingReference": "TGO-BK-202611-9842",
      "entryType": "CREDIT",
      "accountType": "ESCROW_ACCOUNT",
      "amountPaise": 1500000,
      "displayAmount": "₹15,000.00",
      "description": "Guest payment captured for 3 nights in Udaipur Heritage Haveli",
      "createdAt": "2026-11-20T08:30:15Z"
    },
    {
      "ledgerEntryId": "82b3c4d5-e6f7-4a8b-9c0d-1e2f3a4b5c6d",
      "bookingId": "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f",
      "bookingReference": "TGO-BK-202611-9842",
      "entryType": "CREDIT",
      "accountType": "TDS_PAYABLE",
      "amountPaise": 15000,
      "displayAmount": "₹150.00",
      "description": "1% TDS deducted u/s 194-O on host payout",
      "createdAt": "2026-11-20T08:30:16Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 48200
}
```

---

## 9. Validation Rules

| Field / Parameter | Target Entity / DTO | Validation Constraints | Failure HTTP Code & Error Message |
|:---|:---|:---|:---|
| `adminNotes` | `ApproveKycRequest` | Optional, Max 1000 chars | `400 BAD_REQUEST: Notes cannot exceed 1000 characters` |
| `adminNotes` | `RejectKycRequest` | `@NotBlank`, `@Size(min=10, max=1000)` | `400 BAD_REQUEST: Rejection reason must be between 10 and 1000 characters` |
| `reason` | `RejectPropertyRequest` | `@NotBlank`, `@Size(min=15, max=1000)` | `400 BAD_REQUEST: Listing rejection reason must be between 15 and 1000 characters` |
| `reason` | `DeleteReviewRequest` | `@NotBlank`, `@Size(min=10, max=500)` | `400 BAD_REQUEST: Moderation reason is mandatory for review deletion` |
| `status` | `UpdateUserStatusRequest` | `@NotNull`, Allowed: `ACTIVE`, `SUSPENDED` | `400 BAD_REQUEST: Invalid account status value` |
| `page` / `size` | Pagination Parameters | `page >= 0`, `size BETWEEN 1 AND 100` | `400 BAD_REQUEST: Page size must be between 1 and 100` |

---

## 10. Security Requirements

- **Role-Based Access Control (RBAC)**: All admin controllers and services are guarded by Spring Security `@PreAuthorize("hasRole('ADMIN')")`. Any non-admin request yields `403 FORBIDDEN`.
- **IP Address & Audit Tracking**: Client IP address is extracted from `X-Forwarded-For` header (handling multiple proxy hops) and recorded in `admin_audit_logs`.
- **Append-Only Database Integrity**: PostgreSQL database permissions for the regular monolith application user grant `SELECT`, `INSERT` on `admin_audit_logs`. `UPDATE` and `DELETE` privileges are explicitly revoked.
- **Sensitive Document Masking**: Presigned S3 URLs generated for reviewing Aadhaar/PAN expire in 15 minutes (`900 seconds`). PAN numbers returned in admin lists are masked except for initial characters and checksum (`ABCPS****K`).

---

## 11. Testing Strategy

### 11.1 Unit Tests (JUnit 5 + Mockito)
- Test `AdminService.approveHostKyc()` updates user profile, elevates role, and publishes `HostKycApprovedEvent`.
- Test `AdminService.rejectHostKyc()` throws validation exception when notes are missing or shorter than 10 characters.
- Test `AdminService.deleteReview()` triggers rating recalculation in `ReviewService`.
- Verify audit log builder captures all metadata fields correctly.

### 11.2 Integration Tests (Spring Boot Test + Testcontainers PostgreSQL)
- Test end-to-end KYC approval flow against a live PostgreSQL 16 container.
- Verify that non-admin JWT credentials receive `403 FORBIDDEN` when accessing `/api/v1/admin/**`.
- Verify that attempting an `UPDATE` on `admin_audit_logs` fails with PostgreSQL permission denial.
- Test dashboard stats calculation matches actual rows inserted in test tables.

---

## 12. Acceptance Criteria

- [x] All 11 Admin REST endpoints respond according to the defined API contracts.
- [x] Non-admin JWT tokens return `403 FORBIDDEN` across all `/api/v1/admin/**` routes.
- [x] Approving a host KYC record atomically upgrades the user role to `ROLE_HOST` and marks `is_host_verified = true`.
- [x] Rejecting a KYC record requires a minimum 10-character reason and dispatches notification event.
- [x] Approving a listing transitions property status to `ACTIVE` and enables search discoverability.
- [x] Every administrative action creates an audit record in `admin_audit_logs` containing IP and before/after JSON snapshots.
- [x] Audit log table is strictly append-only.
- [x] Deleting an abusive review soft-deletes the row and recomputes the property aggregate score without drift.
- [x] Next.js 15 admin pages (`/(admin)/*`) allow seamless moderation with responsive tables and modals.

---

## 13. Completion Checklist

- [ ] `V12__create_admin_tables.sql` Flyway migration applied and verified.
- [ ] `AdminAuditLog` entity, repository, and service implemented in `com.travellgo.admin`.
- [ ] `AdminController` with role protection and all 11 endpoints implemented.
- [ ] Integration with `UserService`, `PropertyService`, `BookingService`, `PaymentService`, and `ReviewService` verified.
- [ ] All unit and Testcontainers integration tests passing.
- [ ] Next.js 15 admin pages built and wired with TanStack Query.
- [ ] Code reviewed against TravellGo coding standards and committed to repository.
