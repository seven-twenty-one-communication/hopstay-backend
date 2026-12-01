# Screen Specification: Ask Me AI Travel Assistant (`/askme`)

**Cross-References:** [Web Overview](./web-overview.md) · [Navigation](./navigation.md) · [Destination Pages](./destination-pages.md) · [Search Results](./search-results.md) · [AskMe AI Architecture](../01_architecture/AI-ASKME-ARCHITECTURE.md)

---

## 1. Screen Purpose

Provide TravelGo's grounded, structured conversational travel concierge (`/askme`) on the web, pairing a natural-language chat workspace on the left with live **TravelGo-verified inventory cards, day-by-day itinerary timelines, and an internal-data Leaflet map** on the right—without ever fabricating prices, availability, ratings, or booking confirmations.

## 2. Target User

- Travellers planning multi-day Indian itineraries, comparing destinations (e.g., North vs South Goa, Jaipur + Udaipur), or asking constraint-based stay + local rental questions (*"Find heritage stays in Udaipur under ₹5,000/night near Lake Pichola with scooter rentals nearby"*).

## 3. Entry Points

- Mobile Bottom Tab 2 (`Ask Me`).
- Header `Ask Me` button/pill on Desktop & Tablet.
- Contextual prompt chips from `/` (`Try Ask Me`) and `/destinations/[slug]` (`Ask Me about Goa`).

## 4. Layout & Visual Hierarchy

### Desktop (`>=1280px`) — Split Chat + Grounded Workspace (`h-[calc(100vh-76px)]`)
- **Left Pane (`45%`, `#FFFFFF` chat canvas, independently scrollable):**
  - **Top Context Header:** Conversation title (e.g., `"Goa 4-Day Winter Trip"`), `New Chat` button, `History` drawer toggle, and subtle grounding badge: `Grounded in TravelGo Catalog`.
  - **Message Stream:**
    - User bubbles in Deep Navy (`#172B3A`) with `#FFFFFF` text.
    - Assistant structured blocks on Warm Cream (`#F7F4EF`) / White cards with `#E5E9E8` borders:
      1. Concise direct answer + explicit data-grounding label.
      2. **Clarifying Question Chips** when dates, budget, or party size are missing (e.g., `This Weekend`, `Next Month`, `Under ₹4,000/night`, `2 Adults`).
      3. **Structured Renderable Cards** inline: *Verified TravelGo Stays* (live record badge `#F36B45` / `#172B3A`), *Verified Local Rental Hubs*, and clearly separated **AI Planning Suggestions** (`Editorial / AI Suggestion — Verify timings locally`).
  - **Sticky Bottom Prompt Bar:** Multi-line composer + quick-attach trip context pill (`Goa · 2 Guests`) + `#F36B45` Send button.
- **Right Pane (`55%`, `#F7F4EF` Grounded Results & Map Canvas):**
  - Top Sub-tabs: `Grounded Picks (6)` · `Itinerary Plan` · `Map View` (or simultaneous upper Map + lower Card Deck on wide `>=1440px` screens).
  - **Verified Inventory Section:** Clickable canonical cards linking directly to `/stays/[slug]`, `/destinations/[slug]`, or local rental enquiry sheets—explicitly displaying `"From TravelGo Catalog · Check live dates before booking"`.
  - **AI Itinerary Suggestions Section:** Day-by-day curated route grouped by locality, visually tagged `"AI Suggestion (Non-bookable)"` with approximate straight-line distances from TravelGo's internal coordinates.
  - **Interactive Map:** Leaflet + OSM tiles plotting referenced verified stays & internal curated POIs (`zero Google Places Search`).

### Tablet (`768px–1279px`) & Mobile (`<768px`)
- Stacked single-pane chat with top segmented toggle: `Chat` | `Picks & Map (6)`.
- Clicking any inline summary chip in chat (e.g., `View 4 verified stays on map →`) slides open the `Picks & Map` view/drawer.

## 5. Components

- `AskMeChatThread`: Renders markdown-safe structured blocks (`text`, `clarifying_questions`, `verified_stays_carousel`, `verified_vendors_list`, `ai_itinerary_day`, `data_gap_notice`).
- `ClarifyingPromptChips`: One-tap chips (`2 Adults`, `₹3,000–₹6,000/night`, `18–21 Dec`) that append structured constraints to the conversation.
- `VerifiedInventoryCard`: Canonical TravelGo card (`4:3` thumbnail, verified badge, title, locality, `₹X,XXX/night` ONLY when returned by backend catalog, rating ONLY from backend reviews, `View Stay →` link to `/stays/[slug]`).
- `AiSuggestionCard`: Visually distinct Warm Cream card with `#E5E9E8` dashed/subtle border and `AI Travel Suggestion` tag (never displays invented INR prices or fake star ratings).
- `AskMeGroundedMap`: Synchronized Leaflet map highlighting pins referenced in the latest assistant turn.
- `ConversationHistoryDrawer`: Saved past conversations (user-deletable).

## 6. User Interactions

- Submitting an open-ended query like *"Plan a 3-day Udaipur trip"* triggers Ask Me to respond with helpful structure PLUS 2–3 clickable clarifying chips (`"When are you travelling?"`, `"What's your nightly budget in ₹?"`, `"Travelling with family, partner, or solo?"`).
- Clicking any `VerifiedInventoryCard` opens `/stays/[slug]` (carrying dates/guests if established in chat).
- Clicking `Save` heart on a grounded card saves directly to `/wishlist`.
- Clicking `New Chat` starts a clean context without losing previous conversation in History.
- Clicking `Delete` on a history thread permanently clears it (user privacy control).

