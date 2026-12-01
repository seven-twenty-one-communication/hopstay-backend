---
applyTo: "packages/design-tokens/**"
---

# Design Tokens Package Instructions (`packages/design-tokens/**`)

1. **Single Source of Truth:**
   - `@travellgo/design-tokens` exports platform-agnostic primitive and semantic design tokens consumed by both `apps/web` and `apps/mobile`.
   - Keep zero platform-specific imports (`react-native`, `next`, `window`, `document`) inside this package.

2. **Approved TravelGo Brand Palette:**
   - Authoritative brand colours defined in `docs/design-system/colour-system.md`:
     - Primary Orange: `#F36B45` (Accessible small text `#C74723`, Soft `#FDECE7`, Hover `#DF5731`)
     - Deep Navy: `#172B3A` (Soft `#2C4355`)
     - Warm Cream: `#F7F4EF`
     - Soft Grey: `#E5E9E8`
     - White: `#FFFFFF`
   - Any migration from legacy `#BC654A` / `#19382F` / `#F7F5F0` tokens must update both `apps/web` and `apps/mobile` references consistently and pass `npm run validate`.

3. **Token Categories & Type Safety:**
   - Export strongly typed `as const` objects for `colors`, `spacing` (8pt scale), `radii`, `typography`, `elevation`, `motion`, and `brand`.
   - Keep numeric spacing/radii/font sizes as raw numbers (`number`) so React Native `StyleSheet` and Web CSS/Tailwind generators can consume them cleanly.
