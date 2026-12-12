-- ============================================================================
-- Migration: V8__hopstay_ui_alignment.sql
-- Description: Image URLs, Dining, Experiences, Admin CMS Guides & Handovers
-- ============================================================================

ALTER TABLE loc_destinations ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE loc_attractions ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE prop_properties ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE veh_listings ADD COLUMN IF NOT EXISTS image_url TEXT;

UPDATE loc_destinations SET image_url = 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'baga-beach-goa';
UPDATE loc_destinations SET image_url = 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'lake-pichola-udaipur';
UPDATE loc_destinations SET image_url = 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'pink-city-jaipur';
UPDATE loc_destinations SET image_url = 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'old-manali-himachal';

UPDATE prop_properties SET image_url = 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'casa-mariposa-baga';
UPDATE prop_properties SET image_url = 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'mewar-jharokha-haveli';
UPDATE prop_properties SET image_url = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'amer-courtyard-suite';
UPDATE prop_properties SET image_url = 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80' WHERE slug = 'deodar-pine-cabin';

UPDATE veh_listings SET image_url = 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=80' WHERE slug = 'honda-activa-6g-baga';
UPDATE veh_listings SET image_url = 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80' WHERE slug = 'royal-enfield-classic-manali';
UPDATE veh_listings SET image_url = 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80' WHERE slug = 'maruti-swift-selfdrive-jaipur';
UPDATE veh_listings SET image_url = 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1000&q=80' WHERE slug = 'udaipur-old-city-shuttle';

CREATE TABLE IF NOT EXISTS loc_dining (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_slug VARCHAR(80) NOT NULL,
    name VARCHAR(160) NOT NULL,
    cuisine VARCHAR(120) NOT NULL,
    tag VARCHAR(60) NOT NULL,
    price_for_two_paise BIGINT NOT NULL DEFAULT 120000,
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS loc_experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_slug VARCHAR(80) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(280) NOT NULL,
    badge VARCHAR(60) NOT NULL,
    price_paise BIGINT NOT NULL,
    unit_label VARCHAR(40) NOT NULL DEFAULT 'per person',
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cms_destination_guides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(140) NOT NULL UNIQUE,
    title VARCHAR(160) NOT NULL,
    region_label VARCHAR(100) NOT NULL,
    editorial_summary TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('PUBLISHED', 'IN_REVIEW', 'ARCHIVED')),
    needs_90_day_review BOOLEAN NOT NULL DEFAULT FALSE,
    last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS veh_handovers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_ref VARCHAR(32) NOT NULL,
    guest_name VARCHAR(120) NOT NULL,
    vehicle_title VARCHAR(160) NOT NULL,
    pickup_hub VARCHAR(160) NOT NULL,
    helmets_count INT NOT NULL DEFAULT 2,
    fuel_percent INT NOT NULL DEFAULT 90,
    status VARCHAR(24) NOT NULL DEFAULT 'READY_FOR_PICKUP' CHECK (status IN ('READY_FOR_PICKUP', 'ACTIVE_RIDE', 'RETURNED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO loc_dining (city_slug, name, cuisine, tag, price_for_two_paise, image_url) VALUES
('goa', 'Gunpowder Assagao', 'South Indian & Coastal Curries', 'Garden Courtyard', 180000, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'),
('goa', 'Thalassa Siolim', 'Greek & Sunset Seafood', 'Riverfront', 240000, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80'),
('jaipur', 'Bar Palladio', 'Italian & Royal Cocktails', 'Heritage Palace', 220000, 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80'),
('udaipur', 'Ambrai Waterfront', 'Mewari Thali & Lake Views', 'Lakefront', 160000, 'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=900&q=80');

INSERT INTO loc_experiences (city_slug, title, description, badge, price_paise, unit_label, image_url) VALUES
('goa', 'Backwater Sunset Kayaking', 'Guided mangrove paddle near Sal backwaters with safety gear.', 'Water Activity', 110000, 'per person', 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80'),
('goa', 'Fontainhas Heritage Walk', '90-minute Latin Quarter architecture & bakery trail.', 'Local Guide', 75000, 'per person', 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80'),
('jaipur', 'Pink City Dawn Bazaar Walk', 'Early morning flower market, lassi & stepwell walk.', 'Cultural', 85000, 'per person', 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80');

INSERT INTO cms_destination_guides (slug, title, region_label, editorial_summary, status, needs_90_day_review) VALUES
('baga-beach-goa', 'North Goa Coastal Guide', 'Goa', 'Best beaches, Portuguese quarters, and legal scooty hubs from Baga to Chapora.', 'PUBLISHED', FALSE),
('lake-pichola-udaipur', 'Udaipur Lakes & Havelis', 'Rajasthan', 'Waterfront heritage stays, sunset ghats, and old-city electric shuttles.', 'PUBLISHED', FALSE),
('old-manali-himachal', 'Old Manali & Solang Trails', 'Himachal Pradesh', 'Cedar cabins, high-altitude bike routes, and off-season packing tips.', 'IN_REVIEW', TRUE);

INSERT INTO veh_handovers (booking_ref, guest_name, vehicle_title, pickup_hub, helmets_count, fuel_percent, status) VALUES
('HOP-84921', 'Aarav Mehta', 'Honda Activa 6G (GA-03-T-4821)', 'Baga Calangute Main Hub, North Goa', 2, 95, 'READY_FOR_PICKUP'),
('HOP-84918', 'Riya Kapoor', 'Royal Enfield Classic 350 (HP-58-T-1904)', 'Old Manali Bridge Stand, Manali', 2, 80, 'ACTIVE_RIDE');
