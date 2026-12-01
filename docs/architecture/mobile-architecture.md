# Indian Travelgo — Mobile Architecture (React Native + Expo)

**Document Status:** Architecture & API Handoff Baseline  
**Target Workspace:** `apps/mobile` (`React Native 0.88.1`, `Expo ~58.0.26`, `React 19.3.0`, `TypeScript`)  
**Platforms:** Android (primary Indian market priority, API 24+) & iOS (iOS 15+)

---

## 1. Navigation Topology & 5-Tab Shell

Mobile navigation uses React Navigation (Native Stack + Bottom Tabs) or Expo Router configured around the **mandatory 5 primary bottom tabs in exact order**:

| Order | Tab Name | Icon Concept | Primary Screen | Badge / Dynamic Behaviour |
|:---:|---|---|---|---|
| **1** | **Explore** | Compass / Search | Explore Home (Search pill, category chips, destination rails, featured stays, map/list toggle) | Default initial route |
| **2** | **Ask Me** | Sparkle / Chat Bubble | Ask Me Grounded AI Concierge (threads, structured cards, quick-reply chips) | Shows unread prompt chip when deep-linked from a destination |
| **3** | **Wishlist** | Heart | Saved Stays & Destinations (collections by city, e.g., *"Goa Weekend"*) | Count badge hidden when 0; prompts sign-in if guest |
| **4** | **Trips** | Suitcase / Ticket | Upcoming, Ongoing, Past & Cancelled Bookings + Local Rental Passes | Highlight dot when a booking has upcoming check-in (<48h) |
| **5** | **Profile** | User Circle | Account, Preferences, Language, Partner/Vendor Onboarding Entry, Support, Legal | Shows partner/vendor mode switcher if role granted |

### Modal & Push Stacks (Outside Bottom Tabs)
- **Search Modal Stack:** Destination autocomplete -> Date range picker -> Guests & stay type -> Results List/Map.
- **Property Detail & Checkout Stack:** Property Details -> Gallery Lightbox -> Price Breakdown & Guest Note -> Payment Sheet -> Backend-Verified Confirmation.
- **Auth Bottom Sheet / Modal:** Email or `+91` Phone OTP sign-in (triggered contextually on Wishlist save, Checkout, Ask Me save, or Profile — **guest browsing of Explore and Property Details requires zero sign-in**).
- **Onboarding Stacks (Separate Flows):**
  - *Accommodation Partner Onboarding Wizard* (`ROLE_HOST`)
  - *Local Rental Vendor Onboarding Wizard* (`ROLE_VEHICLE_PROVIDER`)

---

## 2. Mobile Module & Directory Structure (Target)

```text
apps/mobile/src/
├── app/                  # Providers (QueryClient, Theme, Auth, SafeArea, NavigationContainer)
├── navigation/           # RootNavigator, MainTabs (Explore, AskMe, Wishlist, Trips, Profile)
├── features/
│   ├── auth/             # OTP request/verify screens, SecureStore session adapter
│   ├── explore/          # Search pill, categories, horizontal destination & stay rails, map toggle
│   ├── search/           # Filters bottom sheet, Map/List split, sorting
│   ├── property/         # Gallery carousel, amenities, host card, availability calendar, reviews
│   ├── booking/          # Price breakdown, Redlock countdown timer, payment handoff, confirmation
│   ├── askme/            # Chat stream, clarifying chips, structured card renderers
│   ├── wishlist/         # Saved stays, city folders
│   ├── trips/            # Booking cards, itinerary details, cancellation sheet, support entry
│   ├── vendors/          # Local scooter/bike/car vendor browse & details
│   ├── onboarding/       # Separate PartnerWizard & LocalVendorWizard flows
│   └── profile/          # Profile edit, notifications settings, consent toggles
├── components/           # Shared TravelGo UI primitives (Button, Card, Skeleton, Badge, BottomSheet)
├── services/             # ApiClient, ImageUpload (S3 presigned), LocationPermission, Push (FCM)
└── utils/                # INR paise formatter, IST date helpers, validation schemas
```

---

## 3. Native Platform Integrations & Boundaries

| Capability | Mobile Implementation Plan | Status & Constraints |
|---|---|---|
| **Maps Rendering** | `react-native-maps` (Google Maps SDK on Android/iOS) | **Unconfigured Requirement** (API keys pending). **Display-only:** render custom `#172B3A` / `#F36B45` price-pill markers and destination bounds; disable POI click-through to Google Places; zero Places/Directions/Geocoding API calls. |
| **Token Storage** | `expo-secure-store` (Keychain on iOS, EncryptedSharedPreferences on Android) | Stores refresh token & session metadata; access JWT kept in memory. |
| **Media Upload** | `expo-image-picker` + `expo-image-manipulator` (client resize/compress to <= 1600px JPEG/WebP) + direct `PUT` to S3 presigned URL | Optimizes bandwidth on 4G/5G Indian mobile networks during partner/vendor onboarding. |
| **Push Notifications** | Firebase Cloud Messaging (`@react-native-firebase/messaging` or `expo-notifications` with FCM) | **Unconfigured Requirement.** Deep-links notifications (`travellgo://trips/{bookingId}`) directly to canonical screens. |
| **Payment Checkout** | Payment Gateway Native SDK / UPI Intent Launcher | **Unconfigured Requirement.** App receives `orderId` from backend, invokes gateway, then polls `GET /api/v1/bookings/{id}` — never trusts SDK success callback alone. |
| **Deep Linking** | Universal Links (`https://travellgo.in/stays/{id}`) & Custom Scheme (`travellgo://`) | Handled by React Navigation linking config; supports sharing stays via WhatsApp. |

---

## 4. Mobile Performance & Indian Network Resilience

1. **Skeleton-First Loading:** Every list/detail screen renders Warm Cream (`#F7F4EF`) + Soft Grey (`#E5E9E8`) Scapia-style shimmer skeletons immediately on navigation.
2. **Image Optimization:** Progressive image loading (`expo-image`) with blurhash placeholders and responsive CloudFront widths (`w=400` cards, `w=1200` gallery).
3. **Offline Read Cache:** TanStack Query persists upcoming **Trips** (booking reference, property address, host contact, check-in instructions) in `MMKV` / `AsyncStorage` so travellers in low-connectivity hill stations (e.g., Old Manali, Spiti, remote Goa) can always view confirmed trip details.
4. **60fps List & Map Interactions:** Use `FlashList` for property feeds and bottom-sheet gestures (`@gorhom/bottom-sheet`) synchronized with map marker selection.

---

## 5. Cross-References

- [Frontend Architecture](frontend-architecture.md)
- [Web Architecture](web-architecture.md)
- [Mobile Testing Strategy](../testing/mobile-testing.md)
- [Accessibility Testing](../testing/accessibility-testing.md)
