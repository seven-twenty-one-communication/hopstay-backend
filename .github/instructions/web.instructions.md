---
applyTo: "apps/web/**"
---

# Web App Instructions (`apps/web` — Next.js App Router + Tailwind CSS)

1. **Next.js Version Discipline:**
   - Read `apps/web/AGENTS.md` and `node_modules/next/dist/docs/` before modifying Next.js App Router conventions, caching, or metadata APIs.
   - Prefer Server Components for initial SEO/discovery rendering; isolate interactive controls (`SearchPill`, `DateRangePicker`, `WishlistHeart`, `MapAdapter`) into clean `'use client'` components.

2. **Responsive Grid & Layout Parity:**
   - Follow `docs/design-system/responsive-guidelines.md`:
     - Mobile Web (`< 768px`): `16px` gutter, compact Search Pill, Bottom Nav / responsive bar.
     - Tablet (`768px–1023px`): `24px` gutter, 2-column listing grid.
     - Desktop (`1024px+`): `1360px` max container, Airbnb-style 60/40 Split List + Sticky Map on Search Results, and 8/4 Detail + Sticky Booking Card layout.

3. **Web Accessibility & Forms:**
   - Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), one `<h1>` per route, and keyboard-trapped accessible modals (`Escape` to close).
   - Set `font-size: 16px` minimum on all `<input>`, `<select>`, and `<textarea>` elements so iOS Safari does not auto-zoom on focus.
   - Apply visible `focus-visible` outlines (`2px solid #172B3A`) on every interactive element.

4. **Images & Display Maps:**
   - Use `next/image` with explicit aspect ratio containers (`aspect-[4/3]`) and fallback placeholders to keep `CLS < 0.05`.
   - Render display maps using free open-tile libraries (e.g., Leaflet + OSM tiles) fed exclusively by TravelGo internal APIs—zero paid Google Places Search calls.
