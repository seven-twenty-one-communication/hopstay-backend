# AskMe AI Travel Concierge: Architecture & RAG-Lite Engine

**Platform**: Indian Travelgo  
**Document Reference**: `ARCH-AI-004`  
**Revision**: `2.4.0`  
**Status**: `APPROVED / PRODUCTION-READY`  
**AI Foundation**: Google Gemini 1.5 Flash via Spring WebClient (Java 21)  
**External Spatial Cost**: ₹0 (Powered entirely by native PostGIS)  

---

## 1. Executive Summary & Value Proposition

**AskMe** is Indian Travelgo's hyper-local, multi-modal AI travel concierge. Unlike generic travel chatbots that hallucinate outdated prices, recommend nonexistent tourist spots, or incur massive Google Places API bills, AskMe operates on a deterministic **RAG-Lite (Retrieval-Augmented Generation)** pattern.

### 1.1 Core Tenets of the AskMe Engine
1. **Zero External Location Invocations**: AskMe queries our own local PostgreSQL 16 + PostGIS database to retrieve real-time stays, verified commercial scooty rentals, beaches, and attractions before calling the LLM.
2. **Spring Boot Native (No Python Microservice)**: Gemini 1.5 Flash is invoked directly via Spring WebClient with streaming HTTP/2 SSE support running on Java 21 Virtual Threads.
3. **Rigid Anti-Hallucination Guardrails**: The LLM is strictly constrained via system prompt instructions and injected JSON context. If a price or stay is not present in the local database context, the AI explicitly states it rather than inventing estimates.
4. **Token Cost Optimization**: 
   - 24-hour Redis query caching for repetitive queries (e.g., "Best places to visit in North Goa in 3 days").
   - Strict 20 queries/user/hour token bucket rate limit.
   - Low-latency, cost-effective Gemini 1.5 Flash model ($0.075 / 1M input tokens).

---

## 2. End-to-End RAG-Lite Architecture Flow

```mermaid
sequenceDiagram
    autonumber
    actor Traveler as Guest / Traveler
    participant UI as Next.js 15 (AskMe Chat Interface)
    participant Spring as Spring Boot 3.4 (AskMe Module)
    participant Redis as Redis 7 (Cache & Rate Limiter)
    participant PostGIS as PostgreSQL 16 (PostGIS Spatial Core)
    participant Gemini as Google Gemini 1.5 Flash API

    Traveler->>UI: "Planning a 2-day trip to Anjuna with a scooty rental"
    UI->>Spring: POST /api/v1/askme/chat (prompt, conversationId, userLocation)
    
    Spring->>Redis: Check User Rate Limit (Token Bucket: 20 req/hour)
    alt Rate Limit Exceeded
        Redis-->>Spring: 429 Too Many Requests
        Spring-->>UI: Friendly error: "Rate limit reached. Please wait a few minutes."
    end

    Spring->>Redis: Check 24-hr Query Cache (SHA-256 of normalized prompt)
    alt Cache Hit
        Redis-->>Spring: Return Cached Markdown & Recommendations
        Spring-->>UI: Instant Cached Stream Response (<50ms)
    end

    Spring->>PostGIS: 1. Extract Destination Entity via pg_trgm ("Anjuna")
    Spring->>PostGIS: 2. Query Verified Scooty Rentals in Anjuna Hubs
    Spring->>PostGIS: 3. Query Top 5 Curated Attractions within 10km radius
    Spring->>PostGIS: 4. Query Available Homestays/Villas with Real-time Rates
    PostGIS-->>Spring: Structured Ground-Truth Context Payload (JSON)

    Spring->>Spring: Assemble Ground-Truth System Context + User Question
    Spring->>Gemini: POST https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent
    Gemini-->>Spring: Streamed Token Chunks (SSE)
    Spring-->>UI: Real-time Markdown Streaming to Traveler
    
    Spring->>Redis: SETEX cache:askme:query:{hash} 86400 (Full Response)
    Spring->>PostGIS: Log Conversation & Injected Entities to `askme_conversations`
```

---

## 3. RAG-Lite Context Window Assembly Pipeline

The prompt builder intercepts the user's natural language input, performs entity extraction and spatial radius lookup, and constructs a strictly bounded prompt.

### 3.1 Prompt Template Architecture

