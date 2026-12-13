# Hopstay Explore — Destination Discovery & Local Recommendations (PRD & Technical Spec)

## 1. Business Objective & Overview

**Hopstay Explore** transforms destination search from a plain accommodation list into a complete, editorial-grade travel research hub—inspired by Airbnb's structured destination discovery and Scapia's warm editorial presentation.

- **Research-to-Booking Funnel:** Attract travelers researching destinations (Goa, Jaipur, Manali, Udaipur, Kerala, Coorg) before they are ready to book a stay.
- **Conversion Loops:** Seamlessly connect destination inspiration to **Nearby Hopstay Stays**, **Independent Scooty & Car Rentals**, and **Ask Hopstay AI** local recommendations.
- **Trust & Compliance:** Maintain strict separation between Hopstay editorial recommendations and verified business metadata, with zero scraping or unauthorized storage of third-party review content.

---

## 2. Destination Search Experience (19 Core Sections)

When a user searches for a destination (e.g., Goa, Jaipur, Manali, Udaipur, Kerala), Hopstay renders a rich destination landing page containing:

1. **Destination Introduction & Hero Photography:** Editorial summary, climate snapshot, and licensed hero imagery.
2. **Must-Visit Attractions:** Top landmarks with brief editorial context and recommended visit duration.
3. **Beautiful Places & Scenic Viewpoints:** Sunset points, cliff overlooks, and photography spots.
4. **Natural & Heritage Geography:** Beaches, lakes, mountains, forts, and waterfalls (dynamically shown where relevant to the destination).
5. **Popular Tourist Attractions:** Classic high-interest spots with peak-hour tips.
6. **Hidden Gems & Lesser-Known Places:** Quiet lanes, offbeat trails, and local favorites.
7. **Must-Try Restaurants & Cafés:** Curated dining highlights.
8. **Meal-Time Recommendations:** Breakfast, brunch, lunch, and dinner picks.
9. **Local Food & Speciality Dishes:** Regional dishes (e.g., Goan Fish Curry, Bebinca, Ros Omelette) with where to try them.
10. **Nightlife & Entertainment:** Beach clubs, night markets, live music venues, and evening cruises.
11. **Family-Friendly Attractions:** Kid-safe beaches, spice plantations, museums, and boat rides.
12. **Couples' Experiences:** Sunset sailing, heritage walks, and romantic dining spots.
13. **Adventure Activities:** Kayaking, paragliding, scuba diving, treks, and cycling routes.
14. **Shopping & Local Markets:** Flea markets, spice bazaars, and artisan craft hubs.
15. **Suggested Travel Itineraries:** Day-by-day plans (e.g., 2-Day Coastal & Fort Loop, 4-Day North + South Goa).
16. **Best Time to Visit:** Seasonal breakdown (Peak, Shoulder, Monsoon) with weather cues.
17. **Travel Tips & Local Information:** Dress codes, cash/UPI tips, local etiquette, and safety notes.
18. **Nearby Hopstay Accommodation:** Curated stays in that destination with nightly rates and nearby vehicle counts.
19. **Local Transport, Scooty & Car Rentals:** Independent nearby two-wheeler and car rental hubs with distance and daily rates.

---

## 3. Dining Discovery

### 3.1 Dining Categories (10)
1. Best breakfast places
2. Popular brunch cafés
3. Lunch restaurants
4. Dinner restaurants
5. Local cuisine
6. Street food
7. Family restaurants
8. Romantic dining
9. Budget-friendly restaurants
10. Premium dining

### 3.2 Dining Listing Data Model
Every dining listing supports:
- `name` (string)
- `description` (concise editorial summary)
- `category` (one or more of the 10 dining categories)
- `location` (neighborhood, street/area, latitude/longitude)
- `photos` (array of licensed/authorized photo URLs + rights attribution)
- `price_range` (verified only, e.g., `₹400–₹800 for two`, nullable if unverified)
- `opening_hours` (verified only, structured daily hours, nullable if unverified)
- `cuisine` (array of cuisine tags)
- `editorial_recommendation` (Hopstay-authored "Why we recommend it")
- `external_map_url` (deep link to Google Maps / Apple Maps directions)
- `external_review_url` (link to original external listing/reviews)
- `hopstay_reviews` (future phase: Hopstay user-generated reviews & ratings)

