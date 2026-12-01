package com.travellgo.auth;

import com.travellgo.auth.AuthDtos.AuthTokens;
import com.travellgo.auth.AuthDtos.OtpChallenge;
import com.travellgo.auth.AuthDtos.OtpRequest;
import com.travellgo.auth.AuthDtos.OtpVerification;
import com.travellgo.auth.AuthDtos.ProfileResponse;
import com.travellgo.auth.AuthDtos.ProfileUpdate;
import com.travellgo.auth.AuthDtos.RoleRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

import static com.travellgo.auth.JwtAuthenticationFilter.AuthenticatedUser;

@Service
public class IdentityAuthService {
    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcTemplate jdbcTemplate;
    private final JwtTokenService jwtTokenService;
    private final OtpService otpService;
    private final long refreshTokenExpirationMs;
    private final String termsPolicyVersion;
    private final String privacyPolicyVersion;

    public IdentityAuthService(
            JdbcTemplate jdbcTemplate,
            JwtTokenService jwtTokenService,
            OtpService otpService,
            @Value("${security.jwt.refresh-token-expiration-ms:604800000}") long refreshTokenExpirationMs,
            @Value("${app.auth.consent.terms-version:v1}") String termsPolicyVersion,
            @Value("${app.auth.consent.privacy-version:v1}") String privacyPolicyVersion) {
        this.jdbcTemplate = jdbcTemplate;
        this.jwtTokenService = jwtTokenService;
        this.otpService = otpService;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
        this.termsPolicyVersion = termsPolicyVersion;
        this.privacyPolicyVersion = privacyPolicyVersion;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public OtpChallenge requestOtp(OtpRequest request, String remoteAddress) {
        return otpService.requestOtp(request, remoteAddress);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthTokens verifyOtp(OtpVerification verification, String remoteAddress) {
        OtpService.VerifiedOtp challenge = otpService.verifyOtp(verification.challengeId(), verification.code());

        Account account = findAccount(challenge.channel(), challenge.target());
        if (account == null && (!verification.acceptTerms() || !verification.acceptPrivacy())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Accept the current terms and privacy notice to create an account");
        }
        otpService.consume(verification.challengeId());
        Instant now = Instant.now();
        UUID userId;
        if (account == null) {
            userId = createAccount(challenge, verification, remoteAddress);
        } else {
            if (!"ACTIVE".equals(account.status())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not available");
            }
            userId = account.id();
            jdbcTemplate.update(challenge.channel() == OtpChannel.EMAIL
                            ? "UPDATE auth_users SET email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?"
                            : "UPDATE auth_users SET phone_verified_at = COALESCE(phone_verified_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    userId);
            recordConsent(userId, verification, remoteAddress);
            jdbcTemplate.update("""
                    INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type, details)
                    VALUES (?, ?, 'AUTHENTICATED', jsonb_build_object('channel', ?))
                    """, userId, userId, challenge.channel().name());
        }
        return createSession(userId, now);
    }

    @Transactional
    public AuthTokens loginWithGoogle(AuthDtos.GoogleLoginRequest request, String remoteAddress) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Account existing = findAccount(OtpChannel.EMAIL, normalizedEmail);
        Instant now = Instant.now();
        UUID userId;
        if (existing == null) {
            if (!request.acceptTerms() || !request.acceptPrivacy()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Terms and privacy consent are required");
            }
            userId = UUID.randomUUID();
            jdbcTemplate.update("""
                    INSERT INTO auth_users (id, email, email_verified_at)
                    VALUES (?, ?, CURRENT_TIMESTAMP)
                    """, userId, normalizedEmail);
            jdbcTemplate.update("INSERT INTO auth_user_roles (user_id, role_name) VALUES (?, 'ROLE_GUEST')", userId);
            jdbcTemplate.update(
                    "INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)",
                    userId, request.displayName());
            InetAddress ip = parseAddress(remoteAddress);
            insertConsent(userId, "TERMS", termsPolicyVersion, ip);
            insertConsent(userId, "PRIVACY", privacyPolicyVersion, ip);
            jdbcTemplate.update("""
                    INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type, details)
                    VALUES (?, ?, 'ACCOUNT_CREATED', jsonb_build_object('channel', 'GOOGLE_GMAIL'))
                    """, userId, userId);
        } else {
            if (!"ACTIVE".equals(existing.status())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not active");
            }
            userId = existing.id();
            jdbcTemplate.update(
                    "UPDATE auth_users SET email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP) WHERE id = ?",
                    userId);
        }
        return createSession(userId, now);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthTokens refresh(String refreshToken) {
        String tokenHash = jwtTokenService.hashRefreshToken(refreshToken);
        List<RefreshRow> rows = jdbcTemplate.query("""
                SELECT r.id AS token_id, r.session_id, r.expires_at AS token_expires_at,
                       r.consumed_at, r.revoked_at AS token_revoked_at,
                       s.user_id, s.expires_at AS session_expires_at, s.revoked_at AS session_revoked_at
                FROM auth_refresh_tokens r
                JOIN auth_sessions s ON s.id = r.session_id
                WHERE r.token_hash = decode(?, 'hex')
                FOR UPDATE OF r, s
                """, (rs, rowNum) -> new RefreshRow(
                rs.getObject("token_id", UUID.class),
                rs.getObject("session_id", UUID.class),
                rs.getObject("user_id", UUID.class),
                rs.getTimestamp("token_expires_at").toInstant(),
                rs.getTimestamp("session_expires_at").toInstant(),
                rs.getTimestamp("consumed_at"),
                rs.getTimestamp("token_revoked_at"),
                rs.getTimestamp("session_revoked_at")), tokenHash);
        if (rows.isEmpty()) {
            throw unauthorized();
        }

        RefreshRow token = rows.get(0);
        if (token.consumedAt() != null) {
            revokeSession(token.sessionId(), token.userId(), "REFRESH_TOKEN_REUSE");
            throw unauthorized();
        }
        if (token.tokenRevokedAt() != null || token.sessionRevokedAt() != null
                || !token.tokenExpiresAt().isAfter(Instant.now())
                || !token.sessionExpiresAt().isAfter(Instant.now())) {
            revokeSession(token.sessionId(), token.userId(), "REFRESH_TOKEN_EXPIRED");
            throw unauthorized();
        }

        Instant expiry = Instant.now().plusMillis(refreshTokenExpirationMs);
        String nextRefreshToken = newRefreshToken();
        UUID nextTokenId = UUID.randomUUID();
        jdbcTemplate.update("""
                UPDATE auth_refresh_tokens SET consumed_at = CURRENT_TIMESTAMP, replaced_by = ?
                WHERE id = ?
                """, nextTokenId, token.tokenId());
        jdbcTemplate.update("""
                INSERT INTO auth_refresh_tokens (id, session_id, token_hash, expires_at)
                VALUES (?, ?, decode(?, 'hex'), ?)
                """, nextTokenId, token.sessionId(), jwtTokenService.hashRefreshToken(nextRefreshToken),
                Timestamp.from(expiry));
        jdbcTemplate.update("""
                UPDATE auth_sessions SET expires_at = ?, last_used_at = CURRENT_TIMESTAMP WHERE id = ?
                """, Timestamp.from(expiry), token.sessionId());

        return tokens(token.userId(), token.sessionId(), nextRefreshToken);
    }

    @Transactional
    public void logout(AuthenticatedUser principal) {
        revokeSession(principal.sessionId(), principal.userId(), "LOGOUT");
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(UUID userId) {
        List<ProfileResponse> profiles = jdbcTemplate.query("""
                SELECT u.id, u.email, u.phone_e164, u.email_verified_at, u.phone_verified_at,
                       p.display_name, p.preferred_language
                FROM auth_users u JOIN user_profiles p ON p.user_id = u.id
                WHERE u.id = ?
                """, (rs, rowNum) -> new ProfileResponse(
                rs.getObject("id", UUID.class),
                rs.getString("email"),
                rs.getString("phone_e164"),
                rs.getTimestamp("email_verified_at") != null,
                rs.getTimestamp("phone_verified_at") != null,
                rs.getString("display_name"),
                rs.getString("preferred_language"),
                List.of(),
                List.of()), userId);
        if (profiles.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found");
        }

        ProfileResponse profile = profiles.get(0);
        List<String> roles = jdbcTemplate.queryForList("""
                SELECT role_name FROM auth_user_roles WHERE user_id = ? ORDER BY role_name
                """, String.class, userId);
        List<RoleRequest> roleRequests = jdbcTemplate.query("""
                SELECT id, requested_role, status, created_at
                FROM auth_role_requests WHERE user_id = ? ORDER BY created_at DESC
                """, (rs, rowNum) -> new RoleRequest(
                rs.getObject("id", UUID.class),
                rs.getString("requested_role"),
                rs.getString("status"),
                rs.getTimestamp("created_at").toInstant().toString()), userId);
        return new ProfileResponse(profile.userId(), profile.email(), profile.phone(),
                profile.emailVerified(), profile.phoneVerified(), profile.displayName(),
                profile.preferredLanguage(), roles, roleRequests);
    }

    @Transactional
    public void updateProfile(UUID userId, ProfileUpdate update) {
        jdbcTemplate.update("""
                UPDATE user_profiles
                SET display_name = ?, preferred_language = ?, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
                """, update.displayName(), update.preferredLanguage() == null ? "en" : update.preferredLanguage(),
                userId);
    }

    @Transactional
    public RoleRequest requestRole(UUID userId, String role) {
        String roleName = switch (role) {
            case "HOST" -> "ROLE_HOST";
            case "VEHICLE_PROVIDER" -> "ROLE_VEHICLE_PROVIDER";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported role request");
        };
        Boolean alreadyGranted = jdbcTemplate.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM auth_user_roles WHERE user_id = ? AND role_name = ?)
                """, Boolean.class, userId, roleName);
        if (Boolean.TRUE.equals(alreadyGranted)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Role is already assigned");
        }
        Boolean pending = jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM auth_role_requests WHERE user_id = ?
                      AND requested_role = ? AND status = 'PENDING'
                )
                """, Boolean.class, userId, roleName);
        if (Boolean.TRUE.equals(pending)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Role request is already pending");
        }

        UUID requestId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO auth_role_requests (id, user_id, requested_role)
                VALUES (?, ?, ?)
                """, requestId, userId, roleName);
        jdbcTemplate.update("""
                INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type, details)
                VALUES (?, ?, 'ROLE_REQUESTED', jsonb_build_object('role', ?))
                """, userId, userId, roleName);
        return new RoleRequest(requestId, roleName, "PENDING", Instant.now().toString());
    }

    @Transactional
    public AuthDtos.ConsentResponse updateConsent(
            UUID userId, String type, boolean accepted, String remoteAddress) {
        String consentType = switch (type.toUpperCase()) {
            case "TERMS" -> "TERMS";
            case "PRIVACY" -> "PRIVACY";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported consent type");
        };
        String policyVersion = consentType.equals("TERMS") ? termsPolicyVersion : privacyPolicyVersion;
        InetAddress ipAddress = parseAddress(remoteAddress);
        jdbcTemplate.update("""
                INSERT INTO user_consents (user_id, consent_type, policy_version, decision, request_ip)
                VALUES (?, ?, ?, ?, ?::inet)
                """, userId, consentType, policyVersion, accepted ? "ACCEPTED" : "WITHDRAWN",
                ipAddress.getHostAddress());
        jdbcTemplate.update("""
                INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type, details)
                VALUES (?, ?, 'CONSENT_UPDATED', jsonb_build_object('type', ?, 'decision', ?))
                """, userId, userId, consentType, accepted ? "ACCEPTED" : "WITHDRAWN");
        return new AuthDtos.ConsentResponse(consentType, policyVersion, accepted);
    }

    private UUID createAccount(OtpService.VerifiedOtp challenge, OtpVerification verification, String remoteAddress) {
        UUID userId = UUID.randomUUID();
        String email = challenge.channel() == OtpChannel.EMAIL ? challenge.target() : null;
        String phone = challenge.channel() == OtpChannel.PHONE ? challenge.target() : null;
        jdbcTemplate.update("""
                INSERT INTO auth_users (id, email, phone_e164, email_verified_at, phone_verified_at)
                VALUES (?, ?, ?, CASE WHEN ? THEN CURRENT_TIMESTAMP END,
                              CASE WHEN ? THEN CURRENT_TIMESTAMP END)
                """, userId, email, phone, email != null, phone != null);
        jdbcTemplate.update("INSERT INTO auth_user_roles (user_id, role_name) VALUES (?, 'ROLE_GUEST')", userId);
        jdbcTemplate.update("INSERT INTO user_profiles (user_id) VALUES (?)", userId);
        recordConsent(userId, verification, remoteAddress);
        jdbcTemplate.update("""
                INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type, details)
                VALUES (?, ?, 'ACCOUNT_CREATED', jsonb_build_object('channel', ?))
                """, userId, userId, challenge.channel().name());
        return userId;
    }

    private void recordConsent(UUID userId, OtpVerification verification, String remoteAddress) {
        InetAddress ipAddress = parseAddress(remoteAddress);
        if (verification.acceptTerms()) {
            insertConsent(userId, "TERMS", termsPolicyVersion, ipAddress);
        }
        if (verification.acceptPrivacy()) {
            insertConsent(userId, "PRIVACY", privacyPolicyVersion, ipAddress);
        }
    }

    private void insertConsent(UUID userId, String type, String version, InetAddress ipAddress) {
        jdbcTemplate.update("""
                INSERT INTO user_consents (user_id, consent_type, policy_version, decision, request_ip)
                VALUES (?, ?, ?, 'ACCEPTED', ?::inet)
                """, userId, type, version, ipAddress.getHostAddress());
    }

    private Account findAccount(OtpChannel channel, String target) {
        String sql = channel == OtpChannel.EMAIL
                ? "SELECT id, status FROM auth_users WHERE lower(email) = lower(?)"
                : "SELECT id, status FROM auth_users WHERE phone_e164 = ?";
        List<Account> accounts = jdbcTemplate.query(sql, (rs, rowNum) ->
                new Account(rs.getObject("id", UUID.class), rs.getString("status")), target);
        return accounts.isEmpty() ? null : accounts.get(0);
    }

    private AuthTokens createSession(UUID userId, Instant now) {
        UUID sessionId = UUID.randomUUID();
        Instant refreshExpiry = now.plusMillis(refreshTokenExpirationMs);
        String refreshToken = newRefreshToken();
        jdbcTemplate.update("""
                INSERT INTO auth_sessions (id, user_id, expires_at) VALUES (?, ?, ?)
                """, sessionId, userId, Timestamp.from(refreshExpiry));
        UUID tokenId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO auth_refresh_tokens (id, session_id, token_hash, expires_at)
                VALUES (?, ?, decode(?, 'hex'), ?)
                """, tokenId, sessionId, jwtTokenService.hashRefreshToken(refreshToken),
                Timestamp.from(refreshExpiry));
        return tokens(userId, sessionId, refreshToken);
    }

    private AuthTokens tokens(UUID userId, UUID sessionId, String refreshToken) {
        List<String> roles = jdbcTemplate.queryForList(
                "SELECT role_name FROM auth_user_roles WHERE user_id = ? ORDER BY role_name",
                String.class, userId);
        return new AuthTokens(userId,
                jwtTokenService.issueAccessToken(userId, sessionId, roles),
                refreshToken, "Bearer", jwtTokenService.accessTokenExpirationSeconds(), roles);
    }

    private void revokeSession(UUID sessionId, UUID userId, String eventType) {
        jdbcTemplate.update("""
                UPDATE auth_sessions SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP)
                WHERE id = ?
                """, sessionId);
        jdbcTemplate.update("""
                UPDATE auth_refresh_tokens SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP)
                WHERE session_id = ?
                """, sessionId);
        jdbcTemplate.update("""
                INSERT INTO auth_audit_events (actor_user_id, subject_user_id, event_type)
                VALUES (?, ?, ?)
                """, userId, userId, eventType);
    }

    private InetAddress parseAddress(String address) {
        try {
            return InetAddress.getByName(address);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid client address");
        }
    }

    private String newRefreshToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired authentication code");
    }

    private record Account(UUID id, String status) {
    }

    private record RefreshRow(
            UUID tokenId,
            UUID sessionId,
            UUID userId,
            Instant tokenExpiresAt,
            Instant sessionExpiresAt,
            Timestamp consumedAt,
            Timestamp tokenRevokedAt,
            Timestamp sessionRevokedAt) {
    }
}