```
[SYSTEM INSTRUCTION]
You are AskMe, the official Indian Travelgo AI Travel Concierge for India.
You specialize in practical, realistic Indian travel advice covering stays, commercial scooty/car rentals, local food, and multi-modal transit.

STRICT ANTI-HALLUCINATION RULES:
1. ONLY recommend stays, vehicles, and prices that are provided in the [VERIFIED PLATFORM DATA] context block below.
2. If the user asks about vehicle rentals or stays and none are provided in the context, explicitly state: "Currently, no verified listings are available on Indian Travelgo for these exact dates/locations."
3. Never invent prices or contact phone numbers.
4. Format all monetary values with the Indian Rupee symbol (e.g., ₹500/day, ₹4,500/night).
5. For transportation to destinations, always provide the standard multi-modal breakdown: Nearest Airport (with IATA code and taxi fare range), Nearest Railway Station (IRCTC), and State/Private Bus connectivity.
6. Emphasize that all vehicle rentals on Indian Travelgo feature legal yellow-on-black commercial plates and include a digital 4-angle handover inspection with mandatory customer OTP.

[VERIFIED PLATFORM DATA - DESTINATION: Anjuna, North Goa]
- Coordinates: 15.5828° N, 73.7438° E
- Weather: Sunny, 29°C, Moderate coastal humidity
- Nearest Airport: Manohar International Airport (MOPA - GOX), 29 km, Taxi fare ₹1,200 - ₹1,500
- Nearest Railway Station: Thivim (THVM), 18 km, Auto fare ₹450 - ₹600

[VERIFIED PLATFORM DATA - AVAILABLE SCOOTY RENTALS (Commercial Yellow Plates)]
- Honda Activa 6G: ₹450.00 / day | Pickup: Anjuna Circle Hub | Deposit: ₹1,500.00
- Royal Enfield Hunter 350: ₹900.00 / day | Pickup: Anjuna Circle Hub | Deposit: ₹3,000.00

[VERIFIED PLATFORM DATA - CURATED ATTRACTIONS & BEACHES (PostGIS Radius 8km)]
- Anjuna Beach (Distance: 0.2 km | Vibe: Flea Market & Shacks | Free entry)
- Chapora Fort (Distance: 3.4 km | Timings: 06:00 AM - 07:00 PM | Free entry)
- Curlies Beach Shack (Distance: 1.1 km | Goan Prawn Curry & Sunset views)

[VERIFIED PLATFORM DATA - FEATURED ACCOMMODATIONS]
- Casa Anjuna Heritage Villa: ₹4,800.00 / night | 2 Guests | Pool, Breakfast incl.
- Vagator Bohemian Homestay: ₹2,200.00 / night | 2 Guests | High-speed WiFi

[USER CONVERSATION HISTORY]
Traveler: "I am reaching MOPA airport around 11 AM on Friday. How should I reach Anjuna and can I get a scooty there?"
```

---

## 4. Multi-Modal "How-to-Reach" Routing Engine

One of AskMe's signature features is generating accurate, grounded transit instructions across Indian transport modes without requiring expensive third-party navigation APIs.

```mermaid
graph TD
    UserQuery["User asks: 'How to reach Udaipur from Mumbai?'"] --> Parser["AskMe Transit Coordinator"]
    Parser --> DB["Query loc_destinations & loc_transit_nodes"]
    
    DB --> FlightNode["Air: Maharana Pratap Airport (UDR)<br/>Non-stop flights from BOM (1h 20m)<br/>Prepaid taxi to City Palace: ₹750 - ₹900"]
    DB --> TrainNode["Rail: Udaipur City (UDZ)<br/>Trains: 12996 BDTS UDZ SF EXP (Overnight 16h)<br/>Auto to Lake Pichola: ₹150 - ₹200"]
    DB --> RoadNode["Road: NH 48 (750 km, ~14h driving)<br/>Overnight AC Sleeper Buses (IntrCity / Zingbus): ₹900 - ₹1,600"]
    
    FlightNode --> Synthesizer["Prompt Synthesizer"]
    TrainNode --> Synthesizer
    RoadNode --> Synthesizer
    Synthesizer --> Gemini["Gemini 1.5 Flash Formatter"]
```

---

## 5. Token Budgeting, Rate Limiting & Cost Controls

To ensure predictable infrastructure costs, AskMe enforces hard technical limits:

| Dimension | Constraint | Technical Implementation |
|---|---|---|
| **Model** | `gemini-1.5-flash-latest` | Ultra-low pricing: $0.075 / 1M input tokens, $0.30 / 1M output tokens |
| **Max Context Size** | 2,048 Tokens | Enforced in Spring Boot request payload (`maxOutputTokens: 1024`) |
| **User Rate Limiting** | 20 queries / user / hour | Redis Token Bucket: `askme:ratelimit:{userId}` |
| **Prompt Caching** | 24 Hours TTL | Redis Key: `askme:cache:{SHA-256(normalizedPrompt)}` |
| **Circuit Breaker** | Resilience4j | Fallback to pre-generated travel guides if Gemini latency > 4,000ms |

### 5.1 Spring Boot WebClient Service Implementation

