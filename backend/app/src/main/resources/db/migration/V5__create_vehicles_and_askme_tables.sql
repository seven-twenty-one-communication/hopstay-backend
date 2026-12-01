-- ============================================================================
-- Migration: V5__create_vehicles_and_askme_tables.sql
-- Description: Commercial Local Rental Services (0% initial commission) & Ask Me AI
-- ============================================================================

CREATE TABLE veh_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(160) NOT NULL UNIQUE,
    vendor_user_id UUID,
    destination_id UUID REFERENCES loc_destinations(id) ON DELETE SET NULL,
    vehicle_type VARCHAR(32) NOT NULL
        CHECK (vehicle_type IN ('SCOOTER', 'BIKE', 'CAR', 'LOCAL_TRANSPORT')),
    title VARCHAR(160) NOT NULL,
    registration_plate VARCHAR(32) NOT NULL,
    is_commercial_plate BOOLEAN NOT NULL DEFAULT TRUE,
    pickup_hub_label VARCHAR(160) NOT NULL,
    daily_rate_paise BIGINT NOT NULL CHECK (daily_rate_paise > 0),
    security_deposit_paise BIGINT NOT NULL DEFAULT 0 CHECK (security_deposit_paise >= 0),
    helmets_included INT NOT NULL DEFAULT 0,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'APPROVED'
        CHECK (status IN ('DRAFT', 'APPROVED', 'SUSPENDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_veh_listings_geo ON veh_listings USING GIST (location);
CREATE INDEX idx_veh_listings_type ON veh_listings (vehicle_type, status);

CREATE TABLE veh_enquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID NOT NULL REFERENCES veh_listings(id) ON DELETE CASCADE,
    guest_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    pickup_date DATE NOT NULL,
    days_count INT NOT NULL CHECK (days_count > 0),
    note VARCHAR(300),
    status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED'
        CHECK (status IN ('SUBMITTED', 'ACCEPTED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE askme_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    user_id UUID REFERENCES auth_users(id) ON DELETE SET NULL,
    role VARCHAR(16) NOT NULL CHECK (role IN ('USER', 'ASSISTANT')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO veh_listings (
    id, slug, destination_id, vehicle_type, title, registration_plate, is_commercial_plate,
    pickup_hub_label, daily_rate_paise, security_deposit_paise, helmets_included,
    latitude, longitude, location, status
) VALUES
(
    '66666666-6666-6666-6666-666666666601',
    'honda-activa-6g-baga',
    '33333333-3333-3333-3333-333333333301',
    'SCOOTER',
    'Honda Activa 6G (Commercial Yellow-Plate)',
    'GA-03-T-4821',
    TRUE,
    'Baga Calangute Main Hub, North Goa',
    45000,
    100000,
    2,
    15.5540,
    73.7550,
    ST_SetSRID(ST_MakePoint(73.7550, 15.5540), 4326)::geography,
    'APPROVED'
),
(
    '66666666-6666-6666-6666-666666666602',
    'royal-enfield-classic-manali',
    '33333333-3333-3333-3333-333333333304',
    'BIKE',
    'Royal Enfield Classic 350 BS6',
    'HP-58-T-1904',
    TRUE,
    'Old Manali Bridge Stand, Manali',
    140000,
    300000,
    2,
    32.2545,
    77.1768,
    ST_SetSRID(ST_MakePoint(77.1768, 32.2545), 4326)::geography,
    'APPROVED'
),
(
    '66666666-6666-6666-6666-666666666603',
    'maruti-swift-selfdrive-jaipur',
    '33333333-3333-3333-3333-333333333303',
    'CAR',
    'Maruti Swift AMT (Self-Drive Commercial)',
    'RJ-14-TD-7721',
    TRUE,
    'MI Road Hub, Jaipur',
    220000,
    500000,
    0,
    26.9155,
    75.8055,
    ST_SetSRID(ST_MakePoint(75.8055, 26.9155), 4326)::geography,
    'APPROVED'
),
(
    '66666666-6666-6666-6666-666666666604',
    'udaipur-old-city-shuttle',
    '33333333-3333-3333-3333-333333333302',
    'LOCAL_TRANSPORT',
    'Old City Electric Shuttle & Sightseeing',
    'RJ-27-PA-3310',
    TRUE,
    'Chandpole Gate, Udaipur',
    90000,
    0,
    0,
    24.5788,
    73.6802,
    ST_SetSRID(ST_MakePoint(73.6802, 24.5788), 4326)::geography,
    'APPROVED'
);
