package com.travellgo.verification;

import java.util.UUID;

/**
 * Pluggable DigiLocker Verification SPI.
 * Triggered ONLY at booking / ride checkout (never at ordinary traveller signup).
 * Switch between Cashfree Verification, Setu, or direct API Setu via config.
 */
public interface DigiLockerProvider {
    String providerName();

    DigiLockerInitResult initiateVerification(UUID userId, UUID bookingId, String docType);

    DigiLockerVerifyResult completeVerification(UUID verificationId, String authCode);

    record DigiLockerInitResult(
            UUID verificationId,
            String provider,
            String redirectUrl,
            String status) {
    }

    record DigiLockerVerifyResult(
            UUID verificationId,
            String docType,
            String maskedIdentifier,
            String verifiedName,
            String status) {
    }
}
