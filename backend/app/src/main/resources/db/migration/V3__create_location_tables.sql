-- ============================================================================
-- Migration: V3__create_location_tables.sql
-- Description: Zero-Cost Internal Location Graph (PostGIS + pg_trgm)
-- ============================================================================

CREATE TABLE loc_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    country_code CHAR(2) NOT NULL DEFAULT 'IN',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE loc_cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_id UUID NOT NULL REFERENCES loc_states(id) ON DELETE RESTRICT,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE loc_destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES loc_cities(id) ON DELETE RESTRICT,
    name VARCHAR(140) NOT NULL,
    slug VARCHAR(140) NOT NULL UNIQUE,
    tagline VARCHAR(220) NOT NULL,
    description TEXT NOT NULL,
    best_season VARCHAR(80) NOT NULL,
    starting_price_paise BIGINT NOT NULL CHECK (starting_price_paise >= 0),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    source_provenance VARCHAR(120) NOT NULL DEFAULT 'INTERNAL_CURATED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE loc_attractions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    destination_id UUID NOT NULL REFERENCES loc_destinations(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    category VARCHAR(40) NOT NULL
        CHECK (category IN ('BEACH', 'FORT', 'TEMPLE', 'FOOD_HUB', 'WATERFALL', 'MARKET', 'LAKE', 'VIEWPOINT')),
    description TEXT NOT NULL,
    famous_for VARCHAR(240) NOT NULL,
    entry_fee_paise BIGINT NOT NULL DEFAULT 0 CHECK (entry_fee_paise >= 0),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    source_provenance VARCHAR(120) NOT NULL DEFAULT 'INTERNAL_CURATED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Spatial GIST indexes for sub-15ms ST_DWithin & ST_Distance queries
CREATE INDEX idx_loc_cities_geo ON loc_cities USING GIST (location);
CREATE INDEX idx_loc_destinations_geo ON loc_destinations USING GIST (location);
CREATE INDEX idx_loc_attractions_geo ON loc_attractions USING GIST (location);

-- Trigram GIN indexes for zero-cost internal fuzzy autocomplete
CREATE INDEX idx_loc_cities_name_trgm ON loc_cities USING GIN (name gin_trgm_ops);
CREATE INDEX idx_loc_destinations_name_trgm ON loc_destinations USING GIN (name gin_trgm_ops);
CREATE INDEX idx_loc_attractions_name_trgm ON loc_attractions USING GIN (name gin_trgm_ops);

-- ============================================================================
-- Seed Verified Indian Destinations (Goa, Rajasthan, Himachal Pradesh)
-- ============================================================================

INSERT INTO loc_states (id, name, slug) VALUES
    ('11111111-1111-1111-1111-111111111101', 'Goa', 'goa'),
    ('11111111-1111-1111-1111-111111111102', 'Rajasthan', 'rajasthan'),
    ('11111111-1111-1111-1111-111111111103', 'Himachal Pradesh', 'himachal-pradesh');

INSERT INTO loc_cities (id, state_id, name, slug, latitude, longitude, location) VALUES
    ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'North Goa', 'north-goa', 15.5527, 73.7517, ST_SetSRID(ST_MakePoint(73.7517, 15.5527), 4326)::geography),
    ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'Udaipur', 'udaipur', 24.5854, 73.7125, ST_SetSRID(ST_MakePoint(73.7125, 24.5854), 4326)::geography),
    ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', 'Jaipur', 'jaipur', 26.9124, 75.7873, ST_SetSRID(ST_MakePoint(75.7873, 26.9124), 4326)::geography),
    ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111103', 'Manali', 'manali', 32.2432, 77.1892, ST_SetSRID(ST_MakePoint(77.1892, 32.2432), 4326)::geography);

INSERT INTO loc_destinations (id, city_id, name, slug, tagline, description, best_season, starting_price_paise, latitude, longitude, location, is_featured) VALUES
    ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'Baga & Calangute Coast', 'baga-beach-goa', 'Sunlit shacks, water sports & coastal villas', 'Lively North Goa coastline known for golden beaches, Portuguese-era lanes, and easy scooty access.', 'Nov – Feb', 249900, 15.5553, 73.7517, ST_SetSRID(ST_MakePoint(73.7517, 15.5553), 4326)::geography, TRUE),
    ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222202', 'Lake Pichola & Old City', 'lake-pichola-udaipur', 'Heritage havelis overlooking serene Aravalli waters', 'Romantic Mewar quarter filled with lakeside havelis, marble palaces, and rooftop dining.', 'Oct – Mar', 349900, 24.5764, 73.6835, ST_SetSRID(ST_MakePoint(73.6835, 24.5764), 4326)::geography, TRUE),
    ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203', 'Pink City & Amer Foothills', 'pink-city-jaipur', 'Sandstone forts, stepwells & artisan bazaars', 'Historic walled city blending Rajputana architecture, rooftop cafes, and vibrant textile markets.', 'Oct – Mar', 219900, 26.9239, 75.8267, ST_SetSRID(ST_MakePoint(75.8267, 26.9239), 4326)::geography, TRUE),
    ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222204', 'Old Manali & Solang Valley', 'old-manali-himachal', 'Cedar cabins, river trails & Himalayan passes', 'Pine-scented mountain valley ideal for wooden homestays, cafe hopping, and Himalayan bike rides.', 'Mar – Jun, Dec – Feb', 189900, 32.2569, 77.1749, ST_SetSRID(ST_MakePoint(77.1749, 32.2569), 4326)::geography, TRUE);

