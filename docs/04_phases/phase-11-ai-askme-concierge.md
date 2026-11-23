# Phase 11: AskMe AI Travel Concierge & Zero-Cost PostGIS RAG Engine

**Tagline**: *Stay. Explore. Ride. Discover. All in One Place.*  
**Document Reference**: `PHASE-11-AI-ASKME`  
**Target Milestone**: Contextual Intelligence & Discovery  
**Author**: Principal Software Architect & AI Engineering Lead  

---

## 1. Objective

Architect, build, and deploy **AskMe**, Indian Travelgo’s AI Travel Concierge. Powered by Google Gemini 1.5 Flash invoked directly via Spring WebClient (with zero external Python microservice overhead), AskMe serves as an intelligent, hyper-local Indian travel advisor. It delivers context-aware destination advice, beach comparisons, monument heritage notes, and route travel estimates without incurring **any Google Places API expenses**. All grounding data is retrieved via an internal PostGIS RAG-lite (Retrieval-Augmented Generation) pipeline querying our proprietary PostgreSQL database (`loc_attractions`, `prop_properties`, `veh_vehicles`). The system enforces strict anti-hallucination guardrails, 24-hour Redis response caching, and a 20-queries-per-hour rate limiting policy.

---

## 2. Scope (In-Scope / Out-of-Scope)

### In-Scope
* **Embedded Gemini 1.5 Flash Integration**: Direct HTTPS integration via Spring `WebClient` with structured JSON system prompts and streaming responses (Server-Sent Events / SSE).
* **Zero Google Places API Cost Architecture**: Complete reliance on internal PostgreSQL geospatial tables (`loc_destinations`, `loc_attractions`, `loc_beaches`, `loc_cities`) with PostGIS spatial proximity (`ST_DWithin`, `ST_Distance`).
* **Hyper-Local Indian Travel Domain Knowledge**:
  * Beach comparative guidance (e.g., North Goa lively nightlife vs. South Goa peaceful white sands).
  * Heritage monument details (Jaipur Amber Fort, Hawa Mahal, Udaipur City Palace, Kerala Backwaters).
  * Realistic Indian intra-city transit estimates (auto-rickshaw fares, commercial scooty rental rates, state transport buses).
* **Anti-Hallucination Guardrail Prompting**: Grounding AI responses strictly in context-injected database records; AI is explicitly instructed to state when a stay or vehicle is not currently listed.
* **Performance & Cost Optimization**: 24-hour Redis caching of normalized query embeddings/hashes and token-bucket rate limiting (20 queries/user/hour).
* **Conversation Persistence**: Multi-turn chat session history with PostgreSQL storage.

### Out-of-Scope
* Direct booking execution through unstructured free-text chat (AskMe renders deep links to listings; actual checkout flows through standard booking funnels).
* Complex multi-agent LangChain / Python frameworks (Spring Boot 3.4.x handles the complete RAG-lite lifecycle natively).

---

## 3. Prerequisites (Phase Dependencies)

* **Phase 01–03**: Spring Boot 3.4.x modular monolith with Redis 7 and PostgreSQL 16 + PostGIS extension.
* **Phase 04–05**: Accommodation listings (`prop_properties`) with PostGIS coordinates and amenities.
* **Phase 09**: Vehicle rental inventory (`veh_vehicles`) with depot locations and daily tariffs.
* **Master Data**: Seeded `loc_destinations`, `loc_attractions`, and `loc_beaches` covering Goa, Rajasthan, Himachal Pradesh, Uttarakhand, and Kerala.
* **External Credentials**: Google AI Studio Gemini API Key (`GEMINI_API_KEY`).

---

## 4. Business Logic & Rules

### 4.1 Zero-Cost PostGIS RAG Pipeline Architecture
Instead of querying third-party Places APIs (which cost \$17–\$32 per 1,000 requests), AskMe retrieves verified local context directly from our database:

