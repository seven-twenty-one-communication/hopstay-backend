# Notifications Screen Specification

> **Document Scope:** In-app Notification Inbox, notification categories (Bookings/Trips, Payment/Refunds, Price/Wishlist Alerts, Local Service Enquiries, Account/Security), push notification routing, and notification preference toggles.  
> **Related Docs:** [Profile & Settings](./profile-and-settings.md) · [Explore](./explore-screen.md) · [Trips](./trips.md) · [Navigation](./navigation.md)

---

## 1. Screen Purpose
Keep travellers reliably informed about time-sensitive trip updates (booking confirmations, check-in reminders, refund status, host updates, and local vendor enquiry responses) through a clean, actionable in-app inbox and clear opt-in controls.

## 2. Target User
- Signed-in travellers receiving transactional trip alerts or optional travel updates.
- Users checking missed push notifications inside the app.

## 3. Entry Points
- Tapping the **Bell icon** on **Explore** header.
- Tapping **Notifications** tile on **Profile & Settings**.
- Tapping an OS Push Notification when app is backgrounded/closed (routes directly via deep link or opens Inbox).
- Deep link `travellgo://notifications`.

## 4. Layout & Visual Hierarchy

### 4.1 Notifications Inbox Screen
1. **Top App Bar (`#FFFFFF`, `1px` `#E5E9E8` bottom border):**
   - Back arrow (`44×44pt`), Title: *"Notifications"* (`18sp` SemiBold `#172B3A`).
   - Right actions: `Mark all read` text button (`#F36B45`, disabled when 0 unread) + Gear icon (`Preferences`).
2. **Category Filter Chips (`#FFFFFF` horizontal bar):**
   - `All`, `Trips & Bookings`, `Payments & Refunds`, `Offers & Ideas`.
3. **Notification Feed List (`#F7F4EF` canvas):**
   - **Unread Item:** `#FFFFFF` background with subtle `3px` left border in Primary Orange (`#F36B45`) and `#F36B45` unread dot.
   - **Read Item:** `#FFFFFF` / `#F7F4EF` muted surface with no dot.
   - **Card Content:**
     - Left `40×40px` circular category icon (`Suitcase` for Trips, `IndianRupee` for Refunds, `Sparkles` for Ask Me/Wishlist, `Shield` for Security).
     - Title (`15sp` SemiBold `#172B3A`): e.g., *"Check-in tomorrow at Mewar Courtyard Haveli"*
     - Body (`13sp` `#172B3A` at `80%`): *"Your 3-night Udaipur stay begins 18 Dec at 2:00 PM. View directions & check-in pass."*
     - Timestamp (`12sp` muted): *"2h ago"* (or `"12 Dec, 11:16 AM"`).

### 4.2 Notification Preferences Sheet / Sub-Screen
- Grouped switches (`#F36B45` active track):
  - **Essential Trip & Payment Alerts** (Booking confirmations, check-in codes, refund updates — Push + SMS/Email, locked ON for safety with informational caption *"Required for booking reliability"*).
  - **Local Service Enquiry Updates** (Push / WhatsApp toggle).
  - **Wishlist Price & Availability Alerts** (Push toggle).
  - **Travel Ideas & Seasonal Offers** (Push / Email / WhatsApp opt-in toggles — unchecked/respectful consent).

## 5. Components
- `NotificationsHeaderBar` (`Mark all read` + `Settings` gear)
- `NotificationCategoryFilterBar`
- `NotificationInboxCard`
- `OsPushPermissionPromptCard` (shown inline if OS push notifications are disabled for a signed-in user with an upcoming trip)
- `NotificationPreferencesList`

## 6. User Interactions
- **Tap Notification Card:** Marks notification as read immediately (`optimistic` + API call) and navigates to its `actionDeepLink` (e.g., `travellgo://trips/{bookingId}`, `travellgo://wishlist`, or `travellgo://services/{vendorId}`).
- **Tap `Mark all read`:** Clears all unread dots and resets Explore/Profile badge counts to `0`.
- **Swipe Left on Notification (optional):** `Mark read` or `Dismiss`.
- **Pull-to-Refresh:** Fetches newest notifications.
- **Tap `Enable Push Notifications` Banner:** Requests OS notification permission (`POST_NOTIFICATIONS` on Android 13+, `UNUserNotificationCenter` on iOS) or opens OS App Settings if previously permanently denied.

