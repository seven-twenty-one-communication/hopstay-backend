# TravelGo Typography

**Platforms:** Web (`apps/web`) & Mobile (`apps/mobile`)  
**Key Requirement:** Crisp Indian Rupee (`₹`) alignment via `tabular-nums` across all price cards, ledgers, and booking breakdowns.

---

## 1. Font Families

| Role | Web (`apps/web` — `next/font/google`) | Mobile (`apps/mobile` — React Native) | Fallback Stack |
|---|---|---|---|
| **Display & Headings** | `Plus Jakarta Sans` (Weights `600`, `700`) | `System` (SF Pro Display on iOS, Roboto on Android) or bundled `PlusJakartaSans` | `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` |
| **Body & UI Controls** | `Inter` (Weights `400`, `500`, `600`, `700`) | `System` (SF Pro Text on iOS, Roboto on Android) | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| **Monospace / Codes** | `JetBrains Mono` (booking IDs, OTPs) | Platform `monospace` (`Menlo` / `Roboto Mono`) | `ui-monospace, SFMono-Regular, monospace` |

> [!NOTE]
> `Plus Jakarta Sans` + `Inter` provide native glyph support for the Indian Rupee symbol (`₹`, U+20B9) and OpenType `tnum` (tabular figures) so columns of prices never jitter horizontally.

---

## 2. Type Scale

All measurements are defined in `px` (Web) and density-independent `dp/sp` (React Native).

| Token | Font Family | Size | Line Height | Weight | Letter Spacing | Usage |
|---|---|---|---|---|---|---|
| `display` | Display | `32px` | `40px` (`1.25`) | `700` (Bold) | `-0.025em` | Desktop/hero destination titles (e.g., *"Explore North Goa"*). |
| `h1` | Display | `26px` | `32px` (`1.23`) | `700` (Bold) | `-0.02em` | Mobile page headers, Property Detail title, Trip Pass headline. |
| `h2` | Display | `22px` | `28px` (`1.27`) | `700` (Bold) | `-0.015em` | Section headers (*"Popular stays in Jaipur"*), Bottom sheet titles. |
| `h3` | Display | `18px` | `24px` (`1.33`) | `600` (SemiBold) | `-0.01em` | Card group titles, Price Breakdown subtotal header, Modal titles. |
| `title` | Body/UI | `16px` | `22px` (`1.375`) | `600` (SemiBold) | `0` | Listing card primary title, Primary CTA button label (`#FFFFFF` on `#F36B45`), Search Pill primary text. |
| `body` | Body/UI | `15px` | `22px` (`1.47`) | `400` (Regular) | `0` | Property descriptions, Ask Me AI paragraphs, House Rules, form inputs (`>= 16px` on iOS inputs to prevent auto-zoom—see rule below). |
| `bodyMedium` | Body/UI | `15px` | `22px` (`1.47`) | `500` (Medium) | `0` | Interactive list items, clickable row labels, Secondary button labels. |
| `caption` | Body/UI | `13px` | `18px` (`1.38`) | `500` (Medium) | `0.005em` | Distances (*"1.2 km from Calangute"*), date summaries, tax subtitles, badge text. |
| `micro` | Body/UI | `11px` | `14px` (`1.27`) | `600` (SemiBold) | `0.02em` | Bottom navigation labels, category chip sub-labels, uppercase section overlines (`"BOOKING ID"`). |

### Input Zoom Prevention Rule (iOS Safari / Mobile Web)
- All `<input>`, `<textarea>`, and `<select>` controls on Web MUST use **`font-size: 16px`** (even if surrounding UI copy is `15px`) so mobile browsers do not force-zoom the viewport on focus.

---

## 3. Indian Rupee (`₹`) & Tabular Numerals Rules

Financial values must always be effortless to scan and compare across cards, calendars, and price breakdowns.

1. **Mandatory `tabular-nums`:**
   - **Web / Tailwind CSS:** Apply `tabular-nums` (`font-variant-numeric: tabular-nums;`) to all prices, ratings (`4.86`), countdowns, dates, and booking totals.
   - **React Native (`apps/mobile`):** Apply `fontVariant: ['tabular-nums']` to all numeric `Text` styles displaying prices, ratings, or totals.
2. **Indian Numbering Format (`en-IN`):**
   - Format integers stored in **paise** (`1 INR = 100 paise`) via a shared currency formatter using `Intl.NumberFormat('en-IN')`.
   - Examples:
     - `349900` paise -> `₹3,499`
     - `12450000` paise -> `₹1,24,500`
     - `45050` paise -> `₹450.50` (show decimals only when non-zero paise exist in itemized tax/ledger rows).
3. **Price Display Hierarchy:**
   - **Card Price:** `₹4,200` (`16px` SemiBold/Bold `#172B3A`) + ` night` (`14px` Regular `#465A68`).
   - **Discounted / Strike-through (only when authentic backend promo exists):** Original price in `13px` `#637582` `line-through` alongside active price.
   - **Booking Summary Total:** `18px` Bold `#172B3A` `tabular-nums`.

---

## 4. Text Truncation & Line Limits

- **Listing Card Title:** Maximum **1 line** (`numberOfLines={1}` / `truncate`) on grid cards; **2 lines** max on horizontal detail cards.
- **Listing Card Subtitle (Location / Spec):** Maximum **1 line** (e.g., `Anjuna, North Goa · 2 beds`).
- **Ask Me AI Bubbles:** No truncation; cap paragraph line width at `62ch` on desktop for comfortable reading.
- **Dynamic Font Scaling:** Support iOS Dynamic Type and Android Font Scale up to `1.3×` on mobile without clipping buttons or bottom-bar labels (wrap or adjust container height instead of fixed `height` on text containers).

---

## 5. Cross-References

- [Colour System](./colour-system.md)
- [Spacing and Layout](./spacing-and-layout.md)
- [Components Library](./components.md)
- [Accessibility](./accessibility.md)
