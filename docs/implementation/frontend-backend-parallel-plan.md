# Indian Travelgo (TravelGo) — Frontend & Backend Parallel Execution Plan

**Document Status:** Approved Engineering Coordination Plan  
**Last Updated:** December 1, 2026  
**Cross-References:** [Development Phases](./development-phases.md) · [Implementation Checklist](./implementation-checklist.md) · [API Documentation](../03_api/API-DOCUMENTATION.md)

---

## 1. Parallel Track Strategy

To ship Wave 1 (Stay MVP) and Wave 2 (Ask Me + Local Rentals) rapidly across **Backend (`backend/`)**, **Web (`apps/web/`)**, and **Mobile (`apps/mobile/`)**, teams work in parallel using **contract-first OpenAPI/DTO definitions** and **shared TypeScript types/tokens**.

```mermaid
flowchart TB
    C["Contract Freeze (DTOs + OpenAPI + Error Codes)"] --> BE["Track A: Spring Boot Backend\n(Modules + Flyway + Tests)"]
    C --> DS["Track B: Shared Design Tokens & API Client\n(@travellgo/design-tokens + Typed Fetchers)"]
    DS --> WEB["Track C: Next.js Web App\n(SSR SEO + Split Map + Portals)"]
    DS --> MOB["Track D: Expo React Native App\n(5-Tab Shell + Native Maps + Pass)"]
    BE --> INT["Integration & E2E Verification Gate"]
    WEB --> INT
    MOB --> INT
```

