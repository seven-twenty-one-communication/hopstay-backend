# Mobile Navigation Architecture & Deep-Link Specification

> **Document Scope:** Navigation hierarchy, exact 5-tab bottom navigation bar, stack transitions, authentication gating, and deep-link routing for the HopStay mobile app.  
> **Related Docs:** [Mobile Overview](./mobile-overview.md) · [Explore](./explore-screen.md) · [Ask Me](./ask-me.md) · [Wishlist](./wishlist.md) · [Trips](./trips.md) · [Profile](./profile-and-settings.md)

---

## 1. Primary Bottom Navigation Bar (Mandatory Tab Order)

The mobile app displays a persistent bottom navigation bar on all 5 root tab screens. Tabs MUST appear in this **exact left-to-right order**:

### Current React Native build behavior
- Tab 1 opens the HopStay discovery feed; destination, stay, and rental detail pages are pushed on its stack.
- The Home destination autocomplete can open a destination guide, whose current stay and rental results link to stay details or rental enquiries. Selected Home dates and guest count follow a stay through details to checkout; they do not represent confirmed availability.
- The bottom bar is hidden for destination/stay details, rental enquiry, checkout, and the OTP auth overlay. Switching tabs returns Explore to its root feed.
- Guests can browse and use Ask Me. Trips and synced Wishlist data show an OTP sign-in prompt; guest wishlist drafts are not stored.
- Protected actions open OTP auth without unmounting the current screen. After signing in, the traveller returns to the same screen and must repeat the action.
- Checkout creates a backend reservation request only. `AWAITING_PAYMENT` is never presented as confirmed, and this build does not process payment.
- After a reservation response, Checkout provides a direct route to Trips so the backend-reported reservation status can be reviewed.

| Position | Tab Label | Route Name | Icon (Inactive / Active) | Default Destination | Auth Required to View Tab? |
|---|---|---|---|---|---|
| **1** | **Explore** | `ExploreTab` | Compass / Filled Compass | Explore Home feed | No (Guest browse allowed) |
| **2** | **Ask Me** | `AskMeTab` | Sparkle Chat / Filled Sparkle Chat | Ask Me AI Concierge | No (Guest trial allowed; history sync requires sign-in) |
| **3** | **Wishlist** | `WishlistTab` | Heart Outline / Filled Heart | Saved Stays & Local Services | Soft gate (shows sign-in prompt if guest, or local draft saves) |
| **4** | **Trips** | `TripsTab` | Suitcase / Filled Suitcase | Upcoming / Past / Cancelled Trips | Soft gate (shows sign-in CTA for bookings if guest) |
| **5** | **Profile** | `ProfileTab` | User Circle / Filled User Circle | Traveller Profile & Settings | Soft gate (guest view shows Sign In + Help + Legal) |

### Visual & Active State Rules
- **Bar Background:** White (`#FFFFFF`) with `1px` top border in Soft Grey (`#E5E9E8`) and subtle elevation shadow (`0 -2px 10px rgba(23, 43, 58, 0.05)`).
- **Bar Height:** `60dp` + device bottom safe-area inset.
- **Active Tab State:**
  - Icon: Primary Orange (`#F36B45`), filled variant, subtle scale spring (`1.0 -> 1.08 -> 1.0`).
  - Label: `11sp` SemiBold (`600`), Primary Orange (`#F36B45`).
  - Active indicator pill (optional subtle top pill or icon tint): `2px` top bar or soft `#F36B45` at `10%` tint behind icon, never crowding label.
- **Inactive Tab State:**
  - Icon: Deep Navy at `60%` opacity (`rgba(23, 43, 58, 0.60)`), outline stroke (`1.75px`).
  - Label: `11sp` Medium (`500`), `rgba(23, 43, 58, 0.65)`.
- **Badge Support:**
  - **Trips Tab:** Optional Primary Orange (`#F36B45`) dot when a check-in is within 24 hours.
  - **Profile Tab:** Numeric badge (`#F36B45` circle, `#FFFFFF` text) for unread notifications if Bell is nested in Profile/Explore header.
- **Tab Re-Tap Behaviour:**
  - Tapping the already-active tab pops that tab's nested stack back to root; tapping again at root smoothly scrolls the main feed to top.
- **Tab Bar Visibility:**
  - **Visible** on the 5 root tab screens and sub-listing hubs where quick tab switching aids comparison (e.g., Wishlist collections).
  - **Hidden** on immersive transactional or full-screen flows: Authentication/Onboarding, Search Modal, Property Details, Booking Flow, Payment Flow, Full-Screen Gallery, Map Expanded View, Cancellation Confirmation, and In-App WebView/Legal reader.

---

## 2. Full Navigation Graph

