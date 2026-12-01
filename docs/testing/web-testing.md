# Indian Travelgo — Web Testing Strategy (Next.js App Router)

**Document Status:** Testing & QA Specification  
**Target App:** `apps/web` (`Next.js 16.4.6`, `Tailwind CSS 4.3.3`, `TypeScript`)

---

## 1. Test Pyramid & Tooling

| Layer | Scope | Tooling | Execution Cadence |
|---|---|---|---|
| **Unit & Component Tests** | Hooks, formatters, form Zod schemas, filter serializers | Vitest / Jest + React Testing Library | Every PR (CI) |
| **API Mocking & Integration** | BFF cookie session handling, search URL sync, Ask Me block rendering | MSW (Mock Service Worker) + RTL | Every PR (CI) |
| **End-to-End Browser Tests** | Full user journeys across Chromium, Firefox, WebKit + Mobile Chrome viewport | Playwright | Every PR (critical smoke) + Nightly (full) |
| **Performance & SEO Audits** | Core Web Vitals, JSON-LD, OpenGraph tags, bundle size | Lighthouse CI | Pre-Release / Main branch |

---

## 2. Mandatory Web Test Suites (Playwright)

### 2.1 SSR, SEO & Deep Link Integrity
1. Visit `/destinations/lake-pichola-udaipur` and `/stays/{id}` with JS disabled or via `curl` -> server-rendered HTML includes title, description, starting price in `₹`, and valid JSON-LD metadata.
2. Verify `/checkout/*`, `/trips`, `/profile`, `/partner/onboarding`, and `/vendor/onboarding` include `noindex, nofollow` robots meta tags.
3. Verify sharing URL `/stays?destinationSlug=baga-beach-goa&checkIn=2026-12-20&checkOut=2026-12-23&adults=2` in a fresh browser tab hydrates exact filters, dates, and results.

### 2.2 Responsive Layouts & Split Map View
- **Desktop (`1440x900`):** Search page renders 55% listing grid + 45% sticky Leaflet map; hovering a listing card highlights the corresponding `#F36B45` price marker on the map.
- **Tablet (`768x1024`):** Map collapses behind a `"Show map"` floating pill button; grid switches cleanly to 2 columns without horizontal overflow (`scrollWidth <= clientWidth`).
- **Mobile Web (`375x812`):** Single-column cards, sticky bottom CTA on Property Detail page, full-screen filter drawer.

### 2.3 Zero Google Places Network Assertion
- Playwright network interceptor asserts that typing `"Jaipur"` in the Search Pill or panning the Leaflet map makes **zero requests** to `maps.googleapis.com` or any third-party places autocomplete API; all autocomplete responses come from `/api/v1/locations/autocomplete`.

### 2.4 Web Authentication & Checkout Security
- Verify refresh tokens are **never** stored in `localStorage` or `sessionStorage`.
- Verify checkout page enforces `PENDING_PAYMENT -> gateway -> backend polling -> CONFIRMED` flow; navigating directly to `/checkout/{id}/success` while booking is `PENDING_PAYMENT` redirects to status verification view.

### 2.5 Ask Me Web Workspace
- Send prompt `"3 days in Manali under ₹2,500/night"` -> renders grounded property cards linking to `/stays/{id}` and local vendor cards linking to `/vendors/{id}`; clicking a clarifying chip sends the follow-up message in the same `threadId`.

---

## 3. Core Web Vitals & Budget Gates (Lighthouse CI)

| Metric | Target (Simulated Fast 4G) | Enforcement |
|---|---|---|
| **LCP (Largest Contentful Paint)** | `<= 2.5s` | Fail CI if `> 3.0s` |
| **INP (Interaction to Next Paint)** | `<= 200ms` | Monitored via Playwright/Lighthouse |
| **CLS (Cumulative Layout Shift)** | `<= 0.05` | Enforced via fixed aspect-ratio skeletons |
| **Accessibility Score** | `>= 95` | Fail CI if `< 90` |

---

## 4. Cross-References

- [Web Architecture](../architecture/web-architecture.md)
- [Accessibility Testing](accessibility-testing.md)
- [Acceptance Testing](acceptance-testing.md)
