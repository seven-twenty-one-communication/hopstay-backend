# GitHub Copilot Repository Instructions — Indian Travelgo (TravelGo)

**Product:** TravelGo (*Indian Travelgo*) — India-focused travel discovery, verified accommodation booking, and local commercial rental marketplace.  
**Tagline:** *Stay. Explore. Ride. Discover.*  
**Workspace:** Monorepo (`apps/web`, `apps/mobile`, `packages/design-tokens`, `backend/`, `docs/`).

---

## Mandatory Engineering & Product Rules (All 15 Rules Enforced)

### 1. Read Relevant Documentation First
Before designing, modifying, or generating code for any feature, read the governing specs in `docs/`:
- Product & MVP Scope: `docs/00_PRODUCT_AND_MVP.md`, `docs/DEVELOPMENT-STATUS.md`
- Design System: `docs/design-system/` (`design-principles.md`, `colour-system.md`, `typography.md`, `spacing-and-layout.md`, `components.md`, `responsive-guidelines.md`, `accessibility.md`, `animation-and-interactions.md`)
- Architecture & APIs: `docs/01_architecture/`, `docs/03_api/`
- Coding Standards: `docs/CODING-STANDARDS.md`

### 2. Follow the Approved TravelGo Design System
Always adhere to the approved TravelGo colour palette and design tokens:
- **Primary Orange:** `#F36B45` (Accessible text link shade `#C74723`)
- **Deep Navy:** `#172B3A`
- **Warm Cream:** `#F7F4EF`
- **Soft Grey:** `#E5E9E8`
- **White:** `#FFFFFF`
*(Note: If `packages/design-tokens/src/index.ts` still contains legacy values `#BC654A` / `#19382F`, treat `#F36B45` / `#172B3A` as the target palette and align tokens cleanly via an approved token migration.)*

### 3. Airbnb Usability + Scapia Visual Polish (No Copying, No Fintech)
- Adopt **Airbnb** marketplace clarity (Search Pill, `4:3` listing cards, split list+map, itemized INR price breakdown) and **Scapia** mobile-first editorial polish (clean hierarchy, matte `#172B3A` Digital Trip Passes, bottom sheets, skeletons).
- **NEVER** copy third-party logos, assets, or illustrations.
- **NEVER** add Scapia credit cards, coins, BNPL, or unrelated financial products.

### 4. Build & Reuse Shared UI Components
- Do not duplicate buttons, inputs, cards, modals, price tags, or skeletons inline across screens.
- Build and reuse canonical UI primitives in `apps/web/src/components/ui/` and `apps/mobile/src/components/ui/`, backed by `@travellgo/design-tokens`.

### 5. Enforce Strict TypeScript
- TypeScript strict mode (`strict: true`) is mandatory across `apps/web`, `apps/mobile`, and `packages/design-tokens`.
- Never use `any`; define explicit request/response interfaces, union types, and strict error handling.

### 6. Accessibility (WCAG 2.1 AA)
- Enforce contrast ratios (`>= 4.5:1` normal text, `>= 3.0:1` large text & UI borders; use bold `16px+` White on `#F36B45` or `#C74723` for small orange text links).
- Minimum touch target size: `44px × 44px` (`48dp` recommended on mobile via `hitSlop`).
- Provide semantic HTML landmarks, keyboard focus rings (`focus-visible`), `aria-live` regions, and React Native `accessibilityRole` / `accessibilityLabel` / `accessibilityState`.

### 7. Complete UI States on Every Screen
Every data-driven screen or component MUST explicitly handle all four states:
1. **Loading** (layout-matched skeletons, no CLS jump)
2. **Empty** (helpful Indian-context guidance + recovery CTA)
3. **Error** (human-friendly message + Retry action; never raw stack traces)
4. **Success** (verified content; **never display booking success until backend confirms**)

### 8. No Hardcoded Production Data
- Do not embed hardcoded listing catalogs, prices, fake reviews, or production credentials inside UI components or business logic.
- Any temporary pre-backend fixtures must live in explicitly isolated mock modules and be clearly labelled as illustrative/mock.

### 9. Never Fabricate Inventory, Prices, Availability, Ratings, or Booking Confirmations
- Never invent room/vehicle availability, nightly/daily tariffs, taxes, ratings, or booking statuses on the client or inside **Ask Me** AI prompts/UI.
- **Ask Me** must stay grounded in TravelGo backend data, ask clarifying questions when needed, and clearly distinguish verified TravelGo inventory from general AI itinerary suggestions.

### 10. Follow Proposed API Contracts Only After Backend Agreement
- Treat contracts marked *"Proposed API Contract (Not Yet Implemented)"* as specs—do not call unimplemented routes assuming they exist in production, and do not invent ad-hoc endpoint shapes without aligning with `backend/` (`com.travellgo.*`) and `docs/03_api/`.
- All monetary values on backend wire/DTOs use integer **paise** (`1 INR = 100 paise`); format for display using `en-IN` INR (`₹`) with `tabular-nums`.

### 11. No Unnecessary Third-Party Dependencies
- Do not install heavy UI kits, icon packs, date libraries, or state managers unless clearly justified and approved. Prefer React/Next.js/Expo built-ins, `lucide-react` / `lucide-react-native`, and lightweight utilities.

### 12. Zero Paid Google Places Search in MVP
- **STRICTLY PROHIBITED in MVP:** Calling Google Places Autocomplete, Nearby Search, or Place Details APIs.
- Use TravelGo's internal curated destination database (`pg_trgm` + PostGIS) for search/autocomplete and free display tiles (Web) or display-only Google Maps SDK (Mobile) populated with TravelGo coordinates.

### 13. Cross-Platform Parity & Domain Rules
- Maintain feature and business-rule parity between `apps/mobile` and `apps/web`:
  - Mobile Bottom Nav exact 5-tab order: **1. Explore · 2. Ask Me · 3. Wishlist · 4. Trips · 5. Profile**.
  - **No mandatory Aadhaar, PAN, selfie, or identity-doc KYC for ordinary traveller registration.**
  - Separate onboarding flows for **Accommodation Partners** (primary revenue pillar; commission rate still to be finalized—never hardcode unfinalized %) and **Local Rental Vendors** (initial onboarding/listing free with 0% initial commission as an introductory policy, not a permanent commitment).

### 14. Write Meaningful Tests
- Add or update unit/component/integration tests whenever adding new UI components, formatters (`₹`/paise, dates), hooks, state machines, or backend services.

### 15. Keep Documentation Synchronized
- Whenever you change API contracts, data models, navigation routes, design tokens, or screen behaviour, update the corresponding Markdown files under `docs/` in the same change set.
