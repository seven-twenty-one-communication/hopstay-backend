# TravelGo Components Library

**Scope:** Shared cross-platform UI contract for `apps/web` (Next.js + Tailwind CSS) and `apps/mobile` (React Native / Expo).  
**Palette:** `#F36B45` Primary Orange · `#172B3A` Deep Navy · `#F7F4EF` Warm Cream · `#E5E9E8` Soft Grey · `#FFFFFF` White.

---

## 1. Buttons

| Variant | Background | Text / Icon | Border | Usage |
|---|---|---|---|---|
| **Primary** | `#F36B45` (Hover `#DF5731`) | `#FFFFFF` (`16px` SemiBold) | None | Main conversion actions (`Book Stay`, `Search`, `Confirm Request`, `Send OTP`). |
| **Secondary (Navy)** | `#172B3A` | `#FFFFFF` (`16px` SemiBold) | None | Secondary high-emphasis actions (`View Trip Pass`, `Switch to Partner Mode`). |
| **Outline** | `transparent` / `#FFFFFF` | `#172B3A` (`15px` Medium) | `1px solid #172B3A` | Cancel, Edit Dates, Show All Photos, secondary modal actions. |
| **Soft / Tinted** | `#E5E9E8` (or `#FDECE7` for orange soft) | `#172B3A` (or `#C74723`) | None | Quick filters, `"Save for later"`, Ask Me prompt chips. |
| **Ghost / Text Link** | `transparent` | `#C74723` or `#172B3A` (underlined) | None | `"Clear all"`, `"Learn more"`, inline navigation links. |
| **Destructive** | `#C93434` | `#FFFFFF` | None | Cancel Booking confirmation, Delete listing (only inside confirmation dialogs). |

- **Sizes:** `sm` (`36px` height — wrapped in `44px` hitSlop on mobile), `md` (`44px` height — standard), `lg` (`52px` height — checkout & auth primary CTAs).
- **Props:** `variant`, `size`, `fullWidth`, `loading?: boolean`, `disabled?: boolean`, `leftIcon`, `rightIcon`, `onPress`.
- **States:** `default`, `hover` (web), `pressed` (`scale(0.98)`), `focus-visible` (`2px` `#172B3A` ring + `2px` offset), `loading` (inline spinner, disables repeat taps), `disabled` (`opacity: 0.45`, `#E5E9E8` fill).

---

## 2. Inputs & Form Fields

- **Variants:** `text`, `phone` (`+91` fixed prefix pill), `email`, `otp` (6-box numeric grid, `48px × 52px` per digit), `textarea` (auto-grow up to 5 lines), `select` / `picker`.
- **Props:** `label`, `value`, `onChange`, `placeholder`, `error?: string`, `helperText?: string`, `required?: boolean`, `disabled?: boolean`, `leftAdornment`, `rightAdornment`.
- **Visual Specs:** `48px` minimum height, `12px` radius, `#FFFFFF` background, `1px solid #B8C2C2` resting border, `2px solid #172B3A` focused border, `16px` input text (prevents mobile web zoom).
- **States:** `default`, `focused`, `filled`, `error` (`#C93434` border + inline `#A32424` error icon & text below), `disabled` (`#E5E9E8` fill, `#637582` text).

---

## 3. Search Components

### 3.1 `SearchPill` (Collapsed & Expanded)
- **Collapsed (Mobile Top / Web Scrolled Header):** Floating `#FFFFFF` pill (`radius: 9999px`, `min-height: 52px`, `elevation.floating`), left search icon (`#172B3A`), two-line summary (`"Goa"` Bold + `"14–17 Nov · 2 guests"` Muted), right circular filter button (`#E5E9E8` border).
- **Expanded (Web Header / Mobile Search Sheet Trigger):** 3 segments (`Where` | `Check-in – Check-out` | `Guests / Riders`) + circular/pill `#F36B45` Search button.
- **Zero-Paid-Places Rule:** Typing in `Where` queries TravelGo's **internal curated destination autocomplete endpoint** (`pg_trgm`), NEVER paid Google Places Autocomplete.

