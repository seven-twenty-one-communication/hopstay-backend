# Indian Travelgo — December 2026 Full-Stack Execution Plan

**Timeline:** December 1 – December 31, 2026 (4.5 Weeks / 5 Phases)  
**Tracks Running in Parallel:** Backend (`backend` Spring Boot 3.4) · Web (`apps/web` Next.js 16) · Mobile (`apps/mobile` Expo RN)  
**Strict Guardrails:** Zero Google Places API calls; all currency in paise (`BIGINT`); internal PostGIS catalog only; Stay MVP + Core Location prioritized for Week 3 internal beta, Rides + AskMe + Admin + Polish by Dec 31.

---

## Weekly Sprint & Phase Map

```mermaid
gantt
    title December 2026 Execution Roadmap (Mobile + Web + Backend)
    dateFormat  YYYY-MM-DD
    section Phase 1: Auth & Tokens
    Design Tokens & UI Kit + Auth/OTP (BE+Web+Mob)   :p1, 2026-12-01, 5d
    section Phase 2: Explore & Maps
    Internal PostGIS Location + Search/Map UI        :p2, 2026-12-06, 6d
    section Phase 3: Stays & Booking
    Property Detail + Redlock Booking + Razorpay     :p3, 2026-12-12, 7d
    section Phase 4: Rides & AskMe
    Commercial Rides + Handover + AskMe AI           :p4, 2026-12-19, 6d
    section Phase 5: Portals & Launch
    Host/Provider/Admin Portals + E2E QA & Release   :p5, 2026-12-25, 7d
```

---

## Phase-by-Phase December Breakdown

| Phase | Dates | UI/UX Blueprint | Backend Scope | Web (`apps/web`) Scope | Mobile (`apps/mobile`) Scope |
|---|---|---|---|---|---|
| **Phase 1** | **Dec 1 – Dec 5** | [PHASE-01-AUTH-ONBOARDING-UI.md](file:///c:/Apoorv_Project_Data/travellgo/docs/06_ui_ux/PHASE-01-AUTH-ONBOARDING-UI.md) | Finish `auth_` & `user_` (JWT rotation, OTP verify, RBAC, profile, consent) | Extend `@travellgo/design-tokens`, build UI primitives, `/login`, `/verify-otp`, `/onboarding`, role switcher | Expo Router 5-tab shell, OTP auth screens, secure token storage, role toggle |
| **Phase 2** | **Dec 6 – Dec 11** | [PHASE-02-EXPLORE-SEARCH-MAP-UI.md](file:///c:/Apoorv_Project_Data/travellgo/docs/06_ui_ux/PHASE-02-EXPLORE-SEARCH-MAP-UI.md) | `loc_` PostGIS schema, `pg_trgm` autocomplete, `InternalLocationProvider`, Goa/Jaipur/Udaipur/Manali seeds | Airbnb collapsing `SearchPill`, `PillarSwitcher`, category rail, `/search` split List+Leaflet Map | Mobile `SearchPill` + BottomSheet search, native Google Maps SDK marker view, destination guides |
| **Phase 3** | **Dec 12 – Dec 18** | [PHASE-03-STAY-DETAIL-BOOKING-UI.md](file:///c:/Apoorv_Project_Data/travellgo/docs/06_ui_ux/PHASE-03-STAY-DETAIL-BOOKING-UI.md) | `prop_` CRUD/S3, `book_` Redlock mutex & state machine, `pay_` Razorpay + GST 9(5) + ledger | `/stays/[slug]` 5-photo hero + sticky booking rail, `/checkout`, Scapia-style `/trips` pass | Stay PDP gallery + sticky bottom CTA, Razorpay native checkout, Trips tab Digital Pass |
| **Phase 4** | **Dec 19 – Dec 24** | [PHASE-04-RIDE-AND-ASKME-UI.md](file:///c:/Apoorv_Project_Data/travellgo/docs/06_ui_ux/PHASE-04-RIDE-AND-ASKME-UI.md) | `veh_` commercial fleet + 4-photo handover/OTP return + deposit ledger, `askme_` Gemini RAG-lite | Rides tab + `/rides/[id]`, AskMe `/askme` split chat + grounded cards | Rides tab + digital 4-photo handover camera flow, AskMe tab chat + itinerary cards |
| **Phase 5** | **Dec 25 – Dec 31** | [PHASE-05-HOST-PROVIDER-ADMIN-UI.md](file:///c:/Apoorv_Project_Data/travellgo/docs/06_ui_ux/PHASE-05-HOST-PROVIDER-ADMIN-UI.md) | `admin_` KYC & listing moderation, `review_` double-blind reviews, `notif_` alerts, security & load test | `/host/*`, `/provider/*`, `/admin/*` portals, review modal, E2E Playwright & lighthouse | Host & Provider mobile tabs, push/OTP handover polish, Android APK / EAS preview build |

---

## Weekly Release Gates (Definition of Done)

1. **Gate 1 (Dec 5):** User can sign in via Email/Phone OTP on both Web and Mobile, view profile, and switch between Guest and Host/Partner roles.
2. **Gate 2 (Dec 11):** User can search Goa/Jaipur/Udaipur/Manali via internal autocomplete (zero Google Places network calls) and browse stays + nearby curated spots on synchronized List & Map views.
3. **Gate 3 (Dec 18 — Stay MVP Beta):** Complete end-to-end stay booking flow with Redis Redlock date locking, Razorpay test payment, GST breakdown, and Scapia-style Digital Travel Pass on Web & Mobile.
4. **Gate 4 (Dec 24):** User can book a verified yellow-plate scooty/car, complete OTP handover inspection, and plan a trip via AskMe AI grounded strictly in internal DB records.
5. **Gate 5 (Dec 31 — December Launch Candidate):** Host, Vehicle Provider, and Admin portals live; double-blind reviews active; CI green across `backend` (`mvn test`), `apps/web` (`next build`), and `apps/mobile` (`tsc --noEmit` + `expo export`).
