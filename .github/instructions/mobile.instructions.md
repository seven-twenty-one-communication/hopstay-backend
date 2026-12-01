---
applyTo: "apps/mobile/**"
---

# Mobile App Instructions (`apps/mobile` — Expo / React Native)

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
   - Map display uses native Maps SDK strictly for rendering TravelGo-owned DB pins (stays, rental hubs, curated landmarks). Never call paid Google Places Search APIs.
   - Use Expo Haptics thoughtfully (`Light` on wishlist/filter, `Success` only after backend-confirmed booking, `Error` on validation/conflict).

5. **Accessibility:**
   - Set `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` on all custom touchables, tabs, and heart buttons.
   - Use `fontVariant: ['tabular-nums']` on all `₹` price `Text` nodes.
