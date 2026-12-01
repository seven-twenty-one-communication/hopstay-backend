# Indian Travelgo (TravelGo) — User Stories

**Document Status:** Approved Backlog Baseline  
**Last Updated:** December 1, 2026  
**Cross-References:** [User Personas](./user-personas.md) · [Functional Requirements](./functional-requirements.md) · [Acceptance Criteria](./acceptance-criteria.md)

---

## Epic 1: Frictionless Traveller Identity & Profile (MVP)

- **US-01 (OTP Sign-Up / Sign-In):** As a **Traveller**, I want to sign up and log in using my Indian mobile number (`+91`) or email OTP without uploading Aadhaar, PAN, or a selfie, so that I can start booking quickly and safely.
- **US-02 (Profile & Preferences):** As a **Traveller**, I want to update my name, contact preferences, and notification consent from the `Profile` tab, so that booking confirmations reach my preferred channel.
- **US-03 (Role Switching):** As a user who is both a **Traveller** and an **Accommodation Partner**, I want to switch between Traveller mode and Host mode under one account without maintaining two separate logins.

---

## Epic 2: Zero-Cost Internal Discovery, Search & Maps (MVP)

- **US-04 (Internal Autocomplete):** As a **Traveller**, I want fast autocomplete suggestions for Indian cities, localities, and landmarks (e.g., *Anjuna, Goa*, *Hawa Mahal, Jaipur*, *Old Manali*) as I type in the Search Pill, served purely from TravelGo's internal database.
- **US-05 (Filtered Stay Search):** As a **Traveller**, I want to filter stays by dates, guest count, INR price range, stay type (Villa, Homestay, Heritage Haveli, Resort), amenities, and cancellation policy, so that I only browse relevant options.
- **US-06 (Synchronized List & Map View):** As a **Traveller**, I want to toggle between List and Map views (and pan/filter on the map) with all property pins loaded from TravelGo's backend, so that I can evaluate stay neighbourhoods visually.
- **US-07 (Curated Nearby Discovery):** As a **Traveller**, I want to view curated nearby beaches, monuments, and landmarks with approximate straight-line distances on a destination or property page, without inflated travel-time guesses.

---

## Epic 3: Stay Detail, Wishlist & Checkout Confirmation (MVP)

- **US-08 (Property Detail Evaluation):** As a **Traveller**, I want to inspect a 5-photo gallery, verified amenities, house rules, host summary, cancellation policy, and a full INR price + GST breakdown before initiating booking.
- **US-09 (Wishlist Sync):** As a **Traveller**, I want to save and remove stays in my `Wishlist` tab across Web and Mobile, so that I can compare shortlisted properties with my friends.
- **US-10 (Atomic Checkout & Payment):** As a **Traveller**, I want the system to temporarily hold my selected dates while I pay via the payment gateway, and only show "Booking Confirmed" once the backend verifies both availability and payment.
- **US-11 (Digital Travel Pass & Cancellations):** As a **Traveller**, I want confirmed stays to appear in my `Trips` tab with a clean Digital Travel Pass, check-in details, and an explicit cancellation/refund tracker when plans change.

---

## Epic 4: Accommodation Partner Onboarding & Management (MVP)

- **US-12 (Dedicated Host Onboarding):** As an **Accommodation Partner**, I want a Host-specific onboarding flow separate from vehicle rental vendors so that I only provide property, rule, pricing, and payout compliance details relevant to stays.
- **US-13 (Property Draft & Media Upload):** As an **Accommodation Partner**, I want to create a property draft, upload high-resolution photos directly via presigned URLs, set my property pin on the map, and configure seasonal/weekend INR tariffs.
- **US-14 (Availability & Booking Management):** As an **Accommodation Partner**, I want to block calendar dates, view confirmed guest bookings for my properties, and track reconciled earnings and commission deductions in INR.

---

## Epic 5: Local Rental Vendor Marketplace & Handover (Stage B)

- **US-15 (Free Vendor Onboarding):** As a **Local Rental Vendor**, I want a separate Vendor onboarding workflow with free listing and 0% initial commission (clearly marked as initial policy), so I can list my commercial scooters and cars without upfront fees.
- **US-16 (Commercial Compliance Gate):** As a **Local Rental Vendor**, I want to submit my commercial plate/permit/insurance evidence for Operations approval so travellers trust that my fleet is 100% legal.
- **US-17 (4-Photo + OTP Handover):** As a **Traveller** and **Local Rental Vendor**, I want to record 4 vehicle photos, odometer/fuel state, and confirm pickup/return via OTP so security deposit disputes are eliminated.

---

## Epic 6: Grounded "Ask Me" AI Concierge (Stage B)

- **US-18 (Natural-Language Trip Planning):** As a **Traveller**, I want to open the `Ask Me` tab and ask for a 3-day Udaipur or Goa plan within my INR budget and receive structured, clickable Stay Cards and Curated POI Cards backed by TravelGo records.
- **US-19 (Clarifying Questions & Honesty on Gaps):** As a **Traveller**, I want *Ask Me* to ask me clarifying questions (dates, guests, budget) when my prompt is vague, and tell me honestly if no matching TravelGo stays are available instead of making up listings.
- **US-20 (Clear Attribution):** As a **Traveller**, I want *Ask Me* responses to visually distinguish live verified TravelGo inventory from general curated suggestions, so I never mistake an AI suggestion for confirmed availability.

---

## Epic 7: Operations & Support Administration (MVP + Stage B)

- **US-21 (Listing & Partner Moderation):** As an **Operations Admin**, I want a structured review queue to inspect submitted stays (and Stage B rental fleets) and Approve, Request Changes, or Reject with logged reason codes.
- **US-22 (Case-Scoped Booking & Refund Support):** As a **Support/Operations Admin**, I want to look up a disputed booking with masked PII, inspect payment/ledger state, and execute an audited policy-compliant refund.
- **US-23 (Curated Location Catalog Management):** As an **Operations Admin**, I want to add and update curated cities, neighbourhoods, landmarks, and POIs with provenance and coordinates so TravelGo's zero-cost location engine continuously improves.