```mermaid
flowchart TD
    Root["App Launch"] --> Splash["Splash Screen"]
    Splash -->|First Launch| Onboarding["Welcome & 3-Slide Onboarding"]
    Splash -->|Returning Guest / Signed-In| MainTabs["Main 5-Tab Shell"]
    Onboarding -->|Continue as Guest| MainTabs
    Onboarding -->|Sign In / Sign Up| AuthStack["Phone / Email OTP Auth Stack"]
    AuthStack -->|OTP Verified| MainTabs

    MainTabs --> T1["1. Explore"]
    MainTabs --> T2["2. Ask Me"]
    MainTabs --> T3["3. Wishlist"]
    MainTabs --> T4["4. Trips"]
    MainTabs --> T5["5. Profile"]

    T1 --> SearchModal["Search & Discovery Modal"]
    T1 --> Results["Search Results (List / Map)"]
    T1 --> LocalServices["Local Services Hub"]
    SearchModal --> Results
    Results --> PropDetail["Property Details"]
    T2 -->|Verified Card Tap| PropDetail
    T2 -->|Local Service Tap| LocalServiceDetail["Local Service Vendor Detail"]
    T3 -->|Saved Stay Tap| PropDetail
    T3 -->|Saved Service Tap| LocalServiceDetail

    PropDetail -->|Reserve CTA| AuthGate{"Authenticated?"}
    AuthGate -->|No| AuthModal["Auth Modal (Returns to Checkout)"]
    AuthModal --> BookingFlow["Booking Flow"]
    AuthGate -->|Yes| BookingFlow
    BookingFlow --> PaymentFlow["Payment Flow"]
    PaymentFlow -->|Confirmed| TripDetail["Booking Detail (Trips Stack)"]

    T4 --> TripDetail
    TripDetail --> CancelFlow["Cancellation Flow"]
    TripDetail --> SupportFlow["Help & Support"]

    T5 --> AccountSettings["Account Settings"]
    T5 --> Notifications["Notifications Inbox"]
    T5 --> SupportFlow
    T5 --> Legal["Privacy Policy & T&C"]
```

---

## 3. Authentication Gating & Return-to-Intent

HopStay follows a **Browse-First, Sign-In-at-Intent** pattern to maximize conversion:
- **Open without Sign-In:** Splash (skip), Onboarding (skip), Explore, Search & Discovery, Search Results, Property Details, Local Services discovery, Ask Me (limited anonymous session), Legal pages, Help FAQ.
- **Auth Required (with seamless post-OTP resume):**
  - Proceeding from Property Details `Reserve` into `Booking Review / Lock` (or submitting Guest Details & Payment).
  - Syncing Wishlist across devices (optional local save allowed for guest, prompts sign-in to sync or persist).
  - Viewing `Trips` booking history or downloading GST invoices.
  - Submitting a Support ticket tied to a booking or updating Profile settings.
- **Return-to-Intent Contract:** When an unauthenticated user triggers a protected action (e.g., tapping `Reserve` on *Casa Vagator Villa, Goa* for `12–15 Dec`), the app stores `pendingIntent = { route: "BookingFlow", params: { propertyId, checkIn, checkOut, guests, roomId } }` in memory, presents the Auth modal, and immediately resumes `BookingFlow` after OTP verification.

---

## 4. Deep-Link & Universal Link Routing

HopStay supports custom scheme `hopstay://` and HTTPS Universal/App Links (`https://hopstay.com/...` and `https://app.hopstay.com/...`).

| Pattern | Target Screen | Behaviour & Parameters |
|---|---|---|
| `/explore` | `ExploreTab` | Focuses Tab 1 root |
| `/search?city=Goa&checkIn=2026-12-18&checkOut=2026-12-21&guests=2` | `SearchResults` | Opens Tab 1 stack at Search Results with pre-applied query |
| `/stays/{propertySlugOrId}` | `PropertyDetails` | Opens stay page; supports `checkIn`, `checkOut`, `guests` query params |
| `/services?city=Jaipur&category=SCOOTER` | `LocalServices` | Opens Local Services directory filtered by city & category |
| `/services/{vendorId}` | `LocalServiceDetail` | Opens specific local rental/transport vendor sheet |
| `/ask-me?prompt=...` | `AskMeTab` | Focuses Tab 2 and optionally pre-fills/submits prompt |
| `/wishlist` | `WishlistTab` | Focuses Tab 3 |
| `/trips` | `TripsTab` | Focuses Tab 4 (prompts sign-in if logged out, then opens Trips) |
| `/trips/{bookingId}` | `BookingDetails` | Opens specific booking (requires matching authenticated user) |
| `/notifications` | `NotificationsInbox` | Opens Notifications screen (Profile stack) |
| `/support?bookingId={id}` | `SupportScreen` | Opens Support with booking context attached |
| `/legal/privacy` / `/legal/terms` | `LegalDocumentScreen` | Opens Privacy Policy or Terms & Conditions |

### Deep-Link Security & Fallback Rules
- Never trust raw query parameters for prices or discounts; always fetch canonical amounts from the backend.
- If a deep link targets an expired or unavailable property (`404` / `410`), navigate cleanly to `SearchResults` for that destination with a gentle banner: *"That stay isn't available right now — here are similar stays nearby."*
- If a user taps a `/trips/{bookingId}` push notification while signed out, hold the deep link until OTP login completes, verify ownership on the backend, and redirect to the booking detail screen.
