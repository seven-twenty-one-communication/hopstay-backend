# Indian Travelgo — Web Architecture (Next.js App Router)

**Document Status:** Architecture & API Handoff Baseline  
**Target Workspace:** `apps/web` (`Next.js 16.4.6`, `React 19.3.0`, `Tailwind CSS 4.3.3`, `TypeScript`)  
**Rendering Strategy:** Hybrid SSR / ISR (Discovery & SEO) + CSR (Authenticated Checkout, Trips, Onboarding)

---

## 1. Route Map & Rendering Model

Next.js App Router cleanly separates public SEO-indexable travel discovery from private authenticated workflows:

| Route Pattern | Rendering Mode | Purpose | Auth Required |
|---|---|---|---|
| `/` | SSR / ISR (revalidate 300s) | Explore Home: Hero search bar, category chips, featured Indian destinations, top stays | No |
| `/destinations` & `/destinations/[slug]` | ISR (revalidate 600s) | Curated destination guides (Goa, Jaipur, Udaipur, Manali, Indore), POIs, stays & local vendors | No |
| `/stays` (search) | Dynamic SSR + Client Filter Sync | URL-driven search (`?q=goa&checkIn=...&guests=2&view=split`), split list + Leaflet map | No |
| `/stays/[id]` | SSR + Client Availability Hydration | Property detail page, photo grid, amenities, house rules, live availability & price breakdown | No (Book CTA prompts OTP) |
| `/vendors` & `/vendors/[id]` | SSR + Client Filters | Local scooter, bike, car & local transport rentals near destinations | No |
| `/ask-me` | CSR (Streaming / Polling) | Full-screen Ask Me AI concierge with thread sidebar & structured cards | Optional (saving threads prompts OTP) |
| `/wishlist` | CSR | Saved destinations & stays | Yes |
| `/trips` & `/trips/[bookingId]` | CSR | Upcoming/past trips, receipts, cancellation, support | Yes |
| `/checkout/[draftId]` | CSR (`noindex`) | Guest details, Redlock hold timer, transparent INR breakdown, payment gateway handoff | Yes |
| `/partner/onboarding` | CSR (`noindex`) | Accommodation Partner Onboarding Wizard (`ROLE_HOST`) | Yes |
| `/vendor/onboarding` | CSR (`noindex`) | Local Rental Vendor Onboarding Wizard (`ROLE_VEHICLE_PROVIDER`, 0% initial commission) | Yes |
| `/profile` | CSR (`noindex`) | Profile preferences, notification settings, consent management | Yes |

---

## 2. Web Layout, Navigation & Responsive Breakpoints

- **Desktop (`>= 1024px`):**
  - Sticky top header (`#FFFFFF`, `1px solid #E5E9E8` bottom border) with TravelGo wordmark, centered interactive Search Pill (Destination | Dates | Guests), and right utility cluster: **Ask Me**, **List Property / Vendor**, **Wishlist**, **Trips**, and **Profile / Sign In**.
  - Search results use Airbnb-style **55% scrollable listing grid / 45% sticky Leaflet map** split layout.
  - Property details use a **5-photo bento grid** at top and a **2-column sticky booking card** on the right.
- **Tablet (`768px – 1023px`):**
  - Compact top search pill; 2-column listing grid; toggleable Map drawer/overlay.
- **Mobile Web (`< 768px`):**
  - Mirrors native mobile ergonomics with compact search pill at top, full-bleed single-column cards, and sticky bottom bar for primary actions (plus bottom navigation bar on core consumer routes).

---

## 3. Web Mapping Strategy (Zero Paid Google Places)

In strict compliance with TravelGo's location policy:
- **Library:** `leaflet` + `react-leaflet` dynamically imported with `next/dynamic(..., { ssr: false })` to avoid `window` SSR errors.
- **Tile Source:** Configured OpenStreetMap-compatible vector/raster tile provider (commercial tile SLA/attribution to be finalized prior to production launch — **Unconfigured Requirement**).
- **Markers:** Custom HTML/SVG `DivIcon` price pills (`₹3,499`) in White (`#FFFFFF`) with Deep Navy (`#172B3A`) text, shifting to Primary Orange (`#F36B45`) on hover/selection.
- **Zero External Search:** Bounding-box map pan/zoom triggers `GET /api/v1/properties/search?neLat=...&swLng=...` against TravelGo's PostGIS backend.

---

## 4. Authentication & BFF Cookie Pattern (Web)

To protect web users against XSS token theft:
- **Recommended Web Session Boundary:** Next.js Route Handlers (`/api/session/*`) act as a lightweight Backend-for-Frontend (BFF) proxy for auth endpoints, storing the refresh token in an **`HttpOnly`, `Secure`, `SameSite=Lax`** cookie while keeping short-lived access tokens scoped cleanly.
- Alternatively, if calling Spring Boot directly on `api.travellgo.in`, Spring Boot issues `HttpOnly` refresh cookies with strict CORS (`CorsConfig.java`) limited to approved TravelGo web origins.

---

## 5. Web SEO, Performance & Core Web Vitals

1. **Dynamic Metadata & JSON-LD:** `/destinations/[slug]` and `/stays/[id]` generate OpenGraph tags (for rich WhatsApp/iMessage previews) and `LodgingBusiness` / `TouristDestination` structured data.
2. **Next/Image Optimization:** Configured remote patterns for TravelGo CloudFront/S3 media domains; `priority` set only on above-the-fold LCP hero images.
3. **Core Web Vitals Targets:** LCP `<= 2.5s` on simulated Indian 4G, INP `<= 200ms`, CLS `<= 0.05` (enforced by fixed aspect-ratio image containers and skeleton loaders).

---

## 6. Cross-References

- [Frontend Architecture](frontend-architecture.md)
- [Mobile Architecture](mobile-architecture.md)
- [Web Testing Strategy](../testing/web-testing.md)
- [Security and Privacy](security-and-privacy.md)
