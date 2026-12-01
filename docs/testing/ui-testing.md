# Indian Travelgo — UI & Design System Testing Strategy

**Document Status:** Testing & QA Specification  
**Scope:** Visual fidelity, `@travellgo/design-tokens` compliance, component states, and cross-platform UI consistency across Mobile (`apps/mobile`) and Web (`apps/web`).

---

## 1. Design Token & Palette Verification

All UI components must be audited against the **Approved TravelGo Colour Palette** (and verify that legacy `#BC654A` / `#19382F` tokens in `packages/design-tokens` have been migrated):

| Token Check | Expected Hex | Verification Targets |
|---|---|---|
| Primary Orange | `#F36B45` | Primary CTA buttons, active bottom tab icon/label, selected filter badge, active map price pill |
| Deep Navy | `#172B3A` | Headings, body primary text, verified stay badge text, top navigation labels |
| Warm Cream | `#F7F4EF` | Screen canvas background, destination spotlight sections, empty-state illustration backdrop |
| Soft Grey | `#E5E9E8` | Card 1px borders, divider hairlines, disabled button fills, skeleton shimmer base |
| White | `#FFFFFF` | Listing cards, Search Pill, modal sheets, checkout price breakdown card |

### Forbidden UI Elements Audit
- Zero references to third-party brands (Airbnb, Scapia) or logos/assets.
- Zero credit card promos, reward coins, or financial lending UI widgets.
- Zero Aadhaar/PAN/selfie KYC prompts in ordinary traveller sign-up or booking screens.

---

## 2. Component & State Coverage Matrix

Every reusable UI primitive and feature card must have automated or visual regression tests across **all 5 UI states**:

| Component | Default | Loading (Skeleton) | Empty | Error | Interactive / Selected |
|---|---|---|---|---|---|
| **Search Pill** | Placeholder `"Search Goa, Jaipur, Udaipur..."` | N/A | Shows curated India chips | Invalid date range inline tooltip | Expands Search Modal / Popover |
| **Listing Card** | Photo, INR/night (`₹3,499`), rating, city | `#E5E9E8` shimmer blocks matching exact card height | `"No stays match these filters"` + Reset CTA | Image fallback placeholder on CDN 404 | Heart toggle animates; card press scales `0.98` |
| **Price Breakdown Card** | Itemized nights + fees + GST + Total `₹` | Skeleton lines while `pricing/quote` runs | Prompt `"Select dates to see total"` | `"Dates unavailable"` banner with alternative date CTA | Expand/collapse tax & fee info sheet |
| **Ask Me Block Renderer** | Conversational text + grounded cards | Pulsing 3-dot + skeleton stay cards | Suggested India prompts (`"Weekend in Manali"`) | Graceful fallback to curated DB stays | Quick-reply chips append message & disable repeat tap |
| **Map Price Pin** | `#FFFFFF` pill, `#172B3A` text (`₹2,499`) | Pins fade in after bounds query | `"No stays in this map area"` toast | Map tile fallback banner; list remains usable | `#F36B45` fill, `#FFFFFF` text, opens preview card |

---

## 3. INR Formatting & Typography Tests

- Verify `formatInrFromPaise(249900)` renders `₹2,499` (Indian `en-IN` lakh/crore grouping: `formatInrFromPaise(12500000)` -> `₹1,25,000`).
- Verify long Indian property titles (e.g., `"Heritage Courtyard Haveli Near City Palace, Old City Udaipur"`) truncate cleanly at 2 lines (`ellipsizeMode="tail"` / `line-clamp-2`) without pushing price or rating off-card.
- Verify font scaling at `1.0x`, `1.3x`, and `1.5x` without overlapping labels in the 5-tab bottom bar or checkout summary.

---

## 4. Tooling & Execution

- **Component Unit Tests:** React Testing Library (`@testing-library/react` / `@testing-library/react-native`).
- **Visual Regression:** Storybook / Playwright visual snapshots at `375x812` (Mobile Web), `768x1024` (Tablet), and `1440x900` (Desktop).
- **CI Gate:** Typecheck (`tsc --noEmit`), lint, and component snapshot tests must pass before merge.

---

## 5. Cross-References

- [Mobile Testing Strategy](mobile-testing.md)
- [Web Testing Strategy](web-testing.md)
- [Accessibility Testing](accessibility-testing.md)