### Key Coordination Rules
1. **Contract-First Before Coding:** Every phase begins on Day 1 with frozen request/response JSON schemas (amounts always in `paise` integer + formatted display helper if needed, ISO-8601 timestamps, explicit status enums).
2. **Mocked MSW / Fixture Adapters:** Frontend teams (`apps/web`, `apps/mobile`) build UI states (Loading skeletons, Empty, Error, Success) against realistic Indian fixture payloads (Goa, Jaipur, Udaipur, Manali, Indore) in parallel while backend Flyway migrations and services are implemented.
3. **Zero Drift on Guardrails:** Both frontend and backend enforce the exact 5-tab mobile nav (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`), zero Google Places APIs, no traveller KYC docs, and backend-confirmed booking truth.

---

## 2. Parallel Sprint Matrix (Phases 1–5)

### Phase 1 (`Dec 1 – Dec 5`): Tokens, Auth & Profile
| Track | Parallel Deliverables | Sync / Handoff Point |
|---|---|---|
| **Design System** | Migrate `packages/design-tokens` to `#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`; export web CSS vars & RN theme object. | Day 1 afternoon token release. |
| **Backend (`auth_`, `user_`)** | Verify live SES/2Factor config, refresh token rotation, `/users/me` profile + consent endpoints, role-grant guards. | Day 2 Swagger/OpenAPI spec verified. |
| **Web (`apps/web`)** | Login/OTP screens, profile & consent settings, header auth state, route guards. | Day 4 live backend integration. |
| **Mobile (`apps/mobile`)** | Lock 5-tab bottom bar (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`), OTP login flow, `SecureStore` token storage. | Day 4 live backend integration. |

### Phase 2 (`Dec 6 – Dec 11`): Internal Location & Explore Discovery
| Track | Parallel Deliverables | Sync / Handoff Point |
|---|---|---|
| **Backend (`loc_`)** | Flyway PostGIS + `pg_trgm` schema, seed Indian cities/localities/POIs, `GET /locations/autocomplete`, `GET /locations/nearby`, `GET /destinations/{slug}`. | Day 7 seeded local Docker DB. |
| **Web (`apps/web`)** | Collapsing Airbnb-style Search Pill, category rail, `/search` split List + Leaflet OSM map, destination SEO pages. | Day 9 live autocomplete & map pin sync. |
| **Mobile (`apps/mobile`)** | Explore home feed, bottom-sheet search modal, `FreeMapAdapter` native Google Maps SDK display pins, category chips. | Day 9 live autocomplete & pin tap cards. |

### Phase 3 (`Dec 12 – Dec 18`): Stay MVP (PDP, Booking, Payments, Trips, Wishlist)
| Track | Parallel Deliverables | Sync / Handoff Point |
|---|---|---|
| **Backend (`prop_`, `book_`, `pay_`)** | Stay CRUD + S3 presigned URLs, `/stays/search`, `/stays/{slug}`, availability quote API, PostgreSQL date lock + Redis guard, payment gateway order + webhook idempotency + double-entry ledger, Wishlist APIs. | Day 14 frozen Booking/Payment DTOs; Day 16 webhook sandbox test. |
| **Web (`apps/web`)** | Stay PDP (5-photo gallery, sticky price/GST box), Wishlist page, Checkout flow with `"Verifying payment..."` polling state, `/trips` Digital Travel Pass & cancel/refund UI. | Day 17 end-to-end sandbox checkout test. |
| **Mobile (`apps/mobile`)** | Stay PDP gallery + sticky bottom CTA bar, `Wishlist` tab, native checkout + backend confirmation polling, `Trips` tab Digital Travel Pass & cancellation modal. | Day 17 end-to-end sandbox checkout test. |

### Phase 4 (`Dec 19 – Dec 24`): Ask Me AI & Local Rental Vendors
| Track | Parallel Deliverables | Sync / Handoff Point |
|---|---|---|
| **Backend (`askme_`, `veh_`)** | `POST /askme/query` (RAG-lite retrieval from `loc_`/`prop_`/`veh_`, strict structured JSON output); `veh_` vendor onboarding (free/0% initial policy), fleet CRUD, rental booking + 4-photo/OTP handover APIs. | Day 20 structured JSON schema frozen for Ask Me cards. |
| **Web (`apps/web`)** | `/askme` conversational workspace rendering Stay/POI/Clarifying cards; Local Rental browse/detail & separate Vendor onboarding web flow. | Day 23 Ask Me grounding & Vendor listing smoke test. |
| **Mobile (`apps/mobile`)** | `Ask Me` tab (Tab 2) with quick-prompt chips, structured card renderer, verified-vs-suggestion badges; Rental discovery & 4-photo + OTP handover camera flow. | Day 23 mobile camera upload & Ask Me card tap-through. |

### Phase 5 (`Dec 25 – Dec 31`): Host/Vendor/Admin Portals, Reviews & Release Hardening
| Track | Parallel Deliverables | Sync / Handoff Point |
|---|---|---|
| **Backend (`admin_`, `review_`, `notif_`)** | Admin moderation queues (Host/Stay + Vendor/Vehicle), audited manual refunds, verified double-blind reviews, email/SMS notifications, Actuator/Prometheus health & load tests. | Day 27 full API freeze for QA. |
| **Web (`apps/web`)** | `/(host)/*`, `/(vendor)/*`, `/(admin)/*` portals; post-stay review modal; Playwright E2E suite; SEO & Lighthouse pass. | Day 29 regression sign-off. |
| **Mobile (`apps/mobile`)** | Host & Vendor mobile companion views in `Profile` role switch, review submission, EAS Android/iOS preview builds & offline error polish. | Day 30 release candidate verification. |

---

## 3. Shared Integration Checkpoints

1. **Daily API Schema Check:** Backend publishes updated OpenAPI spec on every merged controller PR; frontend types regenerate or update in the same PR cycle.
2. **Weekly Cross-Platform Demo (Gates 1–5):** Every gate requires a live walkthrough demonstrating Web + Mobile talking to the same backend instance (no hardcoded mock data on Gate sign-off).
3. **CI Parity Gate:** No phase is marked complete unless `mvn test` (`backend`), `npm run build` (`apps/web`), and `npx tsc --noEmit` (`apps/mobile`) pass cleanly.
