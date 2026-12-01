# Help & Support Screen Specification

> **Document Scope:** Traveller Help Centre, Self-Serve FAQs, Booking-Linked Issue Reporting, Direct Support Contact Channels (In-App Ticket, Email, Phone/Urgent Check-In Helpline), and Indian Grievance Officer Disclosure.  
> **Related Docs:** [Profile & Settings](./profile-and-settings.md) · [Trips](./trips.md) · [Payment Flow](./payment-flow.md)

---

## 1. Screen Purpose
Provide travellers fast, reassuring resolution for urgent check-in problems, payment/refund questions, cancellations, and general marketplace queries — prioritizing quick self-serve answers and booking-linked support tickets so travellers never feel stranded during an Indian trip.

## 2. Target User
- Travellers with an active issue (e.g., *"Host unreachable at check-in"*, *"UPI debited but booking pending"*, *"Refund delay beyond 7 days"*).
- Guests or prospective users with pre-booking questions.

## 3. Entry Points
- Tapping **Help & Support** tile on **Profile & Settings** (`ProfileTab`).
- Tapping the **Help (`?`) icon** inside **Booking Details** (`TripsTab` — auto-attaches `bookingId` & `bookingReference`).
- Tapping **Contact Support** on **Payment Failure** screen.
- Deep link `travellgo://support?bookingId={id}`.

## 4. Layout & Visual Hierarchy

### 4.1 Help & Support Home Screen
1. **Top App Bar (`#FFFFFF`, `1px` `#E5E9E8` bottom border):**
   - Back arrow (`44×44pt`), Title: *"Help & Support"* (`18sp` SemiBold `#172B3A`).
   - Right link: `My Tickets` (shows open/resolved support requests if signed in).
2. **Urgent / Active Trip Helper Card (Shown automatically if user has an upcoming or in-progress booking within ±48h, or entered from `BookingDetails`):**
   - Deep Navy (`#172B3A`) card with `#F36B45` accent pill `"Active Trip"`:
   - *"Need help with Mewar Courtyard Haveli (#TG-2026-84921)?"*
   - Quick issue buttons directly on card: `Check-in / Host Issue` | `Modify / Cancel` | `Payment / Invoice`.
3. **Search Help Topics Input (`#FFFFFF`, `12px` radius, `1px` `#E5E9E8`):**
   - `"Search FAQs (e.g. refund timeline, UPI, ID at check-in)"`.
4. **Popular Topic Categories (2×3 Grid or Clean Grouped List):**
   - `Bookings & Check-In`
   - `Cancellations & Refunds`
   - `Payments, UPI & GST Invoices`
   - `Local Rentals & Transport`
   - `Account & OTP Login`
   - `Safety & Trust`
5. **Contact Support Section (`#F7F4EF` Warm Cream card, `16px` radius):**
   - Headline: *"Still need help? Talk to TravelGo Support"*
   - Primary CTA (`#F36B45`, `48px` height): `Raise a Support Ticket` (opens structured Contact Support form).
   - Secondary Options:
     - `Urgent Check-In Helpline (7 AM – 11 PM IST)` -> Phone dialer (`tel:+91...` placeholder configured via remote config).
     - `Email Support` -> `support@travellgo.com` (mailto or copy).
6. **Grievance Redressal Footer (Indian Consumer Protection / E-Commerce Rules):**
   - Concise collapsible disclosure listing Grievance Officer name/designation, email (`grievance@travellgo.com`), and response SLA (`48h` acknowledgement, `15–30` days resolution per Indian IT/E-Commerce norms).

### 4.2 Contact Support / Raise Ticket Screen
1. **Select Related Booking (Optional dropdown for signed-in users; pre-filled if from `BookingDetails`):**
   - e.g., `#TG-2026-84921 — Mewar Courtyard Haveli (18–21 Dec)` or `"General / No specific booking"`.
2. **Issue Category (Required chips/dropdown):**
   - `Check-In Assistance (Urgent)`, `Payment Debited / Failed`, `Refund Not Received`, `Cancellation Request`, `Host / Property Concern`, `Local Service Vendor Issue`, `Other`.
3. **Describe Your Issue (Required multiline input, `20–1000` chars):**
   - Helpful placeholder: *"Share what happened, any transaction reference, or dates..."*
4. **Attach Screenshot (Optional, max 3 images, <= 5 MB each):**
   - Useful for UPI payment failure screenshots or property discrepancy photos (clearly optional — **NOT** identity/KYC upload!).
5. **Preferred Contact Channel & Details:**
   - Pre-filled verified Phone (`+91...`) and Email; radio `Reply via Email` | `Call me back`.
6. **Submit Button (`#F36B45`):** `Submit Support Request`.

### 4.3 My Tickets & Ticket Detail View
- List of user's past & active tickets (`#TKT-4019 · Open · Payment Debited`, `#TKT-3812 · Resolved`) with status pill, SLA estimate (`"Typical response within 2 hours"`), and reply thread.

