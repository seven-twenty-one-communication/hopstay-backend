# Feature Specification: Accommodation Property Management (Host Workspace)

**Feature ID:** `FEAT-04`  
**Status:** Proposed / Phase 03 & Phase 08 Planning Baseline  
**Primary Platforms:** Web Host Workspace (Next.js 15 primary), Mobile Host Mode (`Profile -> Switch to Hosting`)  
**Primary Navigation Touchpoints:** `Profile` tab -> `Host Dashboard` -> `My Properties` / `Add Property`  
**Related Docs:** [Phase 03 Property Marketplace](../04_phases/phase-03-property-marketplace.md) | [Phase 08 Host Dashboard](../04_phases/phase-08-host-dashboard.md) | [Partner Onboarding](partner-onboarding.md)

---

## 1. Feature Overview & Business Rules

Property Management empowers approved accommodation partners (`ROLE_HOST`) to create, structure, preview, submit for moderation, and maintain their accommodation listings on Indian Travelgo.

### Core Business Rules
1. **Separate Role & Onboarding Gate:** Only users with `ROLE_HOST` can create properties. Submitting a property for public publication requires partner verification approval ([Partner Onboarding](partner-onboarding.md)). Hosts may save `DRAFT` listings while verification is in review.
2. **State Machine Integrity:**
   - `DRAFT` -> `PENDING_REVIEW` -> `PUBLISHED` (or `CHANGES_REQUESTED` / `REJECTED`)
   - `PUBLISHED` <-> `PAUSED_BY_HOST` (host temporarily hides listing without deleting)
   - `PUBLISHED` -> `SUSPENDED_BY_ADMIN` (moderation/safety action; host cannot self-republish)
3. **Zero Unverified Coordinates:** Hosts drop their property pin on an internal TravelGo map (Leaflet on Web / Native Map SDK on Mobile) and bind it to an internal TravelGo city/locality (`locationId`). Exact street address & gate pin are masked on public search and revealed only after booking confirmation.
4. **Media Pipeline:** Property photos are uploaded via server-issued presigned object-storage URLs (S3-compatible), validated for format (`JPG`/`PNG`/`WEBP`), size (`<= 10 MB`), minimum resolution, and require at least 5 photos (cover + bedrooms/living/bathroom/exterior) before submission.
5. **Audit & Versioned Terms:** Any material edit to published house rules, cancellation tier, or occupancy limits logs an audit event and applies only to **new** bookings — existing confirmed bookings retain their booking-time snapshot.

---

## 2. Property Creation & Edit Wizard (7 Structured Steps)

1. **Stay Category & Space Type:** Select Indian stay category (`Homestay`, `Boutique Villa`, `Heritage Haveli`, `Hill Cottage`, `Boutique Hotel`, `Serviced Apartment`, `Hostel`) and space scope (`Entire Place`, `Private Room`, `Shared Dorm`).
2. **Location & Pin Placement:** Select State/City/Locality from internal catalog (e.g., *Assagao, North Goa — Illustrative*), enter street/landmark directions, and place map pin within locality bounds.
3. **Capacity & Room Configuration:** Max guests, bedrooms, beds, bathrooms, check-in/check-out times (e.g., `14:00` / `11:00`).
4. **Amenities & India-Specific Essentials:** Wi-Fi, AC, Power Backup/Inverter, Geyser/Hot Water, Caretaker on-site, Parking, Kitchen, Pool, Pet-friendly, Work-friendly desk.
5. **Photos & Captions:** Drag-and-drop reordering, cover photo selection, minimum 5 high-resolution images.
6. **Title, Description & House Rules:** Title (max 80 chars), authentic description, house rules (ID proof requirement at check-in per local police norms, quiet hours, smoking/alcohol/visitor rules), and GST registration status if applicable.
7. **Base Pricing, Booking Mode & Cancellation Policy:** Nightly base rate in INR (`₹`), weekend/seasonal rules link ([Availability & Pricing](availability-and-pricing.md)), `Instant Book` vs `Request to Book`, and cancellation tier (`Flexible`, `Moderate`, `Strict`), followed by `Submit for Review`.

---

## 3. Data & Validation Rules

| Field | Validation Rule |
|---|---|
| `title` | Required, 10–80 characters, no phone numbers/URLs/external contact solicitation |
| `description` | Required, 50–2,500 characters |
| `maxGuests` | Integer `1..20` (for single listing unit) |
| `baseNightlyRatePaise` | Integer `>= 50000` (`₹500`) and `<= 50000000` (`₹5,00,000`) |
| `photos` | Minimum `5` photos, maximum `25` photos to transition from `DRAFT` -> `PENDING_REVIEW` |
| `locationId` | Must reference an active TravelGo internal `CITY` or `LOCALITY` record |
| `cancellationPolicy` | Must match an approved platform policy tier (`FLEXIBLE_24H`, `MODERATE_5D`, `STRICT_14D` — subject to final policy confirmation) |

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/host/properties`** — *Proposed API Contract (Not Yet Implemented)*: Lists all properties owned by the authenticated host with status badges (`DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `PAUSED`, `SUSPENDED`).
2. **`POST /api/v1/host/properties`** — *Proposed API Contract (Not Yet Implemented)*: Creates a new property in `DRAFT` state.
3. **`PATCH /api/v1/host/properties/{propertyId}`** — *Proposed API Contract (Not Yet Implemented)*: Partial step-by-step auto-save for property wizard fields.
4. **`POST /api/v1/host/properties/{propertyId}/media/presign`** — *Proposed API Contract (Not Yet Implemented)*: Issues short-lived presigned upload URL and records media metadata upon upload confirmation.
5. **`POST /api/v1/host/properties/{propertyId}/submit`** — *Proposed API Contract (Not Yet Implemented)*: Validates completeness rules and transitions `DRAFT` / `CHANGES_REQUESTED` -> `PENDING_REVIEW`.
6. **`POST /api/v1/host/properties/{propertyId}/status`** — *Proposed API Contract (Not Yet Implemented)*: Allows host to toggle `PUBLISHED` <-> `PAUSED_BY_HOST`.

---

## 5. UI States & Edge Cases

- **Loading State:** Stepper skeleton and media grid shimmer when loading existing drafts.
- **Empty State:** New host with 0 listings sees a warm `#F7F4EF` onboarding banner: *"List your first Indian stay"* with a `#F36B45` `Create Listing` button and checklist of required photos/details.
- **Changes Requested State:** If an admin rejects/requests edits (e.g., *"Exterior photo is blurry; please upload daylight photo"*), the host sees a `#F36B45` action banner detailing exact reviewer notes and direct jump-to-step links.
- **Active Booking Protection:** If a host attempts to pause or lower `maxGuests` below an existing confirmed future booking, the system allows pausing new searches while keeping existing confirmed stays intact and warns the host before saving capacity changes.

---

## 6. Acceptance Criteria

1. A host can save an incomplete property at any wizard step as `DRAFT` and resume later without losing entered fields.
2. Attempting to submit a property with fewer than 5 photos or missing map pin/location fails validation with clear per-step error indicators.
3. Published property listings cannot be edited to include phone numbers, WhatsApp links, or external payment links in title/description.
4. Existing confirmed bookings remain unaffected when a host updates nightly price, house rules, or pauses a listing.
5. Only admin moderation endpoints can move a property from `PENDING_REVIEW` to `PUBLISHED` or lift a `SUSPENDED_BY_ADMIN` state.