---

## 4. Google Reviews & External Data Policy

- **Strict Prohibition:** Google reviews MUST NOT be scraped, manually copied, bulk downloaded, or stored in Hopstay's database.
- **MVP Data Sources:** Original Hopstay editorial content, independently curated destination guides, properly licensed photographs, partner submissions, and future Hopstay user-generated reviews. Paid Google Places Search is **not mandatory** for the MVP.
- **Future Google Places API Integration Rules (if enabled later):**
  - Display review content strictly per Google Maps Platform Terms of Service.
  - Render required Google branding and reviewer attribution.
  - Provide the original Google Maps review link (`external_review_url`).
  - Obey all caching and storage restrictions (never persist Google review text in Hopstay tables).
  - Never present Google review content as Hopstay-owned content.
- **Verification Integrity:** Separate `editorial_recommendation` from `verified_business_info`. **Never** display "Verified", "Open Now", or "Highly Rated" badges unless the underlying fields (`is_verified`, `hours_verified_at`) have been explicitly checked and stamped.

---

## 5. Hopstay-Owned Destination CMS & Admin Workflows

An authorized Hopstay administrator can:
1. Create and edit destination profiles (`slug`, `name`, `region`, `intro`, `best_time_to_visit`, `travel_tips`).
2. Upload authorized photographs with mandatory license/rights metadata (`source`, `license_type`, `attribution`).
3. Add and categorize attractions (viewpoints, beaches, forts, waterfalls, hidden gems, nightlife, family, couples, adventure, shopping).
4. Add restaurants & cafés with separate **Editorial** and **Verified Business** sections.
5. Manage dining & attraction categories.
6. Create travel guides and speciality dish highlights.
7. Build multi-day suggested itineraries linked to attractions, dining, stays, and vehicle rentals.
8. Feature/pin recommended places per destination.
9. Publish, schedule, or unpublish any destination, attraction, or dining listing (`draft` → `in_review` → `published` → `archived`).
10. Track content accuracy with `last_reviewed_at` and `verified_by` timestamps, triggering stale-content alerts after 90 days.

---

## 6. User Experience & End-to-End Flows

Users on both Mobile and Web can:
- **Save** interesting places and dining spots to their personal wishlist.
- **Add places to a trip** (existing or new itinerary).
- **Open external map directions** in one tap (`external_map_url`).
- **Explore nearby Hopstay stays** directly from the destination or attraction context.
- **Discover local scooty & car rentals** nearby (booked independently).
- **Ask Hopstay AI ("Ask Me")** destination-specific questions (e.g., *"Best breakfast near Assagao with scooty parking"*).
- **Share destination guides** via native share sheet or copyable link.

---

## 7. Screens, Pages & Reusable Components Inventory

### Mobile Screens (`390px`)
- `Hopstay Mobile — Home & Discovery` (Search + Stays/Scooties/Cars switcher + Ask Me)
- `Hopstay Mobile — Explore Goa` (Destination hero, 19-section discovery, 10-category Dining Discovery, Itineraries, Nearby Stays & Rentals)
- `Hopstay Mobile — Stay Detail` (Gallery, Host, Amenities, Nearby Rides, AI Area Guide, Sticky Reserve Bar)
- `Hopstay Mobile — Rental Booking` (Standalone Scooty/Car switcher, Pickup Hub, AI License Tip, Confirm Bar)
- `Hopstay Mobile — Login` (Phone/Email + Password Reveal + Social Sign-In)
- *Future Phase:* `Trips & Saved Places`, `AI Ask Me Full Chat`, `Admin CMS Mobile Quick-Review`

### Web Pages (`1280px`)
- `Hopstay Web — Home & Discovery`
- `Hopstay Web — Explore Goa`
- `Hopstay Web — Stay Detail`
- `Hopstay Web — Rental Booking`
- `Hopstay Web — Login`
- *Future Phase:* `Hopstay Admin — Destination CMS Portal`