## 5. Components
- `ActiveTripSupportBanner`
- `HelpFaqSearchBar` + `FaqAccordionList`
- `SupportTopicGrid`
- `RaiseTicketForm` (booking selector, category, description, optional screenshot picker)
- `TicketHistoryList` + `TicketConversationThread`
- `GrievanceOfficerCard`

## 6. User Interactions
- **Typing in FAQ Search:** Filters bundled + server FAQ articles instantaneously (`< 100ms`) and expands matching answers.
- **Tap `Raise a Support Ticket`:** Opens form; if launched from `BookingDetails` or `PaymentFailure`, pre-selects the booking and issue category (`Payment Debited / Failed`) to save typing.
- **Submit Ticket:** Uploads optional screenshot attachments via presigned URL (if attached), creates ticket, and displays confirmation with Ticket ID `#TKT-XXXX`.
- **Tap `Copy Email` / `Call Helpline`:** Copies address with toast or opens phone dialer.

## 7. Navigation Behaviour
- Tab bar is hidden inside Support screens.
- Back arrow returns to Profile, Booking Details, or Payment Failure screen.
- Submitting a ticket navigates to Ticket Confirmation / Ticket Detail view (replacing form so user cannot accidentally double-submit).

## 8. Data Required
- Bundled offline FAQ knowledge base (plus optional live updates).
- Signed-in user's recent bookings list (for booking picker dropdown).
- Support ticket payload (`ticketId`, `bookingId`, `category`, `subject`, `description`, `attachmentUrls[]`, `status: "OPEN" | "IN_PROGRESS" | "RESOLVED"`, `messages[]`, `createdAt`).
- Support contact config (`helplineNumber`, `supportEmail`, `grievanceOfficerDetails`).

## 9. Proposed API Dependencies
All Support endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/support/faqs?q={query}&category={cat}` *(Proposed API Contract — Not Yet Implemented; offline bundled FAQs always available as fallback)*
2. `POST /api/v1/support/tickets` *(Proposed API Contract — Not Yet Implemented)*
3. `GET /api/v1/support/tickets` *(Proposed API Contract — Not Yet Implemented)*
4. `GET /api/v1/support/tickets/{ticketId}` & `POST /api/v1/support/tickets/{ticketId}/messages` *(Proposed API Contract — Not Yet Implemented)*
5. `POST /api/v1/support/attachments/presign` *(Proposed API Contract — Not Yet Implemented)*

## 10. Loading State
- FAQ cards display instantly from local bundle while checking for updates silently.
- Submitting ticket disables CTA and shows `"Sending request..."` (plus `"Uploading attachment 1 of 2..."` if screenshots included).

## 11. Empty State
- **FAQ Search Has Zero Matches:**
  - *"No FAQ answers matched 'early checkout gst'"* + prominent `Ask Support Directly` (`#F36B45`) button that pre-fills their search phrase into the ticket description!
- **My Tickets Empty:**
  - *"No support tickets yet — we're here whenever you need us."* + `Browse FAQs`.

## 12. Error State
- **Ticket Submission Failure (Offline / 5xx):** Keep all typed text and selected attachments intact! Show Crimson error bar: *"Couldn't submit your ticket right now. Retry or call our helpline / email support@travellgo.com."*
- **Attachment Too Large (`> 5 MB` or unsupported format):** Inline warning `"Please select a JPG/PNG screenshot under 5 MB."`

## 13. Success State
- Ticket created confirmation screen with Green (`#1E7E4E`) icon: *"Support Ticket #TKT-4019 Created"* + `"We've emailed a copy to aarav.sharma@example.in. Expected response: within 2 hours (urgent check-in issues prioritized)."` + `View My Tickets` CTA.

## 14. Validation Rules
- `category`: required selection.
- `description`: minimum `20` characters, maximum `1000` characters.
- `contactEmail` / `contactPhone`: at least one valid reachable contact method required (if guest user submits ticket without signing in, inline email + phone fields are mandatory).
- `attachments`: max `3` files, `image/jpeg` or `image/png` only, `<= 5 MB` each.

## 15. Accessibility
- FAQ accordions announce expanded/collapsed state cleanly.
- Urgent helpline button labelled `"Call TravelGo urgent check-in helpline"`.
- Form validation errors focus the first invalid field and announce via live region.

## 16. Responsive Behaviour
- **Phones:** Vertical topic tiles (2 columns) and full-width FAQ accordions.
- **Tablets (`>= 768px`):** 2-column layout (Categories & FAQs on left, Contact Support / Active Ticket panel on right).

## 17. Acceptance Criteria
- [ ] Help Centre provides searchable, offline-resilient Indian travel FAQs covering bookings, UPI payments, refunds, check-in ID rules, and local rentals.
- [ ] Entering Support from `BookingDetails` or `PaymentFailure` auto-links the relevant `bookingId` and issue category.
- [ ] Travellers (both signed-in and guest) can raise a support ticket with optional screenshots and receive a trackable Ticket ID.
- [ ] Displays urgent helpline, support email, and Indian Grievance Officer contact disclosures clearly.
- [ ] `My Tickets` lets signed-in travellers track status and reply in-thread.
