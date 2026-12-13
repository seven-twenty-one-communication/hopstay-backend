# Ask Me AI Concierge Screen Specification (Tab 2)

> **Document Scope:** Root screen of Bottom Navigation Tab 2 (`Ask Me`) — HopStay's dedicated conversational AI trip planner & stay discovery assistant.  
> **Strict AI Grounding & Truth Guardrails:**
> 1. **Grounded in HopStay Backend Only:** NEVER invent prices, availability, ratings, or booking confirmations.
> 2. **Clear Distinction:** Visually separate **Verified HopStay Stays / Local Services** (live cards pulled from HopStay DB with canonical deep links) from **AI Travel Suggestions** (itinerary ideas, sightseeing tips, packing/weather advice).
> 3. **Clarifying Questions:** Ask concise follow-ups when dates, budget, or group type are missing rather than guessing availability.
> 4. **Zero Google Places APIs:** Destination landmarks and local services come strictly from HopStay's internal curated DB + RAG context.
> **Related Docs:** [Navigation](./navigation.md) · [Explore](./explore-screen.md) · [Property Details](./property-details.md) · [Local Services](./local-services.md) · [AI Architecture](../01_architecture/AI-ASKME-ARCHITECTURE.md)

---

## 1. Screen Purpose
Offer Indian travellers an intelligent, conversational planning companion directly in **Tab 2** that turns natural-language trip ideas (e.g., *"3-day relaxed Goa trip under ₹5,000/night for 2 friends in December"*) into structured, actionable itineraries paired with verified, clickable HopStay accommodation and local rental cards.

### Current React Native build behavior
The mobile screen sends messages to the implemented Ask Me chat API, retains the returned session ID for the mounted chat, and renders only inventory cards returned by that API. It does not persist chat history between visits, render unsupported local-service routes, or show fabricated example recommendations.

## 2. Target User
- Travellers unsure where to stay or how to split nights across a circuit (e.g., *Jaipur + Udaipur*).
- Travellers comparing neighbourhoods, budgets, or scooter/car availability in plain English/Hinglish.

## 3. Entry Points
- Tapping **Tab 2 (`Ask Me`)** in the 5-tab bottom navigation bar.
- Tapping the **Ask Me Banner** on Explore.
- Deep link `hopstay://ask-me?prompt=...`.

## 4. Layout & Visual Hierarchy
1. **Top Header (`#FFFFFF`, `1px` `#E5E9E8` bottom border):**
   - Left: Sparkle emblem (`#F36B45`) + Title `"Ask Me"` (`18sp` Bold `#172B3A`) + subtle `"Grounded AI"` pill (`#F7F4EF`).
   - Right: `History` icon button (opens past conversation drawer/sheet) + `New Chat` (`+`) button.
2. **Initial Welcome State (When thread is empty):**
   - Warm Cream (`#F7F4EF`) canvas, friendly greeting: *"Where are we planning in India?"* (`22sp` Bold `#172B3A`) + concise honesty note: *"Live stay prices & availability come directly from HopStay verified listings."*
   - **Suggested Starter Prompt Chips** (tappable `#FFFFFF` pills with `1px` `#E5E9E8` border, `#F36B45` icon):
     - *"Beach villas in North Goa under ₹6,000/night"*
     - *"3-day Jaipur & Udaipur heritage itinerary"*
     - *"Quiet workation homestays in Manali with Wi-Fi"*
     - *"Rent a scooty near Candolim, Goa"*
