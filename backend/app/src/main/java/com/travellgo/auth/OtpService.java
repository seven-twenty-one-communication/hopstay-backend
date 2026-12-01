package com.travellgo.auth;

import com.travellgo.auth.AuthDtos.OtpChallenge;
import com.travellgo.auth.AuthDtos.OtpRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class OtpService {
    private static final Logger LOGGER = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int OTP_BOUND = 1_000_000;

    private final JdbcTemplate jdbcTemplate;
    private final JwtTokenService jwtTokenService;
    private final List<OtpSender> otpSenders;
    private final long otpExpirationSeconds;
    private final int otpMaxAttempts;
    private final int maxRequestsPerWindow;
    private final long requestWindowSeconds;
    private final long resendCooldownSeconds;

    public OtpService(
            JdbcTemplate jdbcTemplate,
            JwtTokenService jwtTokenService,
            List<OtpSender> otpSenders,
            @Value("${security.jwt.otp-expiration-seconds:300}") long otpExpirationSeconds,
            @Value("${security.jwt.otp-max-attempts:5}") int otpMaxAttempts,
            @Value("${security.jwt.otp-max-requests-per-window:3}") int maxRequestsPerWindow,
            @Value("${security.jwt.otp-request-window-seconds:600}") long requestWindowSeconds,
            @Value("${security.jwt.otp-resend-cooldown-seconds:60}") long resendCooldownSeconds) {
        this.jdbcTemplate = jdbcTemplate;
        this.jwtTokenService = jwtTokenService;
        this.otpSenders = otpSenders;
        this.otpExpirationSeconds = otpExpirationSeconds;
        this.otpMaxAttempts = otpMaxAttempts;
        this.maxRequestsPerWindow = maxRequestsPerWindow;
        this.requestWindowSeconds = requestWindowSeconds;
        this.resendCooldownSeconds = resendCooldownSeconds;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public OtpChallenge requestOtp(OtpRequest request, String remoteAddress) {
        OtpChannel channel = request.channel();
        String target = normalizeTarget(channel, request.target());
        InetAddress ipAddress = parseAddress(remoteAddress);

        List.of("auth-otp-target:" + channel + ":" + target,
                        "auth-otp-ip:" + ipAddress.getHostAddress()).stream()
                .sorted()
                .forEach(this::acquireLock);

        Integer targetRequests = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM auth_otp_challenges
                WHERE channel = ? AND target = ?
                  AND created_at >= CURRENT_TIMESTAMP - (? * INTERVAL '1 second')
                """, Integer.class, channel.name(), target, requestWindowSeconds);
        Integer ipRequests = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM auth_otp_challenges
                WHERE request_ip = ?::inet
                  AND created_at >= CURRENT_TIMESTAMP - (? * INTERVAL '1 second')
                """, Integer.class, ipAddress.getHostAddress(), requestWindowSeconds);
        if (targetRequests >= maxRequestsPerWindow || ipRequests >= maxRequestsPerWindow) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "OTP request limit reached");
        }

        Boolean inCooldown = jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM auth_otp_challenges
                    WHERE channel = ? AND target = ?
                      AND created_at >= CURRENT_TIMESTAMP - (? * INTERVAL '1 second')
                )
                """, Boolean.class, channel.name(), target, resendCooldownSeconds);
        if (Boolean.TRUE.equals(inCooldown)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Wait before requesting another code");
        }

        jdbcTemplate.update("""
                UPDATE auth_otp_challenges
                SET invalidated_at = CURRENT_TIMESTAMP
                WHERE channel = ? AND target = ? AND consumed_at IS NULL AND invalidated_at IS NULL
                """, channel.name(), target);

        UUID challengeId = UUID.randomUUID();
        String code = String.format("%06d", RANDOM.nextInt(OTP_BOUND));
        jdbcTemplate.update("""
                INSERT INTO auth_otp_challenges
                    (id, channel, target, code_hash, request_ip, expires_at)
                VALUES (?, ?, ?, ?, ?::inet, CURRENT_TIMESTAMP + (? * INTERVAL '1 second'))
                """, challengeId, channel.name(), target, jwtTokenService.otpDigest(challengeId, code),
                ipAddress.getHostAddress(), otpExpirationSeconds);

        OtpSender sender = otpSenders.stream()
                .filter(candidate -> candidate.channel() == channel)
                .findFirst()
                .orElse(null);
        if (sender == null) {
            invalidate(challengeId);
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "OTP delivery is not configured for this channel");
        }
        try {
            sender.send(target, code, Duration.ofSeconds(otpExpirationSeconds));
        } catch (OtpDeliveryException ex) {
            LOGGER.warn("OTP delivery failed (channel={}, errorType={})",
                    channel, ex.getClass().getSimpleName());
            invalidate(challengeId);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "OTP delivery is temporarily unavailable");
        }
        return new OtpChallenge(challengeId, otpExpirationSeconds);
    }

    VerifiedOtp verifyOtp(UUID challengeId, String code) {
        List<VerifiedOtp> rows = jdbcTemplate.query("""
                SELECT channel, target, code_hash, expires_at, attempts, consumed_at, invalidated_at
                FROM auth_otp_challenges WHERE id = ? FOR UPDATE
                """, (rs, rowNum) -> new VerifiedOtp(
                challengeId,
                OtpChannel.valueOf(rs.getString("channel")),
                rs.getString("target"),
                rs.getBytes("code_hash"),
                rs.getTimestamp("expires_at").toInstant(),
                rs.getInt("attempts"),
                rs.getTimestamp("consumed_at"),
                rs.getTimestamp("invalidated_at")), challengeId);
        if (rows.isEmpty()) {
            throw unauthorized();
        }

        VerifiedOtp challenge = rows.get(0);
        if (challenge.consumedAt() != null || challenge.invalidatedAt() != null
                || !challenge.expiresAt().isAfter(Instant.now())) {
            if (challenge.consumedAt() == null && challenge.invalidatedAt() == null) {
                invalidate(challengeId);
            }
            throw unauthorized();
        }

        byte[] suppliedDigest = jwtTokenService.otpDigest(challengeId, code);
        if (!MessageDigest.isEqual(challenge.codeHash(), suppliedDigest)) {
            int attempts = challenge.attempts() + 1;
            jdbcTemplate.update("""
                    UPDATE auth_otp_challenges SET attempts = ?,
                        invalidated_at = CASE WHEN ? >= ? THEN CURRENT_TIMESTAMP ELSE invalidated_at END
                    WHERE id = ?
                    """, attempts, attempts, otpMaxAttempts, challengeId);
            throw unauthorized();
        }
        return challenge;
    }

    void consume(UUID challengeId) {
        int updatedRows = jdbcTemplate.update("""
                UPDATE auth_otp_challenges SET consumed_at = CURRENT_TIMESTAMP
                WHERE id = ? AND consumed_at IS NULL AND invalidated_at IS NULL
                """, challengeId);
        if (updatedRows != 1) {
            throw unauthorized();
        }
    }

    private void invalidate(UUID challengeId) {
        jdbcTemplate.update("UPDATE auth_otp_challenges SET invalidated_at = CURRENT_TIMESTAMP WHERE id = ?",
                challengeId);
    }

    private String normalizeTarget(OtpChannel channel, String rawTarget) {
        String target = rawTarget.trim();
        if (channel == OtpChannel.EMAIL) {
            target = target.toLowerCase(java.util.Locale.ROOT);
            if (target.length() > 254 || !target.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address");
            }
            return target;
        }

        String digits = target.replaceAll("[\\s()-]", "");
        if (digits.matches("^[6-9][0-9]{9}$")) {
            return "+91" + digits;
        }
        if (digits.matches("^\\+91[6-9][0-9]{9}$")) {
            return digits;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid Indian mobile number");
    }

    private InetAddress parseAddress(String address) {
        try {
            return InetAddress.getByName(address);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid client address");
        }
    }

    private void acquireLock(String lockKey) {
        jdbcTemplate.execute((ConnectionCallback<Void>) connection -> {
            try (PreparedStatement statement = connection.prepareStatement(
                    "SELECT pg_advisory_xact_lock(hashtext(?))")) {
                statement.setString(1, lockKey);
                statement.execute();
            }
            return null;
        });
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired authentication code");
    }

    record VerifiedOtp(
            UUID id,
            OtpChannel channel,
            String target,
            byte[] codeHash,
            Instant expiresAt,
            int attempts,
            Timestamp consumedAt,
            Timestamp invalidatedAt) {
    }
}
