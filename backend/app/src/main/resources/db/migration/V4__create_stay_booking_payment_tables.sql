-- ============================================================================
-- Migration: V4__create_stay_booking_payment_tables.sql
-- Description: Stay Properties, Bookings (Redlock/Hold), and Payments
-- ============================================================================

CREATE TABLE prop_properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(160) NOT NULL UNIQUE,
    host_user_id UUID,
    destination_id UUID REFERENCES loc_destinations(id) ON DELETE SET NULL,
    title VARCHAR(180) NOT NULL,
    property_type VARCHAR(40) NOT NULL
        CHECK (property_type IN ('HOTEL', 'RESORT', 'VILLA', 'HOMESTAY', 'APARTMENT', 'HAVELI', 'HOUSEBOAT', 'FARMSTAY')),
    category_label VARCHAR(60) NOT NULL,
    location_label VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    base_price_paise BIGINT NOT NULL CHECK (base_price_paise > 0),
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0 CHECK (cleaning_fee_paise >= 0),
    max_guests INT NOT NULL CHECK (max_guests > 0),
    bedrooms INT NOT NULL DEFAULT 1,
    bathrooms INT NOT NULL DEFAULT 1,
    amenities TEXT NOT NULL,
    house_rules TEXT NOT NULL,
    cancellation_policy VARCHAR(160) NOT NULL DEFAULT 'Free cancellation up to 48 hours before check-in',
    trust_badge VARCHAR(60) NOT NULL DEFAULT 'Verified Host',
    rating_avg NUMERIC(3,2) NOT NULL DEFAULT 4.85,
    review_count INT NOT NULL DEFAULT 0,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'APPROVED'
        CHECK (status IN ('DRAFT', 'UNDER_REVIEW', 'APPROVED', 'SUSPENDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prop_properties_geo ON prop_properties USING GIST (location);
CREATE INDEX idx_prop_properties_status ON prop_properties (status);

CREATE TABLE book_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_ref VARCHAR(24) NOT NULL UNIQUE,
    guest_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE RESTRICT,
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE RESTRICT,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    nights INT NOT NULL CHECK (nights > 0),
    guests_count INT NOT NULL CHECK (guests_count > 0),
    base_amount_paise BIGINT NOT NULL CHECK (base_amount_paise > 0),
    cleaning_fee_paise BIGINT NOT NULL DEFAULT 0,
    service_fee_paise BIGINT NOT NULL DEFAULT 0,
    gst_paise BIGINT NOT NULL DEFAULT 0,
    total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise > 0),
    status VARCHAR(24) NOT NULL
        CHECK (status IN ('AWAITING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'EXPIRED')),
    hold_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_book_dates CHECK (check_out_date > check_in_date)
);

CREATE INDEX idx_book_bookings_guest ON book_bookings (guest_user_id, created_at DESC);
CREATE INDEX idx_book_bookings_prop_dates ON book_bookings (property_id, check_in_date, check_out_date);

CREATE TABLE pay_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES book_bookings(id) ON DELETE RESTRICT,
    provider VARCHAR(32) NOT NULL DEFAULT 'RAZORPAY',
    provider_order_id VARCHAR(120) NOT NULL,
    provider_payment_id VARCHAR(120),
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    status VARCHAR(24) NOT NULL
        CHECK (status IN ('CREATED', 'CAPTURED', 'FAILED', 'REFUNDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed 4 verified Indian stays linked to V3 destinations
INSERT INTO prop_properties (
    id, slug, destination_id, title, property_type, category_label, location_label,
    description, base_price_paise, cleaning_fee_paise, max_guests, bedrooms, bathrooms,
    amenities, house_rules, trust_badge, rating_avg, review_count, latitude, longitude, location, status
) VALUES
(
    '55555555-5555-5555-5555-555555555501',
    'casa-mariposa-baga',
    '33333333-3333-3333-3333-333333333301',
    'Casa Mariposa Heritage Villa',
    'VILLA',
    'Beachfront',
    'Baga, North Goa',
    'Sunlit Portuguese-era villa with private courtyard plunge pool, 400m from Baga shoreline and scooter hubs.',
    420000,
    50000,
    6,
    3,
    3,
    'High-speed Wi-Fi|Private plunge pool|AC bedrooms|Fully equipped kitchen|Free scooty parking|Power backup',
    'Couples welcome|Check-in 2:00 PM|Check-out 11:00 AM|Quiet hours after 11:00 PM',
    'Couples Welcome',
    4.92,
    118,
    15.5582,
    73.7534,
    ST_SetSRID(ST_MakePoint(73.7534, 15.5582), 4326)::geography,
    'APPROVED'
),
(
    '55555555-5555-5555-5555-555555555502',
    'mewar-jharokha-haveli',
    '33333333-3333-3333-3333-333333333302',
    'Mewar Jharokha Haveli',
    'HAVELI',
    'Heritage Havelis',
    'Lake Pichola, Udaipur',
    'Restored 19th-century sandstone haveli featuring carved jharokha balconies and panoramic Lake Pichola rooftop dining.',
    580000,
    60000,
    4,
    2,
    2,
    'Lake-view rooftop|High-speed Wi-Fi|Heritage breakfast|Air conditioning|Airport pickup on request',
    'Shoes off in heritage rooms|Couples welcome|Check-in 1:00 PM|Check-out 11:00 AM',
    'Verified Host',
    4.95,
    84,
    24.5780,
    73.6815,
    ST_SetSRID(ST_MakePoint(73.6815, 24.5780), 4326)::geography,
    'APPROVED'
),
(
    '55555555-5555-5555-5555-555555555503',
    'amer-courtyard-suite',
    '33333333-3333-3333-3333-333333333303',
    'Amer Courtyard Homestay',
    'HOMESTAY',
    'Heritage Havelis',
    'Pink City, Jaipur',
    'Warm family-hosted courtyard residence near Hawa Mahal with home-cooked Rajasthani vegetarian thalis.',
    265000,
    30000,
    4,
    2,
    2,
    'Pure Veg kitchen|Wi-Fi|Courtyard garden|AC rooms|Filtered RO water|Local bazaar guide',
    'Pure Veg premises|No smoking indoors|Check-in 12:00 PM|Check-out 10:30 AM',
    'Pure Veg Kitchen',
    4.86,
    62,
    26.9270,
    75.8290,
    ST_SetSRID(ST_MakePoint(75.8290, 26.9270), 4326)::geography,
    'APPROVED'
),
(
    '55555555-5555-5555-5555-555555555504',
    'deodar-pine-cabin',
    '33333333-3333-3333-3333-333333333304',
    'Deodar Riverfront Cabin',
    'HOMESTAY',
    'Hill Retreats',
    'Old Manali, Himachal',
    'Handcrafted Himalayan cedar cabin beside Beas stream with wood-fired bukhari heater and high-speed remote-work Wi-Fi.',
    249900,
    35000,
    4,
    2,
    1,
    'Fiber Wi-Fi|Bukhari room heater|Mountain balcony|Hot water 24x7|Bike parking',
    'Couples welcome|Mountain quiet hours after 10:30 PM|Check-in 1:00 PM|Check-out 11:00 AM',
    'Guest Favourite',
    4.90,
    95,
    32.2590,
    77.1730,
    ST_SetSRID(ST_MakePoint(77.1730, 32.2590), 4326)::geography,
    'APPROVED'
);