## 7. Navigation Behaviour

- Every verified entity in Ask Me links to its canonical TravelGo route:
  - Stays → `/stays/[slug]?checkIn=...&checkOut=...&guests=...`
  - Destinations → `/destinations/[slug]`
  - Full search expansion → `/search?location=...`
- Ask Me **never executes bookings or payments inside chat**; booking always routes through `/stays/[slug]` → `/checkout/[holdId]` so Redlock holds and server-quoted taxes are enforced.

## 8. Data Required

- Structured AI Turn Payload (`messageId`, `narrative`, `clarifyingChips[]`, `verifiedStays[]`, `verifiedRentals[]`, `curatedPois[]`, `aiItineraryDays[]`, `limitationsNotice`).
- Grounded stay records (`propertyId`, `slug`, `title`, `city`, `quotedOrBaseRatePaise`, `rateType: "BASE_RATE" | "DATE_QUOTED"`, `ratingAvg`, `reviewCount`, `lat`, `lng`).
- Illustrative Ask Me turn example *(Illustrative)*:
  - Query: *"3 nights in Jaipur for 2 guests under ₹4,000/night"*
  - Clarifying chips: `Pick dates`, `Heritage Haveli`, `Near Pink City`
  - Verified Stays returned from DB: *Banjara Courtyard Homestay, Jaipur* (`₹2,650/night base rate · ★ 4.83`), *Johari Heritage Inn* (`₹3,450/night base rate · ★ 4.76`).
  - AI Suggestion: *"Day 1 Morning: Amber Fort & Panna Meena ka Kund (~11 km straight-line from Old City). Opening hours and entry tickets should be checked locally."*

## 9. Proposed API Dependencies

- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/askme/conversations/{id}/messages` — accepts user prompt + optional structured constraints (`city`, `checkIn`, `checkOut`, `guests`, `budgetPaise`), returns grounded structured response (or SSE stream).
- **Proposed API Contract (Not Yet Implemented):** `GET /api/v1/askme/conversations` & `DELETE /api/v1/askme/conversations/{id}` — history management for authenticated users.
- **Proposed API Contract (Not Yet Implemented):** `POST /api/v1/askme/feedback` — thumbs up/down + accuracy flag.

## 10. Loading State

- Assistant turn renders a calm 3-step grounded progress state (`"Searching TravelGo stays & curated places..."` → `"Building your itinerary..."`) with Soft Grey (`#E5E9E8`) skeleton cards in the right pane.
- Input prevents duplicate accidental double-submission while a turn is streaming.

## 11. Empty State

- **Fresh `/askme` session:** Clean welcome screen in Deep Navy (`#172B3A`) & Warm Cream (`#F7F4EF`) with 4 India-focused starter prompts *(Illustrative)*:
  1. `"4-day North & South Goa stay + scooter plan under ₹4,500/night"`
  2. `"Heritage stays in Udaipur for a couple weekend"`
  3. `"Quiet workation cabins in Manali with Wi-Fi"`
  4. `"Weekend trip around Indore & Mandu"`

## 12. Error State

- **AI Vendor / Timeout Error:** `"Ask Me is taking a moment to respond. Meanwhile, explore verified stays directly."` + `Retry` button + direct CTA `Browse Search Results` (`/search`).
- **No Matching Internal Inventory:** Explicit honest message: `"We don't have verified TravelGo stays matching under ₹1,000/night in Udaipur for those dates yet. Here are the closest verified options starting at ₹2,200/night, or browse our Udaipur destination guide."` (Never invents cheap fake hotels.)

## 13. Success State

- Clear visual separation between **Verified TravelGo Listings** (white card, `#F36B45` price/link, canonical DB ID) and **AI Travel Suggestions** (cream card, explicit `AI Suggestion` label).

## 14. Validation Rules

- Prompt input: `2`–`1000` characters, trimmed, rate-limited per session/IP to protect AI cost budgets.
- Backend guardrail parser rejects/strips any ungrounded price/availability/booking-confirmation claims before rendering; UI never renders a `Book Confirmed` badge from chat text.
- Unauthenticated visitors can try limited starter turns (`e.g. 3 turns/session` proposed) before lightweight OTP sign-in prompt to save history.

## 15. Accessibility

- Chat message list uses `role="log"` and `aria-live="polite"` for new assistant replies.
- Clarifying prompt chips are native `<button>` elements inside a labelled group.
- Tab switcher (`Chat` / `Picks & Map`) on mobile/tablet follows standard ARIA `tablist` keyboard pattern.

## 16. Responsive Behaviour

- **Desktop (`>=1280px`):** 45/55 side-by-side split (Chat left, Grounded Cards + Map right). No footer.
- **Tablet (`768px–1279px`):** Segmented toggle between Chat and Picks/Map, or 50/50 split on landscape `>=1024px`.
- **Mobile Web (`<768px`):** Full-height Chat with sticky top toggle (`Chat` | `Picks & Map`), composer docked cleanly above the 5-tab Mobile Bottom Navigation (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).

## 17. Acceptance Criteria

- [ ] Ask Me never displays invented prices, ratings, live availability, or booking confirmations not backed by TravelGo DB records.
- [ ] Verified TravelGo inventory cards are visually distinct from AI itinerary suggestions and link directly to canonical `/stays/[slug]` or `/destinations/[slug]` pages.
- [ ] Ambiguous queries trigger clarifying question chips (dates, budget, guests) before narrowing recommendations.
- [ ] Zero Google Places API calls; map renders backend-returned internal coordinates only.
- [ ] Mobile viewport preserves the exact 5-tab bottom nav with `Ask Me` highlighted at position 2.