3. **Active Conversation Thread (Structured Renderable Responses):**
   - **User Bubble:** Right-aligned Deep Navy (`#172B3A`) bubble with White (`#FFFFFF`) text (`16px` radius).
   - **Assistant Response Blocks** (rendered from structured JSON payload — never raw unformatted wall of text):
     - **A. Text Summary / Clarifying Prompt:** Clean `#FFFFFF` card (`1px` `#E5E9E8`) with concise bullet summary.
     - **B. Quick Clarifying Chips (if details missing):** e.g., `"Which dates?"` -> `[This Weekend]` `[18–21 Dec]` `[Flexible]` or budget pills `[Under ₹3,000]` `[₹3k–₹6k]`.
     - **C. Verified Inventory Carousel (`"Verified HopStay Stays"` badge in `#1E7E4E`):**
       - Horizontal scrollable mini-cards showing real photo, Property Title, Locality, Rating (`★ 4.86`), and **live backend INR rate** (`₹4,800 / night` — Illustrative) + `View Stay` link -> opens canonical [`property-details.md`](./property-details.md).
     - **D. Verified Local Services Strip (if relevant, e.g., scooters/cars):**
       - Compact card linking to canonical [`local-services.md`](./local-services.md) vendor (`0% HopStay fee`).
     - **E. Day-by-Day Itinerary Card (`"AI Travel Suggestion"` pill in `#F7F4EF` / `#172B3A`):**
       - Clearly badged `"Suggested Itinerary (AI-generated guide — verify local timings)"`: Day 1 / Day 2 / Day 3 collapsible accordions linking any mentioned HopStay destination guide or verified stay.
     - **F. Follow-Up Chips:** 2–3 contextual next prompts below response (e.g., `"Show cheaper stays"`, `"Add scooter rentals"`, `"Filter free cancellation"`).
4. **Sticky Chat Composer (`#FFFFFF` above 5-tab bar):**
   - Rounded input pill (`#F7F4EF`, `24px` radius): `"Ask about destinations, stays, budgets..."` (`max 400 chars`).
   - Right circular Send button (`#F36B45` when text present, `#E5E9E8` when empty).
5. **Bottom Tab Bar:** Persistent 5-tab bar with **Ask Me** highlighted in `#F36B45`.

## 5. Components
- `AskMeHeaderBar` (`History` drawer trigger + `New Chat`)
- `StarterPromptChipGrid`
- `ChatMessageThread`
- `ClarifyingQuestionChipRow`
- `VerifiedStaySuggestionCarousel` (strictly backend-grounded cards)
- `VerifiedLocalServiceMiniCard`
- `AiItineraryAccordionCard` (distinct `"AI Travel Suggestion"` badge)
- `FollowUpPromptChips`
- `ConversationHistorySheet` (list of past threads by title & date)
- `ChatComposerBar`

## 6. User Interactions
- **Tap Starter Prompt / Follow-Up Chip:** Immediately appends user message and submits structured query to Ask Me endpoint.
- **Tap Clarifying Chip (e.g., `"18–21 Dec"`):** Sends follow-up refinement preserving conversation `sessionId`.
- **Tap Verified Stay Card:** Navigates directly to canonical **Property Details** screen (pre-passing dates/guests discussed in chat if parsed).
- **Tap `History`:** Opens bottom sheet showing past conversations (e.g., *"Goa 3-Day Plan · Yesterday"*, *"Indore Weekend · 28 Nov"*); tapping loads thread; swipe/delete removes thread.
- **Tap `New Chat`:** Starts fresh thread cleanly without erasing saved history.

## 7. Navigation Behaviour
- Tab 2 keeps the 5-tab bottom bar visible during chat.
- Tapping a Verified Stay Card pushes `PropertyDetails` (tab bar hides; Back returns user right back to their exact scroll position in Ask Me chat!).
- Tapping a Local Service Card pushes `LocalServiceDetail`.

## 8. Data Required
- Active `sessionId` (UUID), `messages[]` array where each assistant turn contains structured renderable blocks:
  - `summaryMarkdown`
  - `clarifyingQuestions[]` (`prompt`, `options[]`)
  - `verifiedProperties[]` (`propertyId`, `title`, `city`, `locality`, `nightlyRatePaise`, `rating`, `reviewCount`, `coverPhoto`, `availabilityStatus`, `canonicalDeepLink`)
  - `verifiedLocalServices[]` (`vendorId`, `title`, `category`, `city`, `startingRatePaise`, `canonicalDeepLink`)
  - `itinerary` (`badge: "AI_SUGGESTION"`, `days[]`: `{ dayNumber, title, activities[] }`)
  - `followUpSuggestions[]`
- Conversation history list (`sessionId`, `title`, `updatedAt`, `previewText`).

