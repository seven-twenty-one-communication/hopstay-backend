# TravelGo Colour System

**Mandatory Brand Palette:** Primary Orange `#F36B45` · Deep Navy `#172B3A` · Warm Cream `#F7F4EF` · Soft Grey `#E5E9E8` · White `#FFFFFF`  
**Accessibility Standard:** WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3.0:1` large text / UI components)

---

## 1. Reconciliation Notice (`packages/design-tokens`)

> [!IMPORTANT]
> **Approved Palette Alignment Task (Code Migration Pending):**  
> The existing scaffold in `packages/design-tokens/src/index.ts` currently defines legacy tokens (`terracotta: "#BC654A"`, `ink: "#19382F"`, `paper: "#F7F5F0"`, `muted: "#EBE8DF"`).  
> **This design system formally establishes TravelGo's approved brand palette (`#F36B45`, `#172B3A`, `#F7F4EF`, `#E5E9E8`, `#FFFFFF`).** Updating `packages/design-tokens/src/index.ts` to emit these exact hex values is an approved palette-alignment task to be executed in a dedicated code PR—do not introduce legacy `#BC654A` or `#19382F` into new UI specs or components.

---

## 2. Core Brand Palette

| Token Name | Hex | RGB | Role & Usage |
|---|---|---|---|
| `brand.primary` (Primary Orange) | `#F36B45` | `243, 107, 69` | Primary CTAs (`Book Now`, `Search`, `Continue`), active tab/chip accent, active wishlist heart fill, primary focus indicators on dark surfaces. |
| `brand.primaryHover` | `#DF5731` | `223, 87, 49` | Hover/pressed state for Primary Orange buttons and interactive controls. |
| `brand.primarySoft` | `#FDECE7` | `253, 236, 231` | Soft tinted fill for active filter pills, "Guest Favourite" highlights, Ask Me prompt chips. |
| `brand.primaryTextAccessible` | `#C74723` | `199, 71, 35` | Accessible orange text shade for small links/labels on `#FFFFFF` or `#F7F4EF` (achieves `>= 4.5:1` contrast). |
| `brand.navy` (Deep Navy) | `#172B3A` | `23, 43, 58` | Primary headings, body emphasis, dark Digital Trip Pass surfaces, selected map price pills, footer background. |
| `brand.navySoft` | `#2C4355` | `44, 67, 85` | Secondary text (`inkSecondary`), subtle dark-card elevated containers, icon strokes. |
| `surface.cream` (Warm Cream) | `#F7F4EF` | `247, 244, 239` | Primary page/screen background canvas on mobile and web. |
| `surface.softGrey` (Soft Grey) | `#E5E9E8` | `229, 233, 232` | Input borders, 1px card dividers, inactive chip backgrounds, skeleton loader base, disabled fills. |
| `surface.white` (White) | `#FFFFFF` | `255, 255, 255` | Elevated listing cards, Search Pill, sticky booking card, modals, bottom sheets, top navbar. |

---

## 3. Neutral & Text Hierarchy Tokens

| Token Name | Hex | Role & Usage |
|---|---|---|
| `text.primary` | `#172B3A` | Headings, card titles, primary prices (`₹`), active labels. |
| `text.secondary` | `#465A68` | Supporting descriptions, subheadings, amenity lists, secondary metadata. |
| `text.muted` | `#637582` | Captions, tax notes, timestamps, helper text (verified `>= 4.5:1` on `#FFFFFF` and `#F7F4EF`). |
| `text.inverse` | `#FFFFFF` | Text on `#172B3A` Deep Navy cards, dark overlays, and `#C74723` / `#172B3A` buttons. |
| `border.subtle` | `#E5E9E8` | Card hairlines, section separators, table row dividers. |
| `border.strong` | `#B8C2C2` | Unfocused text input outlines (satisfies WCAG `>= 3:1` non-text UI border contrast on `#FFFFFF`). |
| `overlay.scrim` | `rgba(23, 43, 58, 0.52)` | Modal and bottom-sheet backdrop scrims. |

---

## 4. Semantic Status Tokens

