# Indian Travelgo — Mobile Testing Strategy (React Native + Expo)

**Document Status:** Testing & QA Specification  
**Target App:** `apps/mobile` (Android API 24+ & iOS 15+)

---

## 1. Test Pyramid & Tooling

| Layer | Scope | Tooling | Execution Cadence |
|---|---|---|---|
| **Unit & Hook Tests** | Paise/INR utils, Zod schemas, TanStack Query hooks, Zustand stores | Jest + `@testing-library/react-native` | Every PR (CI) |
| **Navigation & Flow Tests** | 5-tab shell, modal stacks, OTP auth gate, checkout guard | RNTL + Mocked Navigation + MSW | Every PR (CI) |
| **E2E Native Flows** | Real Android/iOS build flows (Explore -> Stay -> Checkout -> Trips) | Maestro (YAML flows) or Detox | Nightly & Release Candidate |
| **Device & Network Matrix** | Low-end Android RAM/CPU, 3G/4G throttling, notch/gesture insets | BrowserStack / Firebase Test Lab + physical devices | Pre-Release |

---

## 2. Mandatory Mobile Test Suites

### 2.1 Bottom Navigation & Shell Integrity
1. Verify bottom tab bar renders **5 tabs in exact order**: `1. Explore`, `2. Ask Me`, `3. Wishlist`, `4. Trips`, `5. Profile`.
2. Verify active tab uses Primary Orange (`#F36B45`) and inactive tabs use `#172B3A` (with appropriate contrast).
3. Verify switching tabs preserves scroll position on `Explore` and `Ask Me` conversation state.
4. Verify safe-area bottom insets on iOS FaceID devices and Android gesture navigation bars.

### 2.2 Guest Browsing vs. Contextual OTP Auth
- Guest launches app -> lands directly on **Explore** without forced login wall.
- Guest searches `"Goa"`, opens `"Casa Anjuna Laterite Villa"` (Illustrative), checks availability calendar -> succeeds unauthenticated.
- Guest taps **Heart (Wishlist)** or **Reserve** -> Auth OTP bottom sheet opens (`Email` or `+91 Phone`), completes OTP verify, and **resumes original action** (saves property or enters Checkout).
- Confirm **zero Aadhaar, PAN, or selfie screens** appear in traveller registration.

### 2.3 Native Maps (Display-Only Enforcement)
- Toggle Explore/Search to Map View -> renders Google Maps native SDK with TravelGo backend price pins.
- Pan/zoom map -> triggers `GET /api/v1/properties/search` with bounding box; **network proxy verification confirms zero calls to `maps.googleapis.com/maps/api/place/*` or `geocode/*`**.
- Deny OS location permission -> app shows Warm Cream fallback banner with quick city chips (`Goa`, `Jaipur`, `Udaipur`, `Manali`, `Indore`) and does not crash or loop prompts.

### 2.4 Checkout, Payment Polling & Offline Trips
- Double-tap **Confirm & Pay** -> only one `POST /api/v1/bookings` sent with same `Idempotency-Key`.
- Simulate payment gateway SDK returning `"success"` while backend `GET /api/v1/bookings/{id}` still reports `PENDING_PAYMENT` -> app stays on `"Verifying payment..."` spinner and **does NOT show Booking Confirmed screen** until backend returns `CONFIRMED`.
- Enable Airplane Mode after booking confirmation -> open **Trips** tab -> cached booking reference (`TG-...`), masked/disclosed check-in address, and dates remain readable.

### 2.5 Separate Onboarding Flows & Media Upload
- Profile -> `"List your property"` opens **Accommodation Partner Onboarding** (`ROLE_HOST`).
- Profile -> `"Register as local rental vendor"` opens **Local Vendor Onboarding** (`ROLE_VEHICLE_PROVIDER`) displaying **free listing & 0% initial commission** notice and commercial yellow-plate attestation.
- Selecting > 10MB image or unsupported file type triggers client-side validation error before S3 presigned upload.

---

## 3. Target Device Matrix (India Priority)

| Tier | Representative Devices | Focus |
|---|---|---|
| **Budget Android (Critical)** | Redmi / Realme / Samsung M-series (3–4 GB RAM, Android 12–14) | `FlashList` scroll FPS, image memory footprint, cold start `< 3.0s` |
| **Mid/Flagship Android** | OnePlus / Pixel (Android 14–15) | Google Maps SDK gestures, UPI intent app switching & return lifecycle |
| **iOS** | iPhone SE (small screen `375pt`), iPhone 14/15/16 | Safe areas, Dynamic Type, Keychain `SecureStore`, Universal Links |

---

## 4. Cross-References

- [Mobile Architecture](../architecture/mobile-architecture.md)
- [UI Testing](ui-testing.md)
- [Edge Cases](edge-cases.md)
