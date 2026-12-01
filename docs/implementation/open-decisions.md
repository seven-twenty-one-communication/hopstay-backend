# Indian Travelgo (TravelGo) — Open Decisions & Resolution Register

**Document Status:** Active Decision Log (Requires Founder / Product / Legal / Finance Sign-Off)  
**Last Updated:** December 1, 2026  
**Cross-References:** [Business Model](../product/business-model.md) · [MVP Scope](../product/mvp-scope.md) · [Product & MVP Baseline](../00_PRODUCT_AND_MVP.md)

---

## Summary Table of Unresolved Decisions

| ID | Decision Topic | Current Baseline / Proposal | Owner | Target Resolution |
|---|---|---|---|---|
| **OD-01** | Final Accommodation Commission % | Proposed **8%**; still to be finalized | Founder / Finance | Before Host commercial onboarding |
| **OD-02** | Design Token Palette Migration (`packages/design-tokens`) | Code currently has `#BC654A / #19382F`; approved palette is `#F36B45 / #172B3A / #F7F4EF / #E5E9E8 / #FFFFFF` | Design / Frontend Lead | Phase 1 (`Dec 1–5`) |
| **OD-03** | Initial Launch Cities & Supply Regions | Illustrative focus: Goa, Jaipur, Udaipur, Manali, Indore; final launch list unselected | Founder / Supply Ops | Before Phase 2 DB seeding |
| **OD-04** | Cancellation & Refund Policy Tiers | Flexible / Moderate / Strict tiers proposed; exact hour cutoffs & refund % pending | Product / Ops / Legal | Before Phase 3 Booking Engine |
| **OD-05** | Partner/Vendor Payout KYC & Legal/Tax Treatment | Traveller KYC = None; Partner/Vendor payout KYC, GST 9(5), 194-O TDS & settlement wording under review | Legal Counsel / CA | Before Phase 3 Payments Go-Live |
| **OD-06** | Map Tile Provider & Native SDK Budget at Scale | Web: Leaflet + OSM-compatible tiles; Mobile: Native Google Maps SDK display-only; vendor/tier TBD | Engineering / Finance | Before Public Beta |
| **OD-07** | Local Rental 0% Commission Sunset Terms | Initial policy: Free listing & 0% commission (not permanent); notice period & future fee model TBD | Founder / Commercial | Before Stage B Vendor Launch |
| **OD-08** | Booking Acceptance Model & Hold TTL | Instant Book vs Host Request-to-Book default; 10-minute checkout hold TTL proposed | Product / Host Ops | Before Phase 3 Booking Engine |
| **OD-09** | Transactional Notification Channels & Costs | Email (SES) + in-app baseline; SMS/WhatsApp OTP & booking alert vendor/budget TBD | Engineering / Ops | Before Gate 3 Beta |

---

## Detailed Decision Records

### OD-01: Final Accommodation Commission Percentage
- **Context:** Accommodation is TravelGo's primary revenue stream. Historical architecture docs and `00_PRODUCT_AND_MVP.md` proposed an **8%** accommodation take rate.
- **Open Question:** Should launch accommodation commission be fixed at 8%, tiered by property type (e.g., homestay vs luxury villa), or launched with an introductory early-host rate? Also clarify whether commission applies to base tariff only or base + cleaning/extra-guest fees, and how GST on platform commission is displayed to hosts.
- **Engineering Guardrail:** Regardless of the chosen percentage, the backend MUST read `commission_bps` from an admin-configurable policy table and snapshot the rate onto every booking at creation time.

---

### OD-02: Colour Palette Migration in `packages/design-tokens`
- **Context:** The approved TravelGo brand & UI/UX palette is:
  - Primary Orange: `#F36B45`
  - Deep Navy: `#172B3A`
  - Warm Cream: `#F7F4EF`
  - Soft Grey: `#E5E9E8`
  - White: `#FFFFFF`
- **Current Code Gap:** `packages/design-tokens/src/index.ts` currently defines legacy tokens (`ink: "#19382F"`, `terracotta: "#BC654A"`, `paper: "#F7F5F0"`, `muted: "#EBE8DF"`). Existing `docs/06_ui_ux/UI-UX-DESIGN-SYSTEM.md` also references legacy hex values.
- **Required Action:** Update `packages/design-tokens/src/index.ts` and dependent CSS/theme tokens to the approved `#F36B45 / #172B3A / #F7F4EF / #E5E9E8 / #FFFFFF` palette during Phase 1, and verify WCAG 2.2 AA contrast (note: small white text on `#F36B45` should be checked against contrast thresholds; pair `#F36B45` CTA buttons with `#172B3A` dark text or a darkened active state `#D95532` + bold/large text where required for ≥ 4.5:1 AA compliance).

