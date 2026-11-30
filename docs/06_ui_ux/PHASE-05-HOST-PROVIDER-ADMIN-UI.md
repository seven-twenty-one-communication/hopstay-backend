# Phase 5 (Dec 25–31): Host, Provider & Admin Portals + Launch QA

**Goal:** Complete the supply-side (Host & Vehicle Provider) and Backoffice (Admin) UI/UX, double-blind reviews, notifications, and end-to-end December launch readiness across Mobile, Web, and Backend.  
**Backend Modules:** `admin_`, `review_`, `notif_` + E2E Hardening

---

## 1. Scapia × Airbnb UX Reference

- **Host & Provider Mode (Airbnb Hosting Pattern):**
  - Clean **"Today" Command Center** showing *Checking in today*, *Pending requests*, and *Active handovers*.
  - **8-Step Property Wizard** with Scapia-style progress bar, instant mobile preview, drag-and-drop S3 photo ordering (min 5 photos), and festive/weekend pricing calendar.
  - **Earnings & Payout Ledger:** Scapia-inspired clean itemized ledger showing Gross Tariff, Commission (8% stays / 0% launch promo rides), 1% Section 194-O TDS, and Net Payout status.
- **Admin Backoffice (Web):**
  - Clean, high-density operational tables with slide-over inspection drawers for KYC (masked Aadhaar `XXXXXXXX1234` + PAN + Commercial Permits), Listing Approval/Rejection with reason templates, Commission Policy toggles, and Damage Dispute Arbitration.

---

## 2. Screen & Route Inventory

### Web (`apps/web`)
1. **Host Portal (`/(host)`)** — `/host/dashboard`, `/host/listings/new` (8-step wizard), `/host/calendar` (block dates & festive surge), `/host/payouts`.
2. **Vehicle Provider Portal (`/(provider)`)** — `/provider/fleet` (add vehicle + permit upload), `/provider/handovers` (live OTP & 4-photo review), `/provider/earnings`.
3. **Admin Backoffice (`/(admin)`)** — `/admin/kyc` (Host/Provider approval queue), `/admin/listings` (Stay/Vehicle moderation), `/admin/commissions` (dynamic % config), `/admin/disputes`.
4. **Guest Reviews** — Double-blind review submission modal on `/trips/[ref]` + host reply action.

### Mobile (`apps/mobile`)
1. **Host Mode Tabs** — `Today` (check-ins/requests), `Calendar` (tap dates to block/price), `Listings`, `Earnings` (Scapia-style ledger cards).
2. **Provider Mode Tabs** — `Handovers` (launch 4-photo + OTP camera flow), `Fleet`, `Bookings`, `Earnings`.
3. **Guest Review Sheet** — Star ratings (Cleanliness, Accuracy, Location, Value) + photo upload.

---

## 3. Backend Alignment (`admin_`, `review_`, `notif_`) & Launch QA

- `admin_` RBAC-protected moderation, KYC verification, dynamic commission config (`admin_commission_configs`), and dispute resolution APIs.
- `review_` double-blind review unlock (published when both parties submit or after 14 days) + rating aggregation.
- `notif_` async `@TransactionalEventListener(AFTER_COMMIT)` notifications via Fast2SMS/2Factor SMS & Amazon SES email.
- **Full-Stack Verification:**
  - Backend: `mvn clean test` (Testcontainers PostGIS + Redis + ArchUnit boundary tests).
  - Web: `npm run build` + `tsc --noEmit` + Playwright E2E smoke (Search → Stay Checkout → Host Wizard → Admin Approve).
  - Mobile: `tsc --noEmit` + `expo export --platform android` + manual walkthrough on Android emulator/device.

---

## 4. Acceptance Criteria (December Launch Gate — Dec 31)

- [ ] Host can create a stay → Admin approves → Guest searches & books → Payment & Ledger reconcile → Both submit reviews.
- [ ] Vehicle Provider adds commercial scooty → Admin verifies yellow-plate permit → Guest books → Mobile 4-photo OTP handover & return releases deposit.
- [ ] Zero Google Places API dependencies anywhere in `apps/web`, `apps/mobile`, or `backend`.
- [ ] All CI checks pass cleanly on `master`.
