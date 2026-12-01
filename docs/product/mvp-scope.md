# Indian Travelgo (TravelGo) — MVP Scope & Release Boundaries

**Document Status:** Approved MVP Scope Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [Product Vision](./product-vision.md) · [Business Model](./business-model.md) · [Development Phases](../implementation/development-phases.md) · [Product & MVP Baseline](../00_PRODUCT_AND_MVP.md)

---

## 1. Strategic MVP Framing

TravelGo prioritizes a **complete, reliable, end-to-end Stay Booking & Internal Location Discovery MVP** before expanding to full commercial local rental transactions and conversational AI concierge flows.

- **Stage A — Stay MVP + Internal Location Core (Priority Launch Wedge):** Auth/OTP, TravelGo-owned PostGIS destination/POI catalog, display-only maps, Stay Search & Filters, Stay Detail, Atomic Reservation Locking, Backend-Confirmed Payment, Trips Digital Pass, Wishlist, and Basic Host/Admin Approval.
- **Stage B — Ask Me AI + Local Rental Vendors (Immediate Follow-On Release):** Grounded *Ask Me* conversational planner and Local Rental Vendor onboarding + vehicle listing/booking/handover flows.

*(Alignment note: In the [December 2026 Execution Plan](../04_phases/DECEMBER-2026-EXECUTION-PLAN.md), Stage A targets Gate 3 / Week 3 Stay MVP Beta, while Stage B + Portals complete through Gate 4–5.)*

---

## 2. In-Scope vs. Post-MVP Matrix

### 2.1 Traveller Experience (Web `apps/web` & Mobile `apps/mobile`)

| Capability | Stage A: Stay MVP | Stage B: Ask Me & Local Services | Post-MVP (Future) |
|---|---|---|---|
| **Authentication & Profile** | Email & Phone OTP login/signup, JWT session rotation, lightweight profile (name, phone/email, preferences, consent). **NO Aadhaar/PAN/selfie.** | Same | Social SSO (optional), multi-device session manager |
| **Bottom Navigation (Mobile)** | Exact 5 tabs: `1. Explore`, `2. Ask Me`, `3. Wishlist`, `4. Trips`, `5. Profile` (Ask Me tab shows grounded starter/preview state until Stage B AI endpoint is live) | Full conversational Ask Me tab active | Personalized home feed |
| **Location Search & Autocomplete** | TravelGo-owned PostgreSQL + PostGIS + `pg_trgm` autocomplete across curated cities, localities, landmarks, and approved stays. **Zero paid Google Places Search.** | Expanded curated POIs (cafés, beaches, viewpoints, rental hubs) | User-submitted locality tips (moderated) |
| **Maps Rendering** | Web: Leaflet + attributed OSM-compatible tile provider. Mobile: native Google Maps SDK **display-only** bindings with backend markers. | Interactive nearby POI & rental hub pins | Offline cached map packs |
| **Explore & Stay Discovery** | Collapsing Search Pill (Where / Dates / Guests), category rail, listing cards, filters (price, stay type, amenities, rating, cancellation, distance), synchronized List/Map toggle | Multi-modal filter switcher (Stays / Rides / Nearby) | Dynamic personalised ranking |
| **Property Detail Page (PDP)** | 5-photo gallery, host summary, verified amenities, house rules, approximate/approved map pin, date availability check, server-calculated INR (`₹`) price + GST breakdown | Nearby curated spots & available local rental hubs widget | Virtual/360° tours |
| **Wishlist** | Save/unsave stays and curated destinations, synced to account | Save Ask Me itinerary items & rental listings | Collaborative group wishlists |
| **Checkout & Booking Confirmation** | Server-side availability validation, time-bounded date lock, payment gateway checkout, **confirmation screen shown ONLY after backend verifies booking** | Local rental booking checkout (with separate rules/deposit flow) | Split-group payments, corporate invoicing |
| **Trips & Digital Travel Pass** | Upcoming / Past / Cancelled bookings, Scapia-polished Digital Travel Pass card, cancellation request, refund status tracker | Combined Stay + Ride trip timeline, handover OTP display | Live weather/check-in reminders |
| **Ask Me AI** | Tab present in 5-tab bar with structured curated destination quick-prompts (deterministic fallback) | Full Gemini/LLM adapter grounded strictly in TravelGo backend records; structured cards; clarifying questions; explicit separation of verified inventory vs AI suggestions | Multi-turn voice input, collaborative trip sharing |
| **Reviews & Ratings** | View verified stay reviews (seeded/moderated) | Post-completion verified stay review submission | Photo reviews, verified rider badges |

