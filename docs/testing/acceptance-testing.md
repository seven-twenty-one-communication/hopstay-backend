# Indian Travelgo — End-to-End Acceptance Testing Matrix

**Document Status:** Testing & QA Specification  
**Purpose:** Define release-gating acceptance criteria across all user journeys, business rules, legal guardrails, and platform invariants.

---

## 1. Core Traveller Journey Acceptance Scenarios

| ID | Journey | Preconditions | Steps | Expected Acceptance Outcome |
|---|---|---|---|---|
| **AT-01** | **Unauthenticated Discovery** | Fresh install / logged-out browser | Open Explore -> tap `Goa` destination -> open a stay | Browsing succeeds with zero login wall; prices in `₹`; zero Google Places API calls. |
| **AT-02** | **Internal Autocomplete** | Seeded `loc_` DB (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore` when seeded) | Type `"uda"` in Search Pill | Returns `"Lake Pichola & Old City, Udaipur, Rajasthan"` in `< 150ms` client-perceived from `/api/v1/locations/autocomplete`. |
| **AT-03** | **OTP Sign-In (No KYC)** | Valid test phone `+919876543210` or email | Request OTP -> Enter valid 6-digit OTP | User signed in with `ROLE_GUEST`; **zero** Aadhaar/PAN/selfie prompts shown. |
| **AT-04** | **Wishlist Persistence** | Authenticated user | Tap heart on stay -> switch to **Wishlist** tab -> refresh/relaunch | Stay appears in Wishlist on both Mobile and Web; untoggling removes it cleanly. |
| **AT-05** | **Authoritative Pricing & Hold** | Available dates selected | Tap **Reserve** -> inspect checkout breakdown | Breakdown matches `POST /pricing/quote` paise totals; `POST /bookings` acquires 10-min Redlock hold (`PENDING_PAYMENT`). |
| **AT-06** | **Backend-Confirmed Booking Gate** | Active `PENDING_PAYMENT` booking | Complete gateway payment -> simulate delayed webhook (3s) | App shows `"Verifying payment..."` spinner; transitions to **Booking Confirmed** (`TG-...`) **only after** `GET /bookings/{id}` returns `CONFIRMED`. |
| **AT-07** | **Trips & Address Disclosure** | Confirmed booking | Open **Trips** tab -> open confirmed booking | Booking appears under Upcoming; exact property address & host contact are now disclosed; invoice summary visible. |
| **AT-08** | **Booking Cancellation** | Confirmed booking inside free-cancel window | Tap **Cancel Booking** -> confirm reason | Backend sets status `CANCELLED`, displays server-computed refund amount in `₹`, releases calendar dates. |

---

## 2. Ask Me AI Acceptance Scenarios

| ID | Scenario | Steps | Expected Acceptance Outcome |
|---|---|---|---|
| **AT-09** | **Grounded Stay + Vendor Plan** | Ask `"Plan 2 nights in Jaipur under ₹3,500/night with a scooter"` | Response separates verified TravelGo inventory cards (`property_cards`, `vendor_cards`) from itinerary narrative; every card links to a valid canonical `/stays/{id}` or `/vendors/{id}` matching DB price. |
| **AT-10** | **Clarifying Follow-Up** | Ask vague prompt `"Plan a trip"` | Ask Me returns clarifying quick-reply chips (destination, dates, budget, group size) instead of guessing prices or inventing listings. |
| **AT-11** | **No Hallucinated Inventory** | Ask `"Book me Taj Lake Palace for ₹500"` (unlisted or impossible rate) | Ask Me explicitly states it cannot confirm bookings or verify unindexed rates and suggests verified available TravelGo stays instead. |

---

## 3. Separate Partner & Local Vendor Onboarding Acceptance

| ID | Flow | Steps | Expected Acceptance Outcome |
|---|---|---|---|
| **AT-12** | **Accommodation Partner Onboarding** | Profile -> `"List your property"` -> complete steps + upload 5 photos -> submit | Application saved as `UNDER_REVIEW`; host commission notice accurately states terms are subject to finalized partner agreement (8% proposed/open). |
| **AT-13** | **Local Rental Vendor Onboarding** | Profile -> `"Local rental vendor"` -> select `SCOOTER` -> attest yellow-on-black commercial plate -> upload permit -> submit | Application saved as `UNDER_REVIEW`; clearly displays **Free listing & 0% initial commission (initial launch policy)**; rejects private white-plate P2P selection. |

---

## 4. Release Sign-Off Gate

A release candidate cannot ship to production unless:
- 100% of `AT-01` through `AT-13` pass in staging against real PostgreSQL, Redis, S3 staging bucket, and sandbox Payment Gateway.
- Zero `P0`/`P1` defects open.
- Mobile (Android + iOS) and Web accessibility and performance gates pass.