### Reusable Components (`components/`)
- `button.html` (`button-primary`, `button-secondary`, `button-tertiary`, `button-icon`, `button-with-icon`)
- `card.html` (`card-elevated` for stays/attractions/dining, `card-action` for scooties/cars, `card-interactive` for AI/itinerary picks)
- `tabs.html` (`tabs-horizontal` for dining categories, `tabs-with-icon` for Stays/Scooties/Cars)
- `searchbar.html` (`searchbar-standard`, `searchbar-with-suggestions` for Ask Me AI)
- `typography.html` (`Outfit` headlines, `Hanken Grotesk` body, `Reddit Mono` tabular pricing & distances)

---

## 8. Proposed APIs

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/destinations/:slug` | Fetch published destination overview, climate, tips, and featured sections |
| `GET` | `/api/v1/destinations/:slug/places` | Filter attractions by type (`viewpoint`, `beach`, `hidden_gem`, `family`, `couples`, `adventure`, `shopping`, `nightlife`) |
| `GET` | `/api/v1/destinations/:slug/dining` | Filter dining listings by category (`breakfast`, `brunch`, `lunch`, `dinner`, `local_cuisine`, `street_food`, `family`, `romantic`, `budget`, `premium`) |
| `GET` | `/api/v1/destinations/:slug/itineraries` | Fetch suggested day-by-day itineraries |
| `POST` | `/api/v1/user/saved-places` | Save/unsave an attraction or dining spot |
| `POST` | `/api/v1/user/trips/:tripId/items` | Add a place, stay, or rental to a user's trip |
| `POST` | `/api/v1/ai/ask` | Contextual AI "Ask Me" query scoped to destination, stays, and nearby rides |
| `POST` | `/api/v1/auth/login` | Authenticate via email/phone + password or OAuth provider |
| `POST/PATCH` | `/api/v1/admin/destinations/**` | Admin CMS CRUD, photo rights upload, verification stamping, publish/unpublish |

---

## 9. Database Requirements

- **`destinations`**: `id`, `slug` (unique), `name`, `state_region`, `country`, `hero_image_id`, `summary`, `best_time_json`, `travel_tips_json`, `status` (`draft|published|archived`), `last_reviewed_at`, `published_at`.
- **`media_assets`**: `id`, `url`, `alt_text`, `rights_owner`, `license_type`, `usage_expiry`, `uploaded_by`.
- **`places`** (attractions & experiences): `id`, `destination_id`, `name`, `place_type`, `audience_tags` (array), `description`, `editorial_note`, `lat`, `lng`, `external_map_url`, `is_featured`, `status`, `last_reviewed_at`.
- **`dining_listings`**: `id`, `destination_id`, `name`, `description`, `categories` (array of 10), `cuisines` (array), `neighborhood`, `lat`, `lng`, `editorial_recommendation`, `price_range_verified` (nullable), `opening_hours_verified` (nullable JSON), `is_business_verified` (boolean), `verified_at`, `external_map_url`, `external_review_url`, `status`.
- **`itineraries` & `itinerary_items`**: `id`, `destination_id`, `title`, `duration_days`, `day_number`, `item_type` (`place|dining|stay|rental`), `item_id`, `notes`.
- **`user_saved_places` & `user_trips`**: `user_id`, `entity_type`, `entity_id`, `created_at`.

---

## 10. Acceptance Criteria

1. Searching a supported destination (e.g., Goa) opens a rich destination landing page covering all 19 sections across mobile and web.
2. Dining Discovery supports filtering across all 10 categories and renders editorial recommendations separately from verified business info (price range & hours shown only when verified; no unverified "Verified/Open" badges).
3. Zero Google review text is stored in the Hopstay database; external map directions and external review links open safely in a new context.
4. Users can save places, add places to a trip, open external map directions, jump to nearby Hopstay stays and scooty/car rentals, and query Ask Hopstay AI.
5. Admin CMS workflows allow creating, editing, uploading licensed media, verifying business data, and publishing/unpublishing destinations and listings.
6. Login flow supports email/phone + password with visibility toggle, forgot password, and social sign-in on both mobile and web.