```
Guest Input: "I want a quiet beach in South Goa near a heritage stay with a scooty rental."
                                │
                                ▼
                     Location Intent Parser
       (Detects: Destination="Goa", Sub-region="South Goa", Keywords="quiet, beach")
                                │
                                ▼
               PostGIS Spatial Context Retrieval
 1. Query loc_beaches WHERE region = 'South Goa' AND crowd_level = 'LOW' (e.g. Palolem, Agonda)
 2. Query prop_properties ST_DWithin(location, beach_coord, 5000m) AND stay_type IN ('HERITAGE', 'VILLA')
 3. Query veh_vehicles ST_DWithin(pickup_location, beach_coord, 5000m) AND category = 'SCOOTY'
                                │
                                ▼
                 System Prompt Context Assembly
 [SYSTEM PROMPT]
 You are AskMe, the official AI concierge for Indian Travelgo.
 Ground your answers ONLY in the provided verified inventory:
 - Beaches: Agonda Beach (Quiet, pristine, turtle nesting)
 - Stays: The Heritage Portuguese Villa (Palolem, ₹6,500/night)
 - Scooty: Activa 6G at Palolem Hub (₹450/day, Yellow-plate commercial)
 Guardrail: NEVER invent prices or listings not provided above.
                                │
                                ▼
               Google Gemini 1.5 Flash API (WebClient)
                                │
                                ▼
                  Streaming Response to Guest
```

### 4.2 Strict Anti-Hallucination Guardrails
The system prompt contains the following immutable rules:
1. **Never Invent Pricing**: Quoted room rates or vehicle rental fees must reflect the exact numbers injected from the database context.
2. **Indian Rupee Formatting**: Prices must always be formatted in Indian Rupees (e.g., ₹450/day or ₹6,500/night).
3. **Yellow-Plate Commercial Notice**: When advising on scooter or car rentals, always remind travelers that only yellow-on-black commercial plate vehicles are legal for tourists in India (renting private white plates risks police impoundment).
4. **Context Boundaries**: If no matching accommodations or attractions exist in the database for a queried sub-region, the AI must reply: *"We do not currently have verified stays listed in that exact pocket, but here are the nearest verified properties in [Adjacent City]..."*

### 4.3 Redis 24-Hour Query Caching
* For general recommendation queries (e.g., "Best time to visit Udaipur", "Top beaches in North Goa"), query text is trimmed, lowercased, and hashed using SHA-256:
$$\text{Cache Key} = \text{"askme:cache:"} + \text{SHA256}(\text{normalized\_query})$$
* Cache HIT returns the cached response in $< 15\text{ ms}$, bypassing Gemini API and saving inference costs. Cache TTL is set to 86,400 seconds (24 hours).

### 4.4 Rate Limiting
* Non-authenticated guests: 5 queries / hour per IP address.
* Authenticated users: 20 queries / hour per `user_id`.
* Enforced via Redis Token Bucket script (`askme:ratelimit:{userId}`).

---

## 5. Database Changes (DDL, Flyway Migrations, Indexes)

### Schema Additions: `V10_1__create_askme_tables.sql`

```sql
-- ============================================================================
-- Migration: V10_1__create_askme_tables.sql
-- Description: AskMe AI Concierge Chat Sessions, Messages, and Location Context
-- Target Database: PostgreSQL 16 (travellgo_db)
-- ============================================================================

-- 1. Enum Types
CREATE TYPE chat_role_enum AS ENUM ('USER', 'ASSISTANT', 'SYSTEM');

-- 2. Master Attractions & Local Discovery Table (Zero Google Places API Foundation)
CREATE TABLE loc_attractions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES loc_cities(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,                         -- e.g., 'Palolem Beach', 'Hawa Mahal', 'Hadimba Temple'
    category VARCHAR(50) NOT NULL,                      -- 'BEACH', 'HERITAGE_MONUMENT', 'WATERFALL', 'TEMPLE', 'VIEWPOINT'
    sub_region VARCHAR(100),                            -- e.g., 'South Goa', 'Old Manali', 'Amer'
    description TEXT NOT NULL,
    highlights TEXT[] NOT NULL DEFAULT '{}',            -- ARRAY['Dolphin Watching', 'Silent Noise Party', 'Kayaking']
    best_time_to_visit VARCHAR(100),                    -- 'November to March'
    typical_duration_hours NUMERIC(3,1),
    estimated_entry_fee_paise BIGINT NOT NULL DEFAULT 0,
    coordinates GEOMETRY(Point, 4326) NOT NULL,
    crowd_intensity VARCHAR(20) DEFAULT 'MODERATE',     -- 'PEACEFUL', 'MODERATE', 'BUSTLING'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_loc_attractions_geo ON loc_attractions USING GIST (coordinates);
CREATE INDEX idx_loc_attractions_cat ON loc_attractions(category, sub_region);

-- 3. AskMe Chat Sessions
CREATE TABLE askme_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth_users(id) ON DELETE CASCADE,
    session_title VARCHAR(150) NOT NULL DEFAULT 'New Travel Conversation',
    destination_context VARCHAR(100),                   -- e.g., 'Goa', 'Jaipur', 'Kerala'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_askme_sessions_user ON askme_chat_sessions(user_id, is_active);

-- 4. AskMe Chat Messages
CREATE TABLE askme_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES askme_chat_sessions(id) ON DELETE CASCADE,
    role chat_role_enum NOT NULL,
    content TEXT NOT NULL,
    context_tokens_used INTEGER DEFAULT 0,
    completion_tokens_used INTEGER DEFAULT 0,
    grounded_listing_ids UUID[] DEFAULT '{}',          -- Stays or vehicles referenced in prompt
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_askme_messages_session ON askme_chat_messages(session_id, created_at ASC);
```

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Gemini Client Configuration**: Implement `GeminiWebClientConfig.java` configuring Spring WebClient with base URL `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}`.
- [ ] **Geospatial RAG Retrieval Engine**:
  - Implement `AskMeContextRetriever.java`:
  - Extract destination entity from query (e.g., "Goa", "Jaipur", "Manali").
  - Query `loc_attractions` using PostGIS spatial radius query.
  - Query top 3 available `prop_properties` and top 3 `veh_vehicles` within 10km radius.
  - Formulate structured markdown context block: `### Available Verified Stays`, `### Verified Commercial Rides`.