### 3.2 `DestinationAutocompleteList`
- Displays curated cities, regions, and popular hubs (e.g., *North Goa, Goa*, *Jaipur, Rajasthan*, *Udaipur, Rajasthan*, *Manali, Himachal Pradesh*, *Indore, Madhya Pradesh*) with icon + region subtitle + `"Explore nearby"` option.

---

## 4. Date Pickers

- **Variants:**
  - `DateRangePicker` (Stays: Check-in & Check-out nights)
  - `RentalDateTimePicker` (Local Rentals: Pickup date/time & Return date/time)
- **Props:** `mode: 'range' | 'datetime'`, `minDate` (today IST), `maxDate`, `blockedDates?: string[]`, `selectedRange`, `onChange`, `flexibleOption?: boolean`.
- **Visual Specs:** Calendar grid (`7 columns`), `44px × 44px` day cells, `tabular-nums`, selected start/end dates in `#172B3A` circle with `#FFFFFF` text, in-range dates shaded `#FDECE7` (or `#E5E9E8`), unavailable dates crossed out (`#637582` `line-through`, non-interactive).
- **States:** `idle`, `startSelected`, `rangeComplete`, `loadingAvailability` (skeleton overlay on calendar dates while fetching backend availability), `error` (e.g., *"Minimum 2 nights required"*).

---

## 5. Guest & Rider Selectors

- **Components:** Stepper rows for `Adults` (min 1), `Children` (0+), `Infants` (0+), and `Pets` (when stay allows) OR `Riders` / `Helmets needed` for vehicle rentals.
- **Props:** `counts`, `limits: { maxGuests: number }`, `onChange`.
- **Visual Specs:** Minus (`-`) and Plus (`+`) circular `36px` visual buttons with `44px` hit target, `1px solid #B8C2C2` border, `tabular-nums` count centered. Minus disabled at minimum; Plus disabled at listing `maxGuests`.

---

## 6. Property Cards (`StayCard`)