INSERT INTO loc_attractions (id, destination_id, name, slug, category, description, famous_for, entry_fee_paise, latitude, longitude, location) VALUES
    ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'Baga Beach', 'baga-beach', 'BEACH', 'Popular North Goa stretch with water sports and evening shoreline shacks.', 'Parasailing, sunset shacks & Tito''s Lane nightlife', 0, 15.5553, 73.7517, ST_SetSRID(ST_MakePoint(73.7517, 15.5553), 4326)::geography),
    ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', 'Chapora Fort', 'chapora-fort', 'FORT', '17th-century red laterite fort overlooking Vagator Beach and the Chapora river mouth.', 'Panoramic Arabian Sea sunset views', 0, 15.6061, 73.7365, ST_SetSRID(ST_MakePoint(73.7365, 15.6061), 4326)::geography),
    ('44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333301', 'Anjuna Flea & Coastline', 'anjuna-coastline', 'MARKET', 'Rocky headland and weekly market famous for bohemian crafts and cliffside cafes.', 'Cliffside sunsets & local Goan handicrafts', 0, 15.5736, 73.7407, ST_SetSRID(ST_MakePoint(73.7407, 15.5736), 4326)::geography),
    ('44444444-4444-4444-4444-444444444404', '33333333-3333-3333-3333-333333333302', 'City Palace Udaipur', 'city-palace-udaipur', 'FORT', '400-year-old Mewar royal complex perched along the eastern bank of Lake Pichola.', 'Mor Chowk mosaics, museum courtyards & lake panoramas', 40000, 24.5764, 73.6835, ST_SetSRID(ST_MakePoint(73.6835, 24.5764), 4326)::geography),
    ('44444444-4444-4444-4444-444444444405', '33333333-3333-3333-3333-333333333302', 'Ambrai Ghat', 'ambrai-ghat-udaipur', 'LAKE', 'Stone waterfront promenade offering direct reflections of City Palace across Pichola.', 'Golden-hour photography & lakeside strolls', 0, 24.5792, 73.6795, ST_SetSRID(ST_MakePoint(73.6795, 24.5792), 4326)::geography),
    ('44444444-4444-4444-4444-444444444406', '33333333-3333-3333-3333-333333333303', 'Hawa Mahal', 'hawa-mahal-jaipur', 'FORT', 'Five-storey pink sandstone honeycomb facade built in 1799 with 953 jharokha windows.', 'Iconic Wind Palace facade & Old City views', 5000, 26.9239, 75.8267, ST_SetSRID(ST_MakePoint(75.8267, 26.9239), 4326)::geography),
    ('44444444-4444-4444-4444-444444444407', '33333333-3333-3333-3333-333333333303', 'Amer Fort', 'amer-fort-jaipur', 'FORT', 'Hilltop Rajputana citadel overlooking Maota Lake with Sheesh Mahal mirror hall.', 'Sheesh Mahal, elephant ramparts & sunset light show', 10000, 26.9855, 75.8513, ST_SetSRID(ST_MakePoint(75.8513, 26.9855), 4326)::geography),
    ('44444444-4444-4444-4444-444444444408', '33333333-3333-3333-3333-333333333304', 'Hadimba Devi Temple', 'hadimba-temple-manali', 'TEMPLE', '1553 pagoda-style cedarwood shrine nestled inside Dhungri deodar forest.', 'Four-tiered wooden pagoda & peaceful pine forest', 0, 32.2484, 77.1806, ST_SetSRID(ST_MakePoint(77.1806, 32.2484), 4326)::geography),
    ('44444444-4444-4444-4444-444444444409', '33333333-3333-3333-3333-333333333304', 'Solang Valley', 'solang-valley-manali', 'VIEWPOINT', 'High-altitude meadow north of Manali offering cable car rides and winter snow.', 'Paragliding, ropeway & winter skiing', 0, 32.3168, 77.1565, ST_SetSRID(ST_MakePoint(77.1565, 32.3168), 4326)::geography);