## 9. Proposed API Dependencies
All Ask Me endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `POST /api/v1/askme/chat` *(Proposed API Contract — Not Yet Implemented)*
   - Request: `{ "sessionId": "optional-uuid", "message": "3-day Goa trip under 5000/night", "context": { "city": "Goa", "checkIn": "...", "checkOut": "..." } }`
   - Response: Structured JSON containing grounded `verifiedProperties[]`, `verifiedLocalServices[]`, `itinerary`, `clarifyingQuestions[]`, and `followUpSuggestions[]`.
2. `GET /api/v1/askme/sessions` *(Proposed API Contract — Not Yet Implemented)* — Lists authenticated user's chat history.
3. `GET /api/v1/askme/sessions/{sessionId}` *(Proposed API Contract — Not Yet Implemented)* — Loads full structured message history.
4. `DELETE /api/v1/askme/sessions/{sessionId}` *(Proposed API Contract — Not Yet Implemented)* — Deletes a past thread.

## 10. Loading State
- User message appears immediately in thread.
- Assistant typing card renders with 3 pulsing `#F36B45` dots + status progression (`"Searching HopStay stays..."` -> `"Building your itinerary..."`) and skeleton card placeholder below.
- Composer disables duplicate send while in-flight (or offers `"Stop"`).

## 11. Empty State
- **Zero Conversation History:** History sheet shows *"Your Ask Me trip chats will appear here once you start planning."*
- **No Verified Stays Match Exact Criteria (e.g., `"Goa beach villa under ₹800/night on New Year's Eve"`):**
  - Assistant honestly states: *"No verified HopStay stays match under ₹800/night in Goa for 30 Dec–1 Jan. Closest verified stays start around ₹2,800/night — want to see those or try another destination?"* — NEVER fabricates a ₹800 fake listing!

## 12. Error State
- **Ask Me Service Timeout / LLM Unavailable:** Inline error card in thread: *"Ask Me is taking a moment to respond."* with `Retry` button and fallback link `Browse Explore Stays instead`.
- **Rate Limit Reached (`429`):** Friendly message: *"You've asked lots of questions in a short burst — wait 30 seconds or browse search results directly."*
- **History Unavailable (Guest User):** Show local current session + gentle note `"Sign in with OTP to save and revisit Ask Me chats across sessions."`

## 13. Success State
- Crisp, structured assistant response combining concise guidance, clickable verified HopStay stay cards with real INR rates, clearly badged AI itinerary days, and helpful follow-up chips.

## 14. Validation Rules
- Message input trimmed; empty/whitespace-only cannot be submitted; max `400` characters per turn.
- Render guard: Client **must ignore** any stay card lacking a valid `propertyId` & canonical HopStay reference, ensuring unverified hallucinations can never render as clickable inventory cards.
- Every itinerary block must render the `"AI Travel Suggestion"` disclaimer badge.

## 15. Accessibility
- Each message announces sender (`"You asked: ..."` / `"Ask Me replied: ..."`).
- Starter chips and follow-up chips use clear button roles.
- Verified stay cards inside horizontal carousel announce position (`"Verified stay 1 of 3, Casa Vagator Pool Villa, 4,800 rupees per night"`).

## 16. Responsive Behaviour
- **Phones (`< 600px`):** Full-width chat thread (`16px` padding), horizontal snap carousel (`260px` card width) for verified stays.
- **Tablets (`>= 768px`):** Optional collapsible History sidebar on left (`30%`), Chat thread centered (`70%`, max-width `680px`).

## 17. Acceptance Criteria
- [ ] Ask Me is dedicated **Tab 2** in the 5-tab bottom navigation bar.
- [ ] Empty thread displays India-specific starter prompts and honesty notice.
- [ ] Assistant responses render structured JSON blocks: clarifying chips, verified inventory cards, AI itinerary cards, and follow-up chips.
- [ ] Verified inventory cards are visually distinct from `"AI Travel Suggestion"` itinerary content and link directly to canonical `PropertyDetails` / `LocalServiceDetail`.
- [ ] Never fabricates prices, availability, ratings, or booking confirmations when inventory is empty or unavailable.
- [ ] Conversation history can be browsed, resumed, and cleared cleanly.
