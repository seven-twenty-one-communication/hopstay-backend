# Indian Travelgo (TravelGo) — Business Model & Monetization Policy

**Document Status:** Living Commercial Baseline (Selected Rates Marked Proposed/Open)  
**Last Updated:** December 1, 2026  
**Cross-References:** [Product Vision](./product-vision.md) · [MVP Scope](./mvp-scope.md) · [Open Decisions](../implementation/open-decisions.md) · [Payment & Ledger Architecture](../01_architecture/PAYMENT-AND-LEDGER.md)

---

## 1. Business Model Overview

Indian Travelgo operates a **two-sided (evolving to multi-vertical) Indian travel marketplace** connecting leisure and weekend travellers with verified accommodation partners and local rental vendors.

### Core Commercial Principles

1. **Accommodation-Led Revenue:** Stays are the primary monetization engine for TravelGo at launch and throughout MVP.
2. **Ecosystem Growth via Zero-Friction Local Mobility:** Local rental vendors (scooters, bikes, cars, local transport) receive free initial onboarding and 0% initial commission to accelerate local supply density and enrich traveller trip utility.
3. **Pure Travel Marketplace (Zero Fintech Scope):** TravelGo earns revenue from marketplace bookings — **never** from co-branded credit cards, BNPL lending, reward coins, or Scapia-style financial products.
4. **Immutable Financial Accounting:** All monetary values are calculated and persisted in **paise (`BIGINT`, 1 INR = 100 paise)** with server-side price/tax/commission snapshots at booking time.

---

## 2. Revenue Streams & Take-Rate Policies

### 2.1 Primary Revenue: Accommodation Commissions (`STILL TO BE FINALIZED`)

| Attribute | Policy Status | Details |
|---|---|---|
| **Role in Revenue** | **Confirmed** | Primary revenue stream for Indian Travelgo. |
| **Commission Rate** | **Proposed / Open (TBD)** | **8% platform commission** on accommodation subtotal has been proposed as the planning baseline. **The exact final commission percentage is STILL TO BE FINALIZED** before commercial launch and must remain admin-configurable per policy version. |
| **Price & Tax Snapshot** | **Confirmed** | Server computes nightly tariff, seasonal/weekend adjustments, cleaning/extra-guest fees (if any), applicable GST, and platform commission at booking creation and locks a `policy_version` snapshot on the booking record. Historical bookings are never recalculated if commission rates change later. |
| **Promotional / Launch Overrides** | **Open** | Early-partner introductory discounts or city-specific launch rates remain configurable via Admin policy rules. |

#### Illustrative Accommodation Booking Economics *(Illustrative Example Only — Uses Proposed 8% Rate)*

Assume a 2-night stay at *Casa Verandah, Assagao, Goa (Illustrative)* at `₹4,500 / night`:

| Line Item | Amount (INR) | Notes |
|---|---|---|
| Base Stay Tariff (`2 nights × ₹4,500`) | `₹9,000.00` | Server-computed in paise (`900000`) |
| Applicable Accommodation GST *(Illustrative 12% slab for tariff ≤ ₹7,500/night)* | `₹1,080.00` | Subject to verified CA/tax configuration |
| **Total Paid by Traveller** | **`₹10,080.00`** | Confirmed only after backend payment verification |
| Proposed Platform Commission *(8% of ₹9,000 base — TBD)* | `₹720.00` | Exact % still to be finalized |
| Applicable Tax Deductions (e.g., Sec 194-O TDS / TCS if applicable) | *Per CA Sign-off* | Tracked in double-entry ledger |
| **Net Partner Payable** | *Reconciled via Ledger* | Released per finalized settlement schedule |

---

### 2.2 Local Rental Vendors (Scooters, Bikes, Cars, Local Transport)

| Attribute | Policy Status | Details |
|---|---|---|
| **Onboarding & Listing Fee** | **Confirmed (Initial Policy)** | **FREE** initial onboarding and listing creation. |
| **Platform Commission** | **Confirmed (Initial Policy)** | **0% initial commission** on local rental bookings/leads at launch. |
| **Commitment Scope** | **Explicit Constraint** | This free onboarding and 0% commission policy is an **initial launch policy ONLY — NOT a permanent contractual commitment**. Terms of service and admin configuration must preserve TravelGo's right to introduce tiered commissions, lead fees, or featured placement in future phases with prior vendor notice. |
| **Separate Supply Flow** | **Confirmed** | Local rental vendors use a **completely separate onboarding, verification, and inventory flow** from accommodation partners. |

---

### 2.3 Future / Post-MVP Revenue Optionality (Out of MVP Scope)

- Tiered commission or SaaS/promoted listing packages for local rental vendors (post-initial 0% phase, with formal notice).
- Curated local experiences / guided tours (only after liability, insurance, and operator verification policies are defined).
- **Explicitly Excluded:** Co-branded credit cards, loyalty points/coins ecosystems, or consumer credit products.

---

## 3. Supply Onboarding Separation

Accommodation Partners and Local Rental Vendors have distinct operational, legal, and compliance profiles and MUST NOT share an onboarding wizard:

| Dimension | Accommodation Partner (Host) | Local Rental Vendor |
|---|---|---|
| **Inventory Type** | Villas, homestays, heritage havelis, apartments, boutique stays, hostels | Scooters, motorcycles, self-drive cars, local transport vehicles |
| **Onboarding Flow** | Host Application → Property Draft → Photos, Amenities, House Rules, Pricing, Location Pin → Operations Review → Publish | Vendor Application → Business & Fleet Eligibility Check (e.g., commercial yellow-plate / permit check per state rules) → Pickup Hub, Rates, Deposit Rules → Review → Publish |
| **Verification & Payout Compliance** | Property ownership/authorization & payout bank verification (subject to payment-provider/payout legal compliance) | Commercial vehicle registration, insurance, permit checks (state-specific legal review) & payout verification if online payments apply |
| **Commission Policy** | Primary revenue stream (proposed 8% — TBD) | Free onboarding & 0% initial commission (initial policy only) |

---

## 4. Traveller Identity & Payment Compliance Boundary

1. **Ordinary Travellers:** Zero mandatory Aadhaar, PAN, selfie, or identity-document upload to register, browse, wishlist, ask AI, or book stays. Authentication uses Email or Phone OTP (with `auth_` / `user_` modules).
2. **Property Check-in vs Platform Registration:** Any statutory guest check-in ID required at a physical hotel/homestay front desk under local police/C-Form rules is handled at check-in or via optional guest profile tools — never as a registration gate.
3. **Payment-Provider & Payout Compliance:** Partner/vendor KYC, bank account verification, GSTIN collection, and TDS handling apply strictly to **supply payouts and payment-gateway compliance** where legally required, separate from ordinary traveller accounts.
4. **Settlement Terminology Rule:** TravelGo does **not** market its settlement flow as legal "escrow" unless a licensed RBI-compliant escrow/nodal product and legal counsel sign-off are in place. Internally, funds are tracked via payment-gateway settlement records and TravelGo's append-only double-entry ledger.