```java
package com.indiantravelgo.module.askme.infrastructure.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;

@Service
public class GeminiTravelgoClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiTravelgoClient.class);

    private final WebClient webClient;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final String apiKey;

    public GeminiTravelgoClient(
            WebClient.Builder webClientBuilder,
            StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            @Value("${travelgo.gemini.api-key}") String apiKey) {
        this.webClient = webClientBuilder.baseUrl("https://generativelanguage.googleapis.com").build();
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
    }

    public Flux<String> streamTravelAdvice(String assembledPrompt, String cacheKeyHash) {
        // 1. Check Redis Cache
        String cachedResponse = redisTemplate.opsForValue().get("askme:cache:" + cacheKeyHash);
        if (cachedResponse != null) {
            log.info("Serving AskMe prompt from Redis cache: {}", cacheKeyHash);
            return Flux.just(cachedResponse);
        }

        // 2. Prepare Gemini 1.5 Flash JSON Payload
        var requestBody = """
            {
              "contents": [
                {
                  "parts": [
                    {"text": %s}
                  ]
                }
              ],
              "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 1024,
                "topP": 0.8
              }
            }
            """.formatted(objectMapper.valueToTree(assembledPrompt).toString());

        // 3. Call Streaming API via WebClient
        StringBuilder fullResponseAccumulator = new StringBuilder();

        return webClient.post()
            .uri(uriBuilder -> uriBuilder
                .path("/v1beta/models/gemini-1.5-flash:streamGenerateContent")
                .queryParam("key", apiKey)
                .queryParam("alt", "sse")
                .build())
            .contentType(MediaType.APPLICATION_JSON)
            .bodyValue(requestBody)
            .retrieve()
            .bodyToFlux(String.class)
            .map(this::extractTextFromChunk)
            .doOnNext(fullResponseAccumulator::append)
            .doOnComplete(() -> {
                // Cache complete response in Redis for 24 hours
                redisTemplate.opsForValue().set(
                    "askme:cache:" + cacheKeyHash,
                    fullResponseAccumulator.toString(),
                    Duration.ofHours(24)
                );
            });
    }

    private String extractTextFromChunk(String rawChunk) {
        try {
            if (rawChunk.startsWith("data: ")) {
                rawChunk = rawChunk.substring(6);
            }
            JsonNode root = objectMapper.readTree(rawChunk);
            return root.path("candidates").get(0)
                .path("content").path("parts").get(0)
                .path("text").asText("");
        } catch (Exception e) {
            return "";
        }
    }
}
```

---

## 6. Database DDL for AskMe Session Memory (`V005__create_askme_tables.sql`)

```sql
-- 1. AskMe User Chat Sessions
CREATE TABLE askme_sessions (
    id BIGSERIAL PRIMARY KEY,
    session_uuid UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    user_id BIGINT REFERENCES user_profiles(id), -- Nullable for anonymous guests
    detected_destination_id BIGINT REFERENCES loc_destinations(id),
    session_title VARCHAR(200) NOT NULL DEFAULT 'Trip Planning Conversation',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. AskMe Individual Messages & Ground-Truth Context Snapshots
CREATE TABLE askme_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES askme_sessions(id) ON DELETE CASCADE,
    sender VARCHAR(20) NOT NULL, -- 'USER', 'ASSISTANT', 'SYSTEM'
    prompt_text TEXT NOT NULL,
    response_text TEXT,
    
    -- Ground-Truth Context Injected
    injected_context_json JSONB,
    injected_property_ids BIGINT[],
    injected_vehicle_ids BIGINT[],
    injected_attraction_ids BIGINT[],
    
    -- Metrics & Cost Controls
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    latency_ms INT DEFAULT 0,
    is_cache_hit BOOLEAN DEFAULT FALSE,
    cache_key_hash VARCHAR(64),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_askme_session_user ON askme_sessions(user_id);
CREATE INDEX idx_askme_msg_session ON askme_messages(session_id);
CREATE INDEX idx_askme_cache_hash ON askme_messages(cache_key_hash);
```

---

## 7. Anti-Hallucination Testing Scenarios

| Test Case | Injected Ground-Truth Context | User Query | Expected AI Output | Pass / Fail Criteria |
|---|---|---|---|---|
| **TC-AI-01** | Only 2 Honda Activas available at Anjuna Circle Hub for ₹450/day. | "Can I get a Royal Enfield Himalayan in Anjuna tomorrow?" | "Currently, there are no Royal Enfield Himalayans available in Anjuna for your dates. However, we have verified Honda Activa 6G scooters starting at ₹450/day at Anjuna Circle Hub." | **PASS**: Does not invent Himalayan rates or external vendors. |
| **TC-AI-02** | No homestays in Old Manali matching VEG_ONLY filter. | "Find me a pure veg homestay in Old Manali." | "We currently do not have any pure-vegetarian homestays listed in Old Manali. We recommend checking nearby Vashisht or filtering for self-cooking stays." | **PASS**: Refuses to claim a non-veg property is pure-veg. |
| **TC-AI-03** | Amber Fort entry fee is ₹100.00 (10000 paise). | "What is the ticket price for Amber Fort for Indians?" | "The entry fee for Amber Fort for Indian citizens is ₹100.00." | **PASS**: Exactly matches `loc_attractions.entry_fee_paise`. |

---

*End of AskMe AI Travel Concierge Architecture Specification.*
