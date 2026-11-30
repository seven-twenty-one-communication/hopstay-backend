# Phase 4 (Dec 19–24): Commercial Rides, Handover & AskMe AI UI/UX

**Goal:** Launch the **Ride** (Scooties, Bikes, Self-Drive Cars) and **AskMe AI** pillars with Scapia-style card minimalism and strict legal/anti-hallucination guardrails.  
**Backend Modules:** `veh_`, `book_veh`, `askme_`

---

## 1. Scapia × Airbnb UX Reference

- **Rides Marketplace (Airbnb Cards + Scapia Fintech Clarity):**
  - Selecting `Rides` in the `PillarSwitcher` transforms the search pill to **Pickup City/Hub · Pickup Date/Time · Vehicle Type** (*Scooty*, *Motorcycle*, *Self-Drive Car*).
  - Every card displays a green `Commercial Yellow-Plate Verified` badge, daily rate, refundable security deposit pill, and helmet/km-limit metadata.
  - **Digital Handover Protocol (Mobile-First):** A guided 4-step camera checklist (*Front, Back, Left, Right* + Odometer + Fuel %) sealed with a 4-digit customer Fast2SMS OTP — rendered like a sleek Scapia verification flow.
- **AskMe AI Concierge (Scapia AI Curation):**
  - Clean conversational canvas on warm `#F7F5F0` paper with dark `#19382F` user bubbles and white grounded response cards.
  - Quick-prompt chips (*"Famous places near Baga Beach"*, *"3-day Jaipur stay + scooty plan"*, *"How to reach Manali"*).
  - **Embedded Live Cards:** AI responses embed clickable `ListingCard`s (stays, scooties, attractions) pulled directly from our PostGIS DB — never fabricated text.

---

## 2. Screen & Route Inventory

### Mobile (`apps/mobile`)
1. **Rides Discovery (`ExploreTab` → Rides)** — Vehicle type chips, distance-sorted pickup hubs on native map, `VehicleCard` list.
2. **Ride Detail & DL Check** — Specs, commercial permit badge, pickup hub map, deposit escrow breakdown, Driving License upload/status prompt before checkout.
3. **Active Ride Handover & Return Flow** — Guided 4-angle camera capture, scratch note tags, odometer/fuel sliders, OTP confirmation modal, and deposit refund tracker.
4. **AskMe AI Tab (`AskMeTab`)** — Prompt chips, streaming/grounded chat, horizontal carousel of verified nearby stays/rides/attractions inside chat, "Save to Trip" button.

### Web (`apps/web`)
1. `/search?pillar=rides` — Vehicle grid + Leaflet pickup hub map.
2. `/rides/[id]` — Vehicle gallery, commercial compliance details, sticky daily rate + refundable deposit card, checkout flow.
3. `/askme` — Split layout: Left conversation + prompt chips; Right live mini-map & pinned itinerary cards from the conversation.

---

## 3. Backend Alignment (`veh_`, `askme_`)

- `veh_` commercial fleet entities (yellow-on-black plate validation, Rent a Cab 1989 / Rent a Motorcycle 1997 permit metadata), `pay_escrow_deposits` hold & 24-hr post-return auto-refund.
- `veh_handover_inspections` APIs for presigned 4-photo upload + OTP verification.
- `askme_` Gemini 1.5 Flash WebClient service with PostGIS `ST_DWithin` RAG-Lite pre-retrieval, 24-hr Redis prompt cache, and 20 req/hr/user rate limiting.

---

## 4. Acceptance Criteria

- [ ] White-plate private vehicles cannot be published or booked; commercial yellow-plate badge is visible on all ride cards.
- [ ] Guest and Provider can complete a 4-photo + OTP handover and return on Mobile, triggering automatic security deposit refund scheduling.
- [ ] AskMe AI answers *"Famous places near Baga Beach"* using only internal PostGIS records, with clickable stay/ride cards and zero Google Places calls.
