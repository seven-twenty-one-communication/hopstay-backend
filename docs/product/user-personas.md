# Indian Travelgo (TravelGo) — User Personas

**Document Status:** Approved Product Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [User Stories](./user-stories.md) · [Business Model](./business-model.md) · [Product & MVP Role Matrix](../00_PRODUCT_AND_MVP.md#4-personas-and-rolepermission-matrix)

---

## Persona Overview

TravelGo users share a unified identity (`user_`) and can hold one or more additive roles. Below are the four primary personas across Traveller, Supply, and Platform Operations.

---

## 1. The Traveller — *Aarav Sharma (28, Bengaluru / Frequent Weekend Explorer)*

- **Role:** `TRAVELLER`
- **Profile:** Software consultant who takes 4–6 domestic trips a year to Goa, Jaipur, Udaipur, Manali, and weekend getaways near Indore with his partner or a small group of friends.
- **Devices:** Primarily Android mobile app on 4G/5G while planning and travelling; Next.js desktop web when comparing villas or sharing links with friends.
- **Goals:**
  - Discover reliable boutique stays, heritage havelis, and homestays in a specific locality (e.g., *Assagao, Goa* or *Old Manali*) without sifting through 20 spammy listings.
  - See clear, upfront total pricing in INR (`₹`) including GST and exact cancellation terms before tapping "Pay".
  - Have a smooth, Scapia-polished Digital Travel Pass in the `Trips` tab that works reliably at check-in.
  - *(Stage B)* Ask natural-language questions in *Ask Me* to narrow down stays + nearby quiet cafés/beaches and rent a legally compliant scooter without street-vendor deposit scams.
- **Frustrations / Constraints:**
  - Refuses to upload Aadhaar, PAN, or selfies just to browse or book a stay online.
  - Hates hidden convenience fees added on the final payment screen or ambiguous "Booking pending" screens.
  - Distrusts AI tools that hallucinate closed cafés or fake hotel prices.

---

## 2. The Accommodation Partner (Host) — *Meera Deshmukh (44, Boutique Homestay & Villa Owner, North Goa / Udaipur)*

- **Role:** `HOST` (can also hold `TRAVELLER` role)
- **Profile:** Owns/manages a 6-room heritage villa in Assagao, Goa *(Illustrative)* and lists seasonal rooms on marketplaces. Tech-comfortable on smartphone and laptop, relies on a local caretaker for check-ins.
- **Onboarding Path:** **Dedicated Accommodation Partner Onboarding Flow** (strictly separate from Local Rental Vendors).
- **Goals:**
  - List her property with high-resolution photos, accurate pin location, house rules (quiet hours, pet policy), seasonal tariffs, and blocked maintenance dates.
  - Understand exact platform commission *(proposed 8% — TBD)* and net payout breakdown per booking in plain INR (`₹`).
  - Avoid double bookings across confirmed guests and receive timely notifications when a booking is confirmed or cancelled.
- **Frustrations / Constraints:**
  - Complex enterprise extranets with tiny tables on mobile.
  - Delayed reconciliation or unclear tax/commission deductions.
  - Guests arriving with wrong expectations because house rules or exact locality were buried.

---

## 3. The Local Rental Vendor — *Vikram Rathore (36, Licensed Scooter & Car Rental Operator, Jaipur & Goa)*

- **Role:** `RENTAL_VENDOR` *(Stage B)*
- **Onboarding Path:** **Dedicated Local Rental Vendor Onboarding Flow** (strictly separate from Accommodation Partners).
- **Commercial Terms:** **FREE onboarding/listing and 0% initial commission** *(initial launch policy only, not a permanent commitment)*.
- **Profile:** Operates a 25-vehicle fleet (18 yellow-plate Activa/scooter rentals, 7 commercial yellow-on-black tourist cars) near Jaipur Railway Station & Bani Park *(Illustrative)*.
- **Goals:**
  - List verified vehicles at zero upfront listing cost and 0% initial commission to gain high-intent travellers already staying nearby.
  - Clearly specify pickup hub location, daily tariff, security deposit rules, and required renter driving licence checks at physical pickup.
  - Protect his fleet from false damage disputes using documented 4-photo + OTP handover and return inspection records.
- **Frustrations / Constraints:**
  - Being grouped into hotel/property forms that don't fit fleet/permit attributes.
  - Unregulated white-plate aggregators undercutting legal commercial operators.
  - Travellers claiming scratches were pre-existing when returning a scooter.

---

## 4. The Operations & Support Admin — *Priya Nair (31, Trust, Safety & Marketplace Ops Lead, TravelGo Internal)*

- **Roles:** `OPS_ADMIN` (with separate `FINANCE_ADMIN` / `SUPER_ADMIN` boundaries for ledger payouts & commission configuration)
- **Profile:** Internal operations specialist ensuring every published stay, curated POI, and (Stage B) rental vendor meets TravelGo's quality, safety, and legal standards.
- **Goals:**
  - Review submitted property drafts (photos, location accuracy, house rules, host payout readiness) and approve or reject with structured, actionable feedback.
  - Resolve traveller-host cancellation or refund edge cases using masked, case-scoped booking and payment timelines.
  - Maintain TravelGo's internal curated location catalog (cities, beaches, landmarks, neighbourhoods) so `InternalLocationProvider` and *Ask Me* stay accurate without Google Places API costs.
- **Frustrations / Constraints:**
  - Fragmented tools lacking audit trails.
  - Risk of accidental exposure of sensitive bank/tax documents without masking and role scoping.
  - Unverified listings slipping into public search before moderation sign-off.
