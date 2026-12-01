# Indian Travelgo — External Integration Requirements

**Document Status:** Architecture & API Handoff Baseline  
**Purpose:** Catalog every external dependency required for full production launch, its current configuration state, abstraction boundary, and strict business/legal guardrails.

> **Important:** Every external production integration below is currently an **Unconfigured Requirement**. Local development and CI must pass using deterministic mocks/stubs without live external credentials.

---

## 1. Integration Matrix

| Integration | Provider / Technology | Current Repo State | Config Required Before Live Use | Strict Guardrails |
|---|---|---|---|---|
| **Email OTP & Transactional Mail** | Amazon SES (SMTP / API) | `SesSmtpEmailOtpSender.java` implemented | Verified domain (`travellgo.in`), DKIM/SPF/DMARC, production SES exit from sandbox, SMTP creds | Never log OTP codes; mask recipient in API responses |
| **SMS OTP (India)** | 2Factor REST API (or MSG91 fallback) | `TwoFactorPhoneOtpSender.java` implemented | Live API key, **TRAI DLT Entity ID & approved OTP template ID** | `+91` E.164 normalization; strict Redis rate limits per IP and phone |
| **Object Storage & CDN** | AWS S3 + CloudFront (`ap-south-1`) | `S3ClientConfig.java` scaffolded | Bucket provisioning, CORS policy for presigned `PUT`, CloudFront OAC, lifecycle rules | Presigned URLs expire in `<= 5 min`; MIME & size validation; strip EXIF GPS from public photos |
| **Push Notifications** | Firebase Cloud Messaging (FCM) | Not yet implemented | Firebase project, `google-services.json`, `GoogleService-Info.plist`, server service account JSON | Non-authoritative delivery; app always fetches canonical state from backend on tap |
| **Payment Gateway (India)** | Razorpay (primary candidate; Cashfree/PayU alternative) | Interface boundary planned | Live Merchant ID, Key ID/Secret, Webhook Secret, UPI/Card/NetBanking enablement, settlement/payout compliance review | Paise-only (`BIGINT`); verify HMAC on raw webhook body; never treat client callback as final confirmation |
| **Maps (Mobile)** | Google Maps SDK (`react-native-maps`) | Not yet configured | Android & iOS restricted Google Maps SDK API keys (billing account attached, key restricted to app package/bundle ID + SHA-1) | **Display-only.** Strictly disable/prohibit Google Places Search, Autocomplete, Details, Geocoding, and Directions APIs |
| **Maps (Web)** | Leaflet + OSM-compatible Tile Provider | Not yet configured | Commercial tile provider selection (e.g., MapTiler / Stadia / self-hosted vector tiles), SLA, attribution string | Zero paid Google Places calls; all pins come from TravelGo backend |
| **Ask Me AI Provider** | LLM Adapter (Gemini Flash / OpenAI-compatible behind `AskMeProvider`) | Not yet implemented | Provider API key, monthly token budget cap, prompt safety filters | Must ground every stay/vendor/price in TravelGo DB lookups; never fabricate availability or bookings |

---

## 2. Failover & Graceful Degradation Rules

1. **AI Provider Outage (`Ask Me`):** Return deterministic curated destination + top-rated available stay cards from PostgreSQL with a friendly message (*"Our smart planner is temporarily busy — here are verified stays matching your dates"*).
2. **SMS OTP Delivery Delay:** Offer Email OTP fallback seamlessly in the auth bottom sheet if SMS delivery fails or times out.
3. **Map Tile Throttling / Offline:** Show a clean Warm Cream (`#F7F4EF`) placeholder card with list-view fallback and cached destination summary so users can always browse stays even if map tiles fail to load.
4. **Payment Webhook Latency:** Checkout confirmation screen polls `GET /api/v1/bookings/{id}` with exponential backoff for up to 30 seconds before displaying a calm *"Payment received by bank — confirming your booking shortly"* state with a booking reference check button in **Trips**.

---

## 3. Cross-References

- [System Overview](system-overview.md)
- [Security and Privacy](security-and-privacy.md)
- [Edge Cases & Failure Scenarios](../testing/edge-cases.md)