## 7. Navigation Behaviour
- Pushed onto Explore or Profile stack (tab bar hidden).
- Tapping a notification transitions to the target screen (`BookingDetails`, `RefundTracker`, `PropertyDetails`, `LocalServiceDetail`).
- Back returns to Explore or Profile cleanly.

## 8. Data Required
- Notification items (`notificationId`, `category: "TRIP" | "PAYMENT" | "ENQUIRY" | "PROMO" | "SECURITY"`, `title`, `body`, `createdAt`, `isRead`, `deepLinkUrl`).
- Unread count (`integer`).
- User notification preferences (`pushTrips`, `pushEnquiries`, `pushWishlistAlerts`, `pushMarketing`, `whatsappOptIn`, `emailMarketing`).
- Device push registration token (`fcmToken` / `apnsToken`, `platform`, `appVersion`).

## 9. Proposed API Dependencies
All Notification endpoints below are **Proposed API Contract (Not Yet Implemented)**:
1. `GET /api/v1/notifications?category={ALL|TRIP|PAYMENT|PROMO}&cursor={token}` *(Proposed API Contract — Not Yet Implemented)*
2. `GET /api/v1/notifications/unread-count` *(Proposed API Contract — Not Yet Implemented)*
3. `PATCH /api/v1/notifications/{notificationId}/read` *(Proposed API Contract — Not Yet Implemented)*
4. `POST /api/v1/notifications/mark-all-read` *(Proposed API Contract — Not Yet Implemented)*
5. `GET /api/v1/notifications/preferences` & `PUT /api/v1/notifications/preferences` *(Proposed API Contract — Not Yet Implemented)*
6. `POST /api/v1/notifications/devices` *(Proposed API Contract — Not Yet Implemented)* — Registers/refreshes push token post-login and removes token on logout.

## 10. Loading State
- 5 clean rectangular card skeletons (`#E5E9E8` shimmer) on `#F7F4EF` canvas.

## 11. Empty State
- **Zero Notifications:**
  - Bell illustration + *"You're all caught up"*
  - Subtext: *"Booking confirmations, refund updates, and check-in reminders will appear here."*
- **Guest User Tapping Bell on Explore:**
  - *"Sign in to view your notifications"* + `Sign In with OTP` (`#F36B45`) + option to review OS push status.

## 12. Error State
- **Inbox Fetch Error:** Show retry card (`"Couldn't load notifications"` + `Retry` button).
- **Preference Toggle Failure:** Revert switch cleanly and show `"Couldn't save preference. Please try again."`

## 13. Success State
- Clear chronological inbox with instant read-state feedback, accurate unread badges across Explore/Profile, and deep-link navigation to exact trip or refund views.

## 14. Validation Rules
- Deep links inside notification payloads are validated against TravelGo's internal route allowlist before navigating (never open arbitrary external URLs from push payload).
- Push token MUST be disassociated from user account on **Logout** so next user on a shared device never receives prior user's booking alerts.

## 15. Accessibility
- Each card announces read status clearly: `"Unread notification. Check-in tomorrow at Mewar Courtyard Haveli. 2 hours ago."`.
- Preference toggles announce switch state and category description.

## 16. Responsive Behaviour
- **Phones:** Single-column list (`16px` horizontal padding).
- **Tablets (`>= 768px`):** Centered feed (`620px` max width) over `#F7F4EF` background.

## 17. Acceptance Criteria
- [ ] Displays categorized notification inbox with visual unread indicators (`#F36B45`) and `Mark all read`.
- [ ] Tapping a notification marks it read and deep-links to the relevant booking, refund, stay, or local service screen.
- [ ] Notification Preferences separate essential transactional alerts from optional marketing/wishlist alerts.
- [ ] Device push token registers cleanly on sign-in and deregisters on logout.
- [ ] Handles guest, empty, offline, and OS-permission-denied states gracefully.