---

### OD-03: Initial Launch Cities & Supply Curated Depth
- **Context:** The PostGIS location schema supports all of India, while illustrative specs reference **Goa, Jaipur, Udaipur, Manali, and Indore**.
- **Open Question:** Which 2–4 cities/corridors will have verified initial stay supply and dedicated curated POI data quality SLAs at launch? Launching with thin supply across too many cities degrades conversion.
- **Required Action:** Ops & Founders select primary launch cluster(s) before Phase 2 Flyway seed finalization.

---

### OD-04: Accommodation Cancellation & Refund Policy Tiers
- **Context:** Travellers need clear cancellation terms on every Stay PDP and Trips card.
- **Open Question:** Define standard platform tiers (e.g., *Flexible*: 100% refund ≥ 24h or 48h before check-in; *Moderate*: 100% ≥ 5 days, 50% ≥ 48h; *Strict*: non-refundable within 7 days), whether gateway processing fees are absorbed or deducted on guest-initiated cancellations, and force-majeure / host-cancellation penalty rules.

---

### OD-05: Partner/Vendor Payout KYC, Tax & Settlement Legal Review
- **Context:**
  - **Ordinary Travellers:** Finalized — **NO** Aadhaar, PAN, selfie, or government ID document upload during registration or standard booking.
  - **Accommodation Partners & Local Rental Vendors:** Require payout bank account verification, PAN/GSTIN handling (as applicable under Section 9(5) GST and Section 194-O TDS), and payment-gateway sub-merchant/linked-account compliance.
  - **Vehicle Rentals (Stage B):** Require state-by-state legal review under *Motor Vehicles Act 1988*, *Rent a Cab Scheme 1989*, and *Rent a Motorcycle Scheme 1997* (commercial yellow-on-black plates vs state exemptions).
- **Open Question:** Qualified Indian tax/legal counsel sign-off on exact minimum partner KYC documents, Razorpay Route / settlement cadence (never labelled "escrow" unless legally an escrow product), and state-level rental permits.

---

### OD-06: Map Tile Provider & Native SDK Cost Governance at Scale
- **Context:** TravelGo strictly prohibits paid Google Places Search APIs (`Autocomplete`, `Details`, `Nearby Search`, `Geocoding`, `Directions`).
- **Open Question:**
  - **Web (Leaflet):** Select commercial-grade OSM-compatible tile vendor (e.g., MapTiler, Protomaps self-hosted on Cloudflare R2, Stadia Maps, or Thunderforest) — public `tile.openstreetmap.org` servers prohibit production commercial app scraping.
  - **Mobile (Native Google Maps SDK):** Confirm GCP project billing caps, budget alerts, and fallback behaviour if tile quota is approached.

---

### OD-07: Local Rental Vendor 0% Commission Sunset & Terms
- **Context:** Local rental vendors receive free onboarding/listing and 0% initial commission as an **initial launch policy only**.
- **Open Question:** Define the duration/milestone trigger for reviewing the 0% introductory period (e.g., first 6 months or first 500 completed rentals per city), mandatory advance notice period (e.g., 30 days), and future monetization structure (small % commission vs featured placement).

---

### OD-08: Stay Booking Acceptance Mode & Hold Expiry
- **Context:** High-demand Indian holiday dates (long weekends, December Goa/Manali peak) require deterministic inventory locking.
- **Open Question:** Should MVP launch with **Instant Book only** (recommended for conversion and simpler Redlock hold flow) or also support **Host Request-to-Book** (24h host SLA)? Confirm checkout reservation hold TTL (10 minutes proposed vs 15 minutes for UPI/netbanking retries).

---

### OD-09: Notification Channel Economics (SMS / WhatsApp vs Email)
- **Context:** Email OTP (Amazon SES) and Phone OTP (2Factor) adapters exist in `backend/app`.
- **Open Question:** Confirm DLT template registration timelines in India (TRAI DLT compliance is mandatory for commercial Indian SMS), WhatsApp Business API priority for booking passes, and monthly messaging budget per active booking.
