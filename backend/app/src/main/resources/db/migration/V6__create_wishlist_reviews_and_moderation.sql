-- ============================================================================
-- Migration: V6__create_wishlist_reviews_and_moderation.sql
-- Description: Wishlists, Verified Reviews, and Partner/Vendor Moderation
-- ============================================================================

CREATE TABLE user_wishlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_wishlist UNIQUE (user_id, property_id)
);

CREATE TABLE review_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES book_bookings(id) ON DELETE SET NULL,
    property_id UUID NOT NULL REFERENCES prop_properties(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(1000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_review_property ON review_reviews (property_id, created_at DESC);
