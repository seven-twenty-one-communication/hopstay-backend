-- ============================================================================
-- Migration: V7__create_digilocker_verifications.sql
-- Description: Booking-time DigiLocker Verification (Masked Aadhaar / DL)
-- ============================================================================

CREATE TABLE user_booking_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    booking_id UUID REFERENCES book_bookings(id) ON DELETE SET NULL,
    provider VARCHAR(32) NOT NULL DEFAULT 'CASHFREE_DIGILOCKER',
    doc_type VARCHAR(32) NOT NULL CHECK (doc_type IN ('AADHAAR_MASKED', 'DRIVING_LICENSE')),
    masked_identifier VARCHAR(32),
    verified_name VARCHAR(160),
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'VERIFIED', 'FAILED')),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_booking_verif_user ON user_booking_verifications (user_id, created_at DESC);
