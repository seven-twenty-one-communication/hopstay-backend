CREATE TABLE auth_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(254),
    phone_e164 VARCHAR(16),
    email_verified_at TIMESTAMPTZ,
    phone_verified_at TIMESTAMPTZ,
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'LOCKED', 'DISABLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_auth_user_contact CHECK (email IS NOT NULL OR phone_e164 IS NOT NULL)
);

CREATE UNIQUE INDEX uq_auth_users_email ON auth_users (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX uq_auth_users_phone ON auth_users (phone_e164) WHERE phone_e164 IS NOT NULL;

CREATE TABLE auth_roles (
    name VARCHAR(40) PRIMARY KEY,
    description VARCHAR(160) NOT NULL
);

INSERT INTO auth_roles (name, description) VALUES
    ('ROLE_GUEST', 'Traveller account'),
    ('ROLE_HOST', 'Accommodation host'),
    ('ROLE_VEHICLE_PROVIDER', 'Vehicle rental provider'),
    ('ROLE_ADMIN_OPS', 'Operations administrator'),
    ('ROLE_ADMIN_FINANCE', 'Finance administrator'),
    ('ROLE_SUPPORT', 'Support administrator'),
    ('ROLE_SUPER_ADMIN', 'Super administrator');

CREATE TABLE auth_user_roles (
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    role_name VARCHAR(40) NOT NULL REFERENCES auth_roles(name),
    granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    granted_by UUID REFERENCES auth_users(id),
    PRIMARY KEY (user_id, role_name)
);

CREATE TABLE auth_otp_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel VARCHAR(8) NOT NULL CHECK (channel IN ('EMAIL', 'PHONE')),
    target VARCHAR(254) NOT NULL,
    code_hash BYTEA NOT NULL,
    request_ip INET NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts SMALLINT NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
    consumed_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ
);

CREATE INDEX idx_auth_otp_target_created ON auth_otp_challenges (channel, target, created_at DESC);
CREATE INDEX idx_auth_otp_ip_created ON auth_otp_challenges (request_ip, created_at DESC);

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_auth_sessions_user_active ON auth_sessions (user_id, expires_at)
    WHERE revoked_at IS NULL;

CREATE TABLE auth_refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES auth_sessions(id) ON DELETE CASCADE,
    token_hash BYTEA NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    replaced_by UUID REFERENCES auth_refresh_tokens(id)
);

CREATE INDEX idx_auth_refresh_session_active ON auth_refresh_tokens (session_id, expires_at)
    WHERE consumed_at IS NULL AND revoked_at IS NULL;

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
    display_name VARCHAR(120),
    avatar_url VARCHAR(500),
    preferred_language VARCHAR(12) NOT NULL DEFAULT 'en',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    consent_type VARCHAR(32) NOT NULL CHECK (consent_type IN ('TERMS', 'PRIVACY')),
    policy_version VARCHAR(80) NOT NULL,
    decision VARCHAR(12) NOT NULL CHECK (decision IN ('ACCEPTED', 'WITHDRAWN')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    request_ip INET NOT NULL
);

CREATE TABLE auth_role_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    requested_role VARCHAR(40) NOT NULL REFERENCES auth_roles(name),
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES auth_users(id),
    review_reason VARCHAR(500)
);

CREATE UNIQUE INDEX uq_auth_role_request_pending
    ON auth_role_requests (user_id, requested_role) WHERE status = 'PENDING';
CREATE TABLE auth_audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES auth_users(id),
    subject_user_id UUID REFERENCES auth_users(id),
    event_type VARCHAR(64) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_audit_subject_created ON auth_audit_events (subject_user_id, created_at DESC);