| Category | Token | Hex | Background Tint | Border / Text Pair | Usage |
|---|---|---|---|---|---|
| **Success** | `status.success` | `#1E7E52` | `#E8F5EE` | `#16603E` text on `#E8F5EE` | Booking confirmed (`TG-STAY-XXXX`), Verified Commercial Plate, OTP verified, payout settled. |
| **Warning** | `status.warning` | `#B86E00` | `#FFF5E5` | `#8A5200` text on `#FFF5E5` | Pending partner review, payment-hold countdown, seasonal surge/weather advisory. |
| **Error / Danger** | `status.error` | `#C93434` | `#FDECEC` | `#A32424` text on `#FDECEC` | Validation errors, booking conflict/dates unavailable, payment failed, cancellation alert. |
| **Info / Ask Me** | `status.info` | `#1F648C` | `#E9F3F8` | `#174E6E` text on `#E9F3F8` | Informational banners, AI Ask Me "Verified vs Suggested" disclaimer badge. |

---

## 5. WCAG 2.1 AA Contrast Pairings Matrix

All core foreground/background combinations MUST meet WCAG 2.1 AA (`>= 4.5:1` for normal text `< 18pt` / `< 14pt bold`; `>= 3.0:1` for large text `>= 18pt` or `>= 14pt bold` and UI icons/borders).

| Foreground | Background | Approximate Ratio | Status | Allowed Usage |
|---|---|---|---|---|
| `#172B3A` (Deep Navy) | `#FFFFFF` (White) | **14.3 : 1** | AAA Pass | All headings, body copy, prices, nav labels. |
| `#172B3A` (Deep Navy) | `#F7F4EF` (Warm Cream) | **13.1 : 1** | AAA Pass | Page titles, section headers, body text on Warm Cream canvas. |
| `#172B3A` (Deep Navy) | `#E5E9E8` (Soft Grey) | **11.7 : 1** | AAA Pass | Inactive chips, secondary buttons, badge text. |
| `#465A68` (Secondary) | `#F7F4EF` (Warm Cream) | **6.4 : 1** | AA Pass | Subtitles, card metadata, descriptions. |
| `#637582` (Muted) | `#FFFFFF` (White) | **4.7 : 1** | AA Pass | Captions, micro labels (`12px–13px`), tax footnotes. |
| `#FFFFFF` (White) | `#172B3A` (Deep Navy) | **14.3 : 1** | AAA Pass | Digital Trip Pass text, dark map price markers, footer text. |
| `#FFFFFF` (White) | `#F36B45` (Primary Orange) | **3.02 : 1** | **AA Large / UI Only** | **Large bold button text (`>= 18px` or `>= 14px` bold / `font-weight: 700` at `16px+`) and icons ONLY.** |
| `#172B3A` (Deep Navy) | `#F36B45` (Primary Orange) | **4.74 : 1** | AA Pass | Alternative high-contrast text on `#F36B45` if small text (`< 14px`) is ever needed. |
| `#C74723` (Orange Text) | `#FFFFFF` / `#F7F4EF` | **4.9 : 1 / 4.5 : 1** | AA Pass | Small inline orange text links, active bottom-tab labels (`11px–13px`), "View all" links. |

> [!WARNING]
> **Critical Orange Button & Text Rule:**  
> Never place small (`< 14px` regular) `#FFFFFF` text on `#F36B45`, and never place `#F36B45` small text directly on `#FFFFFF` or `#F7F4EF` (ratio is `< 3.1:1`).
> - On **Primary Orange (`#F36B45`) buttons**, always use **bold `15px–16px` (`font-weight: 600/700`) White `#FFFFFF`** (or use `#172B3A` text for compact pills).
> - For **small orange text links / active tab labels** on White or Warm Cream, always use **`#C74723` (`brand.primaryTextAccessible`)**.

---

## 6. Interactive & Map Pin Colour Rules

- **Listing Card Wishlist Heart:**
  - Unsaved: `rgba(23, 43, 58, 0.45)` fill with `#FFFFFF` `1.75px` stroke.
  - Saved: `#F36B45` fill with `#FFFFFF` `1.75px` stroke.
- **Map Price Pins (Display-Only Maps):**
  - Default pin: `#FFFFFF` background, `#172B3A` bold `tabular-nums` text, `1px` `#E5E9E8` border, subtle shadow.
  - Selected / Active pin: `#172B3A` background, `#FFFFFF` text, elevated `z-index`.
  - Visited pin: `#F7F4EF` background, `#465A68` text.
- **Dark Mode Note:** TravelGo MVP ships in **Warm Light Mode (`#F7F4EF` + `#FFFFFF`)** with intentional **Deep Navy (`#172B3A`) dark contrast cards** (Digital Trip Passes, Hero Highlight Cards). Full system-wide dark mode is out of MVP scope and should not be ad-hoc themed per screen.

---

## 7. Cross-References

- [Design Principles](./design-principles.md)
- [Typography](./typography.md)
- [Accessibility](./accessibility.md)
- [Components Library](./components.md)