- **Variants:** `grid` (vertical `4:3` image on top), `horizontal` (compact `112px` square photo left + details right for Map preview / Ask Me / Wishlist).
- **Anatomy (Top to Bottom):**
  1. `4:3` rounded image carousel (`radius: 16px`), max 5 swipeable photos + pagination dots (max 5 visible).
  2. Top-left badge (optional, max 1): `"Guest Favourite"` or `"Heritage Stay"` (`#FFFFFF` pill, `#172B3A` text).
  3. Top-right **Wishlist Heart** (`44px × 44px` tap target, stops event propagation so tapping heart doesn't open detail page).
  4. Row 1: `Title / Locality` (`16px` SemiBold `#172B3A`, 1 line) + `★ 4.86 (42)` (`tabular-nums`, or `"New"` if 0 reviews).
  5. Row 2: Property type & beds (`"2 BHK Villa · Anjuna, Goa"`, `14px` `#465A68`).
  6. Row 3: Available dates or key trust tag (`"Free cancellation"`).
  7. Row 4: **Price** (`₹5,400` Bold `#172B3A` `tabular-nums` + ` night`, plus optional total-with-taxes line).
- **States:** `default`, `hover` (desktop image subtle zoom `1.02` + carousel arrows appear), `wishlisted`, `loading` (card skeleton), `unavailable` (muted opacity `0.65` with `"Sold out for selected dates"`).

---

## 7. Destination Cards (`DestinationCard`)

- **Variants:** `carousel` (compact `16:10` or `4:5` editorial card for Explore home), `hero` (wide `16:9` banner on Destination Guide).
- **Props:** `slug`, `name` (e.g., *"Udaipur"*), `state` (*"Rajasthan"*), `tagline` (*"City of Lakes & Heritage Havelis"*), `imageUrl`, `staysCount?: number`, `rentalsCount?: number`.
- **Visual Specs:** `16px` radius, subtle bottom linear gradient (`rgba(23, 43, 58, 0.72)` to transparent) for crisp `#FFFFFF` title contrast (`>= 7:1`).

---

## 8. Local Rental Vendor Cards (`VendorCard` / `RideCard`)

- **Distinct Identity from Stays:** Explicitly highlights vehicle specs, **commercial yellow-plate compliance**, pickup hub, and **0% initial platform commission transparency** where relevant in partner views.
- **Anatomy:**
  1. `4:3` vehicle photo (`#FFFFFF` / studio or outdoor clean frame, `16px` radius).
  2. Top-left verified badge: `"Verified Commercial Plate"` (`#E8F5EE` bg, `#16603E` text) or `"Scooter · Automatic"`.
  3. Top-right Wishlist Heart.
  4. Title: `"Honda Activa 6G · Calangute Hub"` (`16px` SemiBold `#172B3A`).
  5. Vendor & Trust Row: `"By Goa Coastal Rides · ★ 4.78"` + `"2 helmets included"` / `"Petrol"`.
  6. Price Row: `"₹450 / day"` (`tabular-nums` Bold `#172B3A`) + `"Zero booking fee"` or refundable deposit note (`"₹1,000 refundable deposit"`).
- **States:** `default`, `wishlisted`, `unavailable`, `loading`.

---

## 9. Rating Components

- **Compact Inline Rating (`RatingBadge`):** `★ 4.86 (124)` — `14px` `#172B3A` star icon + `tabular-nums` rating + muted review count `#637582`. Shows `★ New` when `reviewCount === 0` (never fabricate a score).
- **Category Breakdown Bars (Detail Page):** 5-point horizontal progress bars (`#172B3A` fill over `#E5E9E8` track) for *Cleanliness*, *Accuracy*, *Check-in*, *Location*, *Value* (for stays) or *Vehicle Condition*, *Pickup Punctuality*, *Helmet/Docs* (for rides).

---

## 10. Price Components

### 10.1 `PriceTag`
- Formats backend `paise` integer to `en-IN` INR (`₹4,800`), `tabular-nums`, unit suffix (`/ night`, `/ day`, `total`).

### 10.2 `PriceBreakdownCard`
- Itemized, honest breakdown before any checkout CTA:
  - Base tariff (`₹4,500 × 2 nights = ₹9,000`)
  - Cleaning / Service fee (if applicable, from backend)
  - Taxes (GST — calculated by backend)
  - Refundable Security Deposit (clearly separated as refundable, e.g., for rentals)
  - **Total Payable (`₹10,080`)** — Bold `#172B3A` `tabular-nums`, separated by `1px solid #E5E9E8` divider.
- **Critical Rule:** Frontend displays server-returned pricing breakdown verbatim; never hardcode unfinalized commission percentages or invent totals client-side.

---

## 11. Navigation Bars, Bottom Navigation, Header & Footer

### 11.1 Mobile Bottom Navigation (`BottomNav`)
- **Fixed 5 Tabs (Exact Mandatory Order):**
  1. **Explore** (Compass / Search icon)
  2. **Ask Me** (Sparkle / Chat-Compass icon)
  3. **Wishlist** (Heart icon)
  4. **Trips** (Ticket / Suitcase icon)
  5. **Profile** (User circle icon)
- **Visual Specs:** `#FFFFFF` background, `1px solid #E5E9E8` top border, `64px` height + bottom safe area. Active tab: `#F36B45` icon + `#C74723` `11px` SemiBold label. Inactive tab: `#465A68` icon + `#465A68` label.
- **Behaviour:** Hidden on deep transactional flows (Checkout, Auth OTP, Full-screen Photo Gallery, Map-only modal) to prevent accidental tab switching mid-payment.

### 11.2 Web Top Header (`WebHeader`)
- **Height:** `76px` desktop (`64px` mobile web), `#FFFFFF` bg, `1px solid #E5E9E8` bottom border, sticky top.
- **Zones:**
  - **Left:** TravelGo Logo + Wordmark (`32px` height).
  - **Center:** `SearchPill` + quick mode links (`Stays`, `Local Rentals`, `Destinations`, `Ask Me`).
  - **Right:** `Host your stay` / `List rental vehicle` (distinct partner links), `Trips`, `Wishlist`, and Profile Menu pill (`Menu` icon + Avatar).

### 11.3 Web Footer (`WebFooter`)
- `#172B3A` Deep Navy background (or `#F7F4EF` Cream with `#E5E9E8` top border—Deep Navy preferred for crisp grounded closure), `#FFFFFF` / `#E5E9E8` links.
- **Columns:** *Explore India* (Goa, Jaipur, Udaipur, Manali, Indore), *Travellers* (Trips, Ask Me, Cancellation Policy, Safety), *Partners* (Accommodation Partner Onboarding, Local Rental Vendor Onboarding — Free Launch), *Legal & Support* (Terms, Privacy, GST/Compliance Info).

### 11.4 Screen Top Navigation Bar (`TopAppBar` — Mobile & Subpages)
- `56px` height, back chevron (`44px × 44px` hit area), centered or left-aligned `18px` SemiBold title, optional right action icons (Share, Heart).

---

## 12. Modals & Bottom Sheets

### 12.1 `Modal` (Web Desktop/Tablet)
- Centered `#FFFFFF` surface, `24px` radius, max-width `560px` (`sm`), `720px` (`md`), `960px` (`lg`), backdrop `rgba(23, 43, 58, 0.52)`. Includes Escape-key close, focus trap, and `X` close button (`44px` target).

### 12.2 `BottomSheet` (Mobile & Compact Viewports)
- Slides up from bottom, `#FFFFFF` surface, top corners `24px` radius, top drag handle (`36px × 4px` `#B8C2C2` centered `8px` from top). Supports swipe-to-dismiss, backdrop tap dismiss, and sticky footer action bar (e.g., `"Clear all"` + `"Show 24 stays"`).

---

## 13. Toast Messages

- **Variants:** `success` (`#1E7E52` icon), `info` (`#172B3A` surface), `warning` (`#B86E00`), `error` (`#C93434`).
- **Visual Specs:** Pill/rounded card (`12px` radius), `#172B3A` dark surface with `#FFFFFF` text for neutral/success toasts (high `14.3:1` contrast), optional `Undo` action link in `#F36B45` / `#FDECE7`.
- **Position & Duration:** Top-center on Web (`top: 88px`), above Bottom Navigation on Mobile (`bottom: 80px`), auto-dismiss after `3.5s` (errors persist until dismissed or `6s` with `aria-live="assertive"`).

---

## 14. Skeleton Loaders

- **Visual Specs:** Base `#E5E9E8`, shimmer highlight `#F2F5F4` (animated left-to-right sweep at `1.4s`, disabled under `prefers-reduced-motion`).
- **Rule:** Skeleton shapes MUST mirror the exact aspect ratio (`4:3` image box + 3 text bars) of the target `StayCard` / `VendorCard` / `TripPass` to prevent Cumulative Layout Shift (`CLS < 0.05`).

---

## 15. Empty States, Error States & Confirmation Dialogs

### 15.1 `EmptyState`
- Centered vertical stack (`max-width: 340px`, `padding: 48px 24px`):
  - Clean TravelGo line illustration or `#FDECE7` circular icon badge (`64px`).
  - Clear heading (`20px` Bold `#172B3A`) + 1–2 line helpful guidance (`#465A68`).
  - Primary or Outline CTA button (e.g., *"Reset filters"*, *"Explore Goa stays"*, *"Ask Me for ideas"*).

### 15.2 `ErrorState`
- Never show raw stack traces or HTTP codes (`500`, `ECONNREFUSED`).
- Displays friendly message (*"We couldn't load stays right now. Please check your connection and try again."*), `#C93434` subtle icon badge, and a `"Retry"` button (`44px+` height).

### 15.3 `ConfirmationDialog`
- Triggered before destructive or irreversible actions (Cancel booking, Remove saved trip, Logout, Submit booking).
- Contains: Clear title (*"Cancel your Udaipur stay?"*), plain-language consequence summary (e.g., backend-fetched refund policy), Secondary `"Keep booking"` button, and Destructive/Primary confirm button.

---

## 16. Cross-References

- [Colour System](./colour-system.md)
- [Typography](./typography.md)
- [Spacing and Layout](./spacing-and-layout.md)
- [Accessibility](./accessibility.md)
- [Animation and Interactions](./animation-and-interactions.md)