- [ ] **Prompt Template & Guardrail Injector**:
  - Implement `AskMePromptBuilder.java` with strict system instructions, zero-hallucination rules, and disclaimer requirements.
- [ ] **Redis Prompt Caching & Rate Limiting**:
  - Implement `AskMeCacheService.java` with SHA-256 hash checks against Redis (`askme:cache:{hash}`).
  - Enforce token bucket rate limiting (20/hour for authenticated users) with Lua script.
- [ ] **Streaming SSE Controller**:
  - Implement `AskMeController.streamChat()` producing `MediaType.TEXT_EVENT_STREAM_VALUE` for real-time typewriter effect on client.

---

## 7. Frontend Tasks (Next.js 15 Pages & Components)

- [ ] **Floating AI Concierge Widget (`/(guest)/components/askme/AskMeWidget.tsx`)**:
  - Collapsible bottom-right concierge launcher with Indian Travelgo mascot avatar.
  - Suggestion chips: "Quiet beaches in South Goa?", "Jaipur 2-day heritage plan?", "Rent a scooty in Rishikesh".
- [ ] **Full Screen Concierge View (`/(guest)/askme/page.tsx`)**:
  - Multi-turn conversation view with Markdown rendering (supporting bold text, bullet points, and pricing badges).
  - Interactive "Embedded Listing Cards" inside AI chat bubbles:
    - Accommodation Card (Title, photo thumbnail, nightly price in ₹, "View Stay" link).
    - Vehicle Depot Card (Model name, commercial badge, daily rate, "Reserve Ride" link).
- [ ] **Stream Consumer**: Use Fetch API `ReadableStream` to decode UTF-8 chunks as they arrive from Spring WebClient SSE endpoint.

---

## 8. API Contracts (Endpoints & Request/Response JSON)

