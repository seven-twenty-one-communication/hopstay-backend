# TravelGo Icons and Imagery

**Objective:** Crisp, lightweight iconography and authentic Indian travel photography with fast load times on mobile networks.

---

## 1. Iconography System

### 1.1 Icon Library Standard
- **Web (`apps/web`) & Mobile (`apps/mobile`):** Standardize on **`lucide-react` / `lucide-react-native`** (1.75px–2px stroke, rounded caps & joins) for clean, Airbnb-grade geometric clarity and small bundle footprint.
- **Custom Brand / Category Icons:** Only for TravelGo's logo mark and India-specific stay/ride category illustrations (e.g., *Haveli / Heritage*, *Houseboat*, *Homestay*, *Scooter*, *Royal Bike*), authored as clean SVG components in `#172B3A` / `#F36B45`—never copied from third-party apps.

### 1.2 Icon Sizes & Stroke Rules
| Size | Usage | Touch Target Wrapper |
|---|---|---|
| `14px` | Inline star rating (`★`), tiny metadata badges | Non-interactive |
| `16px` | Inline text button icons, amenity chips, input leading icons | Non-interactive or inside `44px` button |
| `20px` | Search bar icons, category rail icons, dropdown chevrons | `44px` if clickable |
| `24px` | Bottom Navigation tabs, Top App Bar back/share/heart, modal close (`X`) | Minimum `44px × 44px` (`48dp` recommended) |
| `48px–64px` | Empty state / Error state hero icon badges | Non-interactive |

### 1.3 Accessibility Icon Pairing
- Never rely on an icon alone for critical meaning on action bars without either a visible label (e.g., Bottom Nav tabs always show label + icon) or an explicit `aria-label` / `accessibilityLabel` (e.g., Wishlist heart: `"Save Goa Villa to Wishlist"` / `"Remove Goa Villa from Wishlist"`).

---

## 2. Photography & Media Standards

### 2.1 Aspect Ratios & Containers
| Surface | Aspect Ratio | Corner Radius | Notes |
|---|---|---|---|
| `StayCard` / `VendorCard` | `4:3` | `16px` | Consistent across Explore, Search, Wishlist, and Ask Me carousels. |
| `DestinationCard` (Grid) | `4:5` or `16:10` | `16px` | Editorial portrait/landscape with bottom gradient scrim. |
| Property Detail Hero (Mobile) | `4:3` or `16:10` | `0px` (edge-to-edge) | Swipeable gallery with `"1 / 8"` counter pill bottom-right (`#172B3A` 75% opacity). |
| Property Detail Bento Grid (Desktop) | 1 Large (`1:1`/`4:3`) + 4 Small (`4:3`) | `16px` outer corners | Airbnb-style 5-photo mosaic + `"Show all photos"` button bottom-right. |
| Partner / Host Avatar | `1:1` circle | `9999px` | `40px` or `56px` diameter; fallback initials badge (`#172B3A` bg, `#FFFFFF` text) if no photo uploaded. |

### 2.2 Image Optimization & Network Resilience
- **Formats:** Serve WebP / AVIF on Web via `next/image` and optimized progressive JPEG/WebP thumbnails on Mobile (`400w`, `800w`, `1200w` breakpoints).
- **Blurhash / Dominant Cream Placeholder:** Show `#E5E9E8` or subtle Warm Cream shimmer while downloading—never harsh black boxes or broken image alt-text icons.
- **Broken Image Fallback:** Render a calm `#F7F4EF` / `#E5E9E8` placeholder with a subtle camera/mountain outline icon (`#637582`) so broken partner photo URLs never break card layout.

---

## 3. Map Visual Styling (Zero-Paid-Places Compliant)

- **Display Only:** Web uses free open tile rendering (e.g., Leaflet + OSM/styled vector tiles) and Mobile uses native Map SDK display only—**zero Google Places Search, Nearby Search, or Place Details API calls in MVP**.
- **Marker Styling:**
  - **Stay Price Pin:** `#FFFFFF` pill (`padding: 4px 10px`, `radius: 9999px`, `12px` Bold `#172B3A` `tabular-nums`, e.g., `₹4,200`), `#172B3A` fill + `#FFFFFF` text when selected.
  - **Rental Hub Pin:** `#172B3A` or `#F36B45` circular scooter/car pin (`32px`), enlarges to `38px` when tapped.
  - **Destination Landmark Pin (TravelGo-owned DB):** Subtle `#F7F4EF` pin with `#172B3A` border (e.g., *Baga Beach*, *Hawa Mahal*, *Lake Pichola*).

---

## 4. Cross-References

- [Brand Guidelines](./brand-guidelines.md)
- [Colour System](./colour-system.md)
- [Components Library](./components.md)
- [Location & Maps Architecture](../01_architecture/LOCATION-AND-MAPS.md)