---

### 2.2 Partner, Vendor & Admin Portals

| Capability | Stage A: Stay MVP | Stage B: Ask Me & Local Services | Post-MVP (Future) |
|---|---|---|---|
| **Accommodation Partner Onboarding** | Separate Host onboarding: role request, property draft wizard (details, photos via presigned S3/R2 URL, amenities, rules, nightly tariff, calendar availability) | Host calendar block/unblock, booking request handling, earnings ledger view | Channel manager / iCal sync, automated dynamic pricing |
| **Local Rental Vendor Onboarding** | **Excluded from Stay MVP checkout** (schema/routes reserved; free onboarding & 0% initial commission policy defined) | **Separate Vendor onboarding**: business & vehicle eligibility (commercial plate/permit), fleet listing, pickup hub, tariff & deposit rules, 4-photo + OTP handover | GPS telematics integration, multi-branch fleet analytics |
| **Operations / Support Admin** | Host & Property approval queue (Draft → Under Review → Approved / Suspended), basic booking lookup, manual refund/cancellation support, immutable audit log | Rental Vendor & Vehicle approval queue, handover dispute resolution, review moderation, curated POI manager | Automated fraud rules, SLA escalation workflows |

---

## 3. Hard Exclusions & Non-Negotiable Constraints

The following items are **strictly excluded** from MVP (and/or prohibited by policy):

1. **ZERO Paid Google Places Search APIs:**
   - **Prohibited:** Google Places Autocomplete, Places Details, Nearby Search, Text Search, Geocoding API, Directions API, and Places Photos.
   - **Permitted:** TravelGo's own curated PostgreSQL/PostGIS location catalog + free/display-only map rendering (Leaflet on Web; native Google Maps SDK display bindings on Mobile with budget alerts and strict key restrictions).
2. **NO Mandatory Traveller KYC Documents:**
   - Ordinary travellers MUST NOT be asked for Aadhaar, PAN, passport, or selfie verification to create an account, browse, or book accommodations.
3. **NO Fintech / Credit Card / Coins Products:**
   - Despite adopting Scapia-inspired UI/UX polish, TravelGo MUST NOT build credit cards, credit lines, reward coin ledgers, or financial products.
4. **NO Unverified Client-Side Booking Success:**
   - Payment gateway client callbacks alone NEVER trigger a "Booking Confirmed" UI. The client MUST poll or await backend confirmation backed by server-side webhook/order verification.
5. **NO Unapproved White-Plate P2P Vehicle Rentals:**
   - When local rental vendors launch in Stage B, private white-plate P2P vehicles are rejected unless legally permitted under a reviewed state scheme; commercial compliance gates apply first.
6. **NO Ungrounded AI Answers:**
   - Ask Me MUST NEVER fabricate hotel prices, real-time room availability, star ratings, or booking confirmations.
7. **NO Multi-Currency / International Expansion in MVP:**
   - Launch scope is strictly **India (`INR / ₹`)**, with all monetary fields persisted in **paise (`BIGINT`)**.

---

## 4. MVP Exit Criteria (Stay MVP Readiness)

Before declaring Stage A (Stay MVP) ready for controlled beta launch:

- [ ] Travellers can register/login via Email or Phone OTP with zero Aadhaar/PAN/selfie friction.
- [ ] Location search across initial seeded cities (e.g., Goa, Jaipur, Udaipur, Manali, Indore — *illustrative*) executes 100% against `InternalLocationProvider` with zero Google Places network calls.
- [ ] Two concurrent travellers attempting to book the last available slot for identical dates cannot double-book (PostgreSQL transactional lock + Redis contention guard).
- [ ] Payment flow records server-side price/tax/commission snapshot in paise, verifies gateway webhook idempotently, and only then displays Digital Travel Pass in `Trips`.
- [ ] Accommodation Partner can submit a listing, Operations Admin can approve it, and only `APPROVED` listings appear in public search.
- [ ] All web and mobile screens follow the approved TravelGo colour palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`) and 5-tab mobile navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).
