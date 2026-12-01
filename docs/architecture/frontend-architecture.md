# Indian Travelgo — Shared Frontend Architecture

**Document Status:** Architecture & API Handoff Baseline  
**Applies To:** `apps/mobile` (React Native + Expo) and `apps/web` (Next.js App Router)  
**Shared Package:** `packages/design-tokens`

---

## 1. Monorepo & Shared Frontend Strategy

Indian Travelgo maintains a **two-app, shared-contract** TypeScript monorepo (`apps/mobile`, `apps/web`, `packages/design-tokens`). While web and mobile intentionally use platform-native UI primitives (`react-native` components vs. semantic HTML + Tailwind CSS) to preserve native feel and performance, they share:
1. **Design Tokens (`@travellgo/design-tokens`):** Colour palette, spacing scale, border radii, typography scale, and elevation shadows.
2. **Domain TypeScript Types & API Client Contracts (Planned `packages/api-client`):** Shared DTO interfaces, Zod response validators, currency formatting (`paise -> ₹X,XXX`), and date/guest query serialization.
3. **Business Rules:** Zero client-side price math authority, backend-confirmed booking truth, and identical 18-domain REST endpoints.

---

## 2. Design Token Alignment (`packages/design-tokens`)

> **Open Alignment Task:** Current `packages/design-tokens/src/index.ts` defines legacy hex codes (`#BC654A` terracotta, `#19382F` ink, `#F7F5F0` paper). Before UI component implementation begins, tokens must be aligned to the **Approved TravelGo Colour Palette**:

| Semantic Token | Approved Hex | Usage |
|---|---|---|
| `colors.primary` (Primary Orange) | `#F36B45` | Primary buttons, active bottom tab, search trigger, verified badges |
| `colors.navy` (Deep Navy) | `#172B3A` | Primary text, headings, top app bar titles, dark surfaces |
| `colors.cream` (Warm Cream) | `#F7F4EF` | Global screen background, destination spotlight sections |
| `colors.softGrey` (Soft Grey) | `#E5E9E8` | Card hairlines, chip borders, disabled fills, loading skeletons |
| `colors.white` (White) | `#FFFFFF` | Listing cards, search pill, bottom sheets, checkout summary card |
| `colors.semanticSuccess` | `#2E7D5B` (derived accessible green) | Booking confirmed, verified stay pill |
| `colors.semanticWarning` | `#C78A28` | Pending host approval, limited availability |
| `colors.semanticDanger` | `#B83A3A` | Validation errors, cancellation warning |

---

## 3. State Management Architecture

Frontend state is strictly partitioned into four layers to prevent stale pricing, ghost bookings, or duplicated server truth:

| State Category | Recommended Tooling | Examples | Source of Truth |
|---|---|---|---|
| **Server / Async Cache** | TanStack Query v5 (`@tanstack/react-query`) | Destinations, property search results, property details, availability calendar, trips, wishlist, notifications | Backend REST API |
| **Client UI & Navigation State** | React local state + URL query params (Web) / Navigation params (Mobile) + lightweight Zustand store | Active search pill draft, filter sheet selections, map/list toggle, active gallery photo index | Client ephemeral |
| **Auth & Session State** | Secure Store (Mobile) / HttpOnly Cookie or BFF Session (Web) + Auth Context | Access JWT (in-memory), refresh token (secure storage), current user roles | Backend `/api/v1/auth/*` |
| **Form & Wizard State** | React Hook Form + Zod | Traveller profile edit, partner onboarding wizard, local vendor onboarding wizard, checkout guest notes | Client until `POST`/`PUT` |

### Strict Invalidation Rules
- Creating or cancelling a booking invalidates `['trips']`, `['trip', bookingId]`, and `['property-availability', propertyId]`.
- Toggling a wishlist heart uses optimistic UI update **with automatic rollback** on HTTP failure, followed by invalidating `['wishlist']`.
- Switching between guest and partner/vendor views re-fetches `['users', 'me']` to ensure active role grants are fresh.

---

## 4. API Client, Error Handling & Resilience

All HTTP communication passes through a unified `ApiClient` abstraction:

```typescript
// Illustrative shared client contract
interface ApiErrorEnvelope {
  timestamp: string;
  status: number;
  code: string;         // e.g., "BOOKING_DATES_UNAVAILABLE", "OTP_RATE_LIMITED"
  message: string;      // Human-safe fallback message
  fieldErrors?: Record<string, string>;
  traceId: string;
}
```

### Resilience Patterns
1. **Transparent Token Refresh:** On `401 Unauthorized`, an interceptor queues concurrent in-flight requests, calls `POST /api/v1/auth/refresh` once, updates stored tokens, and retries. If refresh fails (`401`/`403`), session state resets and redirects to OTP sign-in (preserving return route for non-sensitive pages).
2. **Idempotency Keys on Financial & Mutation Requests:** Booking creation (`POST /api/v1/bookings`) and payment initiation (`POST /api/v1/payments/orders`) attach an `Idempotency-Key` UUID generated per checkout attempt so double-taps or flaky Indian mobile networks never create duplicate bookings.
3. **Paise-to-INR Formatting Utility:** Backend returns all money values in integer `paise` (`BIGINT`). Frontend uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })` on `(paise / 100)` (displaying decimals only when `paise % 100 !== 0`).
4. **Never Infer Success:** Checkout polling or webhook-wait screens poll `GET /api/v1/bookings/{id}` / `GET /api/v1/payments/{orderId}` until `bookingStatus === 'CONFIRMED'` before rendering the confirmation screen.

---

## 5. Grounded Ask Me Rendering Architecture

Ask Me responses are **structured JSON payloads**, never raw unstructured markdown alone. Both Mobile and Web implement a `AskMeBlockRenderer` that maps backend-returned blocks into native cards:
- `text` — conversational prose (with explicit disclaimer if general guidance vs. live inventory).
- `clarifying_questions` — tappable quick-reply chips (e.g., *"Weekend in Goa"*, *"Under ₹4,000/night"*, *"Need a scooty"*).
- `destination_cards` — links directly to canonical `/destinations/{slug}`.
- `property_cards` — verified stays with live backend price & rating badge, linking to `/stays/{id}`.
- `vendor_cards` — verified local rental vendors (scooters/bikes/cars) with transparent rate & zero-platform-commission note, linking to `/vendors/{id}`.
- `itinerary_day` — day-by-day plan referencing curated POIs from `loc_attractions`.

---

## 6. Map & Location Boundary (Zero Google Places Rule)

- **Autocomplete:** Always calls `GET /api/v1/locations/autocomplete?q=...` (powered by PostgreSQL `pg_trgm`). Never embeds Google Places Autocomplete widgets.
- **Coordinates & Pins:** Map markers come exclusively from TravelGo backend responses (`lat`, `lng`, `id`, `pricePaise`, `title`).
- **Precise GPS:** Requested only via explicit user tap (*"Search near me"*) with OS permission prompt and clear rationale. Denied permission gracefully falls back to curated Indian destination chips (Goa, Jaipur, Udaipur, Manali, Indore).

---

## 7. Cross-References

- [Mobile Architecture](mobile-architecture.md)
- [Web Architecture](web-architecture.md)
- [Backend Handoff & State Ownership](backend-handoff.md)
- [UI Testing Strategy](../testing/ui-testing.md)