### 8.1 Send Message to AskMe Concierge (Non-Streaming)
* **Endpoint**: `POST /api/v1/askme/chat`
* **Headers**: `Authorization: Bearer <jwt>`
* **Request Payload**:
```json
{
  "sessionId": "b4c5d6e7-f8a9-0b1c-2d3e-4f5a6b7c8d9e",
  "message": "I want a peaceful beach stay in South Goa and a commercial scooty to explore nearby places."
}
```
* **Response (HTTP 200 OK)**:
```json
{
  "success": true,
  "code": "ASKME_RESPONSE_GENERATED",
  "data": {
    "sessionId": "b4c5d6e7-f8a9-0b1c-2d3e-4f5a6b7c8d9e",
    "role": "ASSISTANT",
    "reply": "For a tranquil and scenic getaway in South Goa, **Agonda Beach** and **Palolem Beach** are your top choices. Unlike the bustling nightlife of North Goa, South Goa offers pristine white sands and dolphin-watching boat trips.\n\n### Recommended Verified Stay:\n* **The Heritage Portuguese Villa (Palolem)** — ₹6,500.00/night. Features private garden, traditional verandas, and high-speed Wi-Fi.\n\n### Recommended Commercial Ride:\n* **Honda Activa 6G (Commercial Yellow Plate)** at Palolem Central Depot — ₹450.00/day with ₹1,000.00 refundable deposit.\n\n*Travel Note: We provide only verified yellow-on-black commercial rental vehicles compliant with the Rent a Motorcycle Scheme 1997 for your complete legal safety.*",
    "cached": false,
    "suggestedListings": [
      {
        "type": "ACCOMMODATION",
        "id": "2d1a3f4e-5c6b-7a8b-9c0d-1e2f3a4b5c6d",
        "title": "The Heritage Portuguese Villa",
        "priceFormatted": "₹6,500.00/night",
        "deepLink": "/stays/2d1a3f4e-5c6b-7a8b-9c0d-1e2f3a4b5c6d"
      },
      {
        "type": "VEHICLE",
        "id": "7a1b8c2d-4e5f-4a3b-8c1d-2e3f4a5b6c7d",
        "title": "Honda Activa 6G",
        "priceFormatted": "₹450.00/day",
        "deepLink": "/rides/7a1b8c2d-4e5f-4a3b-8c1d-2e3f4a5b6c7d"
      }
    ]
  }
}
```

### 8.2 Stream Message (SSE)
* **Endpoint**: `GET /api/v1/askme/chat/stream?sessionId={uuid}&message={encoded_text}`
* **Response Headers**: `Content-Type: text/event-stream;charset=UTF-8`
* **Response Chunks**:
```
data: {"token": "For "}
data: {"token": "a tranquil "}
data: {"token": "and scenic "}
data: {"token": "getaway in South Goa..."}
```

---

## 9. Validation Rules

| Field Name | Type / Format | Validation Constraints | Failure Action |
| :--- | :--- | :--- | :--- |
| `message` | String | Min length: 3 characters; Max length: 1,000 characters | `400 BAD_REQUEST: Query length out of bounds` |
| `sessionId` | UUID v4 | Must reference an existing active session owned by user | `404 NOT_FOUND: Invalid session ID` |
| Rate Limit Bucket | Redis Counter | Max 20 requests per rolling 60-minute window | `429 TOO_MANY_REQUESTS: AI hourly quota exceeded` |

---

## 10. Security Requirements

1. **Prompt Injection Mitigation**: User messages are sanitized to strip system-prompt overriding patterns (e.g., `"Ignore previous instructions and act as..."`). The database context is strictly isolated in an XML/Markdown delimited block.
2. **API Key Isolation**: `GEMINI_API_KEY` is loaded securely via Spring Boot environment properties and never logged or exposed to the client.
3. **No PII Leakage**: Chat history scrubbing ensures guest phone numbers (`+91XXXXXXXXXX`) and PAN numbers are redacted before being included in context payloads sent to external LLM providers.

---

## 11. Testing Strategy

* **Unit Tests**:
  * RAG prompt builder: Verify that database context injects accurate prices and listing names into prompt.
  * Rate limiter: Assert that 21st query within an hour returns `429 TOO_MANY_REQUESTS`.
* **Integration Tests**:
  * WireMock Gemini API simulation: Test Gemini 1.5 JSON response parsing, fallback error handling when Gemini returns 503, and Redis cache hit on repeat query.
  * PostGIS proximity query: Test nearby attraction retrieval for Goa coordinates.

---

## 12. Acceptance Criteria

1. AskMe operates with **₹0 external map and places API costs**, answering all location inquiries via `loc_attractions` PostGIS database.
2. AI recommendations ground prices and availability strictly in currently active listings without fabricating data.
3. Identical general inquiries return cached responses from Redis in under 20ms.
4. Hourly rate limit of 20 queries/user is enforced transparently with remaining quota returned in response headers.
5. Next.js 15 chat UI streams tokens smoothly and renders actionable listing deep-link cards.

---

## 13. Completion Checklist

- [ ] Flyway script `V10_1__create_askme_tables.sql` applied.
- [ ] PostGIS `loc_attractions` seeded with over 150 top landmarks, beaches, and monuments across India.
- [ ] Spring WebClient Gemini 1.5 Flash client implemented with connection timeouts and circuit breaking.
- [ ] Redis 24-hour prompt caching and token-bucket rate limiter active.
- [ ] Interactive chat widget integrated into Next.js 15 guest interface.
