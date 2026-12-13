---
applyTo: "apps/mobile/**"
---

# Mobile App Instructions (`apps/mobile` — Expo / React Native)

## Approved Mobile Brand and Design System
- The visible mobile application brand is **HOPSTAY**. Use Hopstay in app display names, screen copy, accessibility labels, and branded assets.
- Preserve technical identifiers such as package names, bundle IDs, URL schemes, API paths, and database identifiers unless a separate migration explicitly requires changing them.
- Follow the approved Hopstay Stitch palette and typography in `apps/mobile/src/theme/stitch.ts`: terracotta `#A6331B`, pine `#2C694E`, teal `#00647D`, warm surface `#FBF9F6`, Outfit, Hanken Grotesk, and Reddit Mono.
- These mobile-only brand and visual rules take precedence over shared HopStay palette guidance; do not apply them to web or backend projects.

1. **Navigation & Tab Order:**
   - Enforce the exact 5-tab Guest Bottom Navigation order:
     1. `Explore`
     2. `Ask Me`
     3. `Wishlist`
     4. `Trips`
     5. `Profile`
   - Hide the bottom tab bar on full-screen transactional flows (OTP auth, checkout/payment, full-screen photo gallery).

2. **Thumb-Zone & Safe Area Ergonomics:**
   - Wrap screens safely with `SafeAreaView` / `useSafeAreaInsets`.
   - Ensure all interactive targets are at least `44dp × 44dp` (`48dp` preferred) using `hitSlop` on compact icons (wishlist heart, close buttons, stepper `-`/`+`).
   - Primary sticky CTAs (`Reserve`, `Apply Filters`) belong at the bottom thumb zone (`>= 48dp` height).

3. **Performance & Lists:**
   - Use virtualized lists (`FlatList` / `FlashList` if present) with stable `keyExtractor`, memoized card items, and `4:3` image aspect ratios to prevent layout shifts.
   - Animate only `transform` and `opacity` with native driver / Reanimated worklets, respecting `AccessibilityInfo.isReduceMotionEnabled()`.

4. **Maps & Native Capabilities:**
   - Map display uses native Maps SDK strictly for rendering HopStay-owned DB pins (stays, rental hubs, curated landmarks). Never call paid Google Places Search APIs.
   - Use Expo Haptics thoughtfully (`Light` on wishlist/filter, `Success` only after backend-confirmed booking, `Error` on validation/conflict).

5. **Accessibility:**
   - Set `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` on all custom touchables, tabs, and heart buttons.
   - Use `fontVariant: ['tabular-nums']` on all `₹` price `Text` nodes.
