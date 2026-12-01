# Feature Specification: Ask Me AI Travel Assistant

**Feature ID:** `FEAT-08`  
**Status:** Proposed / Phase 11 Planning Baseline  
**Primary Platforms:** Mobile (React Native iOS/Android — Tab #2 `Ask Me`), Web (Next.js 15)  
**Primary Navigation Touchpoints:** Bottom Nav Tab #2 `Ask Me`, Contextual CTA on Destination Guides & Explore (`"Ask Me to plan this trip"`)  
**Related Docs:** [AI AskMe Architecture](../01_architecture/AI-ASKME-ARCHITECTURE.md) | [Phase 11 AI AskMe Concierge](../04_phases/phase-11-ai-askme-concierge.md) | [Phase 04 Ride & AskMe UI](../06_ui_ux/PHASE-04-RIDE-AND-ASKME-UI.md)

---

## 1. Feature Overview & The 8 Mandatory AI Grounding Rules

**Ask Me** is Indian Travelgo's conversational India trip-planning assistant. Unlike generic chatbots that hallucinate hotels, prices, or tourist traps, Ask Me acts as a **grounded, structured concierge** backed by TravelGo's internal PostgreSQL/PostGIS catalog and live marketplace inventory.

### All 8 Mandatory Ask Me AI Rules
1. **Strictly Grounded in TravelGo Backend Data:** Every recommended stay, destination, attraction, or local service hub MUST be retrieved from TravelGo's own backend catalog/inventory via server-side retrieval tools before generating the response.
2. **Never Invent Prices, Availability, Ratings, or Booking Confirmations:** Ask Me MUST NEVER fabricate nightly INR prices, date availability, star ratings, review counts, opening hours, or claim a booking is confirmed. If live date-specific availability hasn't been checked, label prices as indicative (`"Starting ₹X/night — tap to check live dates"`).
3. **Clearly Distinguish Verified TravelGo Inventory vs. General AI Suggestions:**
   - **Verified TravelGo Records** (approved stays, curated destinations/POIs, verified local rental vendors) are rendered as interactive **Verified Cards** with canonical badges (`Verified Stay`, `Curated Spot`, `Local Rental Hub`).
   - **General Travel Tips / Suggested Pacing** (e.g., *"Carry light woollens for Manali evenings"*) are visually separated as **AI Planning Tips** and never disguised as bookable TravelGo listings.
4. **Ask Clarifying Questions When Intent Is Underspecified:** If the user asks *"Plan a trip to Goa"*, Ask Me asks concise clarifying questions (dates/month, budget tier in ₹, group type — solo/couple/family/friends, vibe — beach/heritage/chill) via tappable quick-reply chips before locking an itinerary.
5. **Return Structured Renderable Responses (JSON Blocks):** Backend responses return a typed, schema-validated JSON payload containing `narrativeText`, `clarifyingChips[]`, `verifiedStays[]`, `curatedPlaces[]`, `localRentalHubs[]`, `dayPlanBlocks[]`, and `disclaimers[]` — enabling rich native UI cards rather than walls of markdown.
6. **Link Directly to Canonical TravelGo Records:** Every verified stay, destination, or local service card links directly to its canonical TravelGo detail route (`/properties/{propertyId}`, `/locations/{slug}`, `/local-services/vendors/{vendorId}`) so travellers inspect live availability and real pricing.
7. **Zero Paid Google Places Search:** Ask Me's spatial & POI grounding queries TravelGo's PostGIS `loc_` database and internal inventory only — zero Google Places Search/Details API calls.
8. **Honest Missing-Data & Privacy Controls:** When a requested city/service is missing or stale in TravelGo's catalog (e.g., a remote town with 0 onboarded stays), Ask Me states honestly *"We don't have verified TravelGo stays in [Location] yet"* and offers nearest curated hubs. Users can clear or delete their Ask Me conversation history at any time.

---

## 2. Visual & UX Direction

- **Warm Cream (`#F7F4EF`) Chat Canvas:**
  - User prompt bubbles in Deep Navy (`#172B3A`) with `#FFFFFF` text.
  - Assistant responses on `#FFFFFF` cards with `#E5E9E8` subtle borders.
  - **Starter Prompt Chips** (on empty screen): *"3 days in Udaipur under ₹15,000"*, *"North Goa stays near beaches + scooter rentals"*, *"Weekend getaway from Indore"*, *"Family cottage in Manali in December"* *(Illustrative)*.
  - **Embedded Horizontal Carousel of Verified Stays:** Shows photo, locality, verified badge, indicative or checked INR rate, Wishlist heart, and `View Stay` link.
  - **Clarifying Quick-Reply Chips:** Single-tap `#F36B45` outline chips (`Couple`, `Friends`, `₹3k–₹6k/night`, `Flexible dates`) so mobile users don't have to type long paragraphs.

---

## 3. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Traveller opens Ask Me Tab (or taps 'Ask Me' from Destination Guide)"] --> B["Show Greeting + Starter Prompt Chips + Past Conversations Drawer"]
    B --> C["Traveller enters query (e.g., 'Plan 3 days in Jaipur with heritage stays under ₹6,000/night')"]
    C --> D["POST /api/v1/askme/conversations/{id}/messages"]
    D --> E{"Backend Intent & Slot Extraction"}

    E -- "Underspecified Query (missing dates/budget/group)" --> F["Backend returns Clarifying Questions + Tappable Quick-Reply Chips (JSON)"]
    F --> C

    E -- "Location Outside Curated Catalog" --> G["Return Honest Gap Message ('No curated TravelGo stays in X yet') + Nearest Curated Destinations"]

    E -- "Sufficient Intent -> Run Internal Grounding Retrieval" --> H["Query Internal PostGIS Curated POIs + Approved Stays + Local Vendors (ZERO Google Places)"]
    H --> I["Construct Grounded Context -> Call LLM Adapter with Strict Schema & No-Hallucination Guardrails"]
    I --> J{"Output Validator (Verify IDs, Prices, No Fake Confirmations)"}
    J -- "Validation Fails / LLM Timeout / Rate Limit (429)" --> J1["Fallback: Return Direct Grounded Search Cards from Internal DB OR Polite Retry Prompt"]
    J -- "Valid Structured JSON" --> K["Render Structured Response: Verified Stay Cards + Curated POI Cards + AI Pacing Tips + Disclaimers"]

    K --> L{"Traveller Next Action"}
    L -- "Tap Stay Card" --> M["Deep-link to Canonical Property Detail (Live Availability & Quote)"]
    L -- "Tap Local Rental Hub Card" --> N["Deep-link to Local Services Vendor Detail"]
    L -- "Tap Wishlist Heart on Card" --> O["Save to TravelGo Wishlist"]
    L -- "Ask Follow-up (e.g., 'Add scooter rental options nearby')" --> C
```

---

## 4. Structured Renderable Response Schema (Illustrative JSON)

```json
{
  "conversationId": "conv_7a91c2",
  "messageId": "msg_8821",
  "narrativeSummary": "Here is a grounded 3-day Jaipur plan with verified TravelGo heritage stays and curated spots. Tap any stay to check live date availability.",
  "clarifyingQuestions": [
    { "id": "q_dates", "prompt": "Which dates are you planning?", "quickChips": ["This Weekend", "Next Month", "Flexible"] }
  ],
  "sections": [
    {
      "type": "VERIFIED_STAYS",
      "title": "Verified TravelGo Stays in Jaipur (Illustrative)",
      "items": [
        {
          "propertyId": "prop_jpr_014",
          "title": "Amer Courtyard Heritage Homestay",
          "locality": "Amer Road, Jaipur",
          "indicativeNightlyRatePaise": 480000,
          "availabilityChecked": false,
          "rating": 4.7,
          "reviewCount": 38,
          "canonicalRoute": "/properties/prop_jpr_014",
          "badge": "VERIFIED_INVENTORY"
        }
      ]
    },
    {
      "type": "CURATED_PLACES",
      "title": "Curated Jaipur Landmarks (Internal DB)",
      "items": [
        {
          "locationSlug": "amber-fort-jaipur",
          "name": "Amber Fort",
          "straightLineDistanceKm": 2.1,
          "canonicalRoute": "/locations/amber-fort-jaipur",
          "badge": "CURATED_POI"
        }
      ]
    },
    {
      "type": "AI_SUGGESTION_TIPS",
      "title": "AI Trip Pacing Suggestions (Not Verified Venue Hours)",
      "items": [
        "Start Amber Fort early around morning hours to avoid midday heat; confirm monument entry timings locally."
      ]
    }
  ],
  "groundingDisclaimer": "Indicative stay rates shown; live availability and final INR total are confirmed on the stay detail page."
}
```

---

## 5. Proposed API Contracts (Not Yet Implemented)

1. **`POST /api/v1/askme/conversations`** — *Proposed API Contract (Not Yet Implemented)*: Starts a new Ask Me thread with optional initial `destinationSlug` context.
2. **`POST /api/v1/askme/conversations/{conversationId}/messages`** — *Proposed API Contract (Not Yet Implemented)*: Submits user prompt or selected quick-reply chip; executes internal PostGIS/catalog RAG retrieval, invokes replaceable LLM adapter, validates canonical IDs, and returns structured JSON.
3. **`GET /api/v1/askme/conversations`** & **`DELETE /api/v1/askme/conversations/{conversationId}`** — *Proposed API Contract (Not Yet Implemented)*: Lists and deletes user conversation history (privacy control).

---

## 6. Acceptance Criteria

1. Every stay, destination, or local service card rendered by Ask Me maps to an actual active `propertyId`, `locationSlug`, or `vendorId` returned by TravelGo's internal backend — ungrounded IDs are stripped by the output validator.
2. Ask Me never states a stay is available for specific dates or quotes a confirmed final total without running a live availability/quote check, and never claims a booking is confirmed.
3. Verified TravelGo inventory cards and general AI planning suggestions carry distinct visual badges and disclaimers.
4. Broad queries trigger concise clarifying questions with tappable chips.
5. Zero Google Places API calls occur anywhere in the Ask Me retrieval or response pipeline.
