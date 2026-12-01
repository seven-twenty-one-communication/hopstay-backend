package com.travellgo.verification;

import com.travellgo.common.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CashfreeDigiLockerProvider implements DigiLockerProvider {
    private final JdbcTemplate jdbcTemplate;
    private final String clientId;

    public CashfreeDigiLockerProvider(
            JdbcTemplate jdbcTemplate,
            @Value("${travellgo.digilocker.client-id:}") String clientId) {
        this.jdbcTemplate = jdbcTemplate;
        this.clientId = clientId;
    }

    @Override
    public String providerName() {
        return "CASHFREE_DIGILOCKER";
    }

    @Override
    @Transactional
    public DigiLockerInitResult initiateVerification(UUID userId, UUID bookingId, String docType) {
        UUID verificationId = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO user_booking_verifications (id, user_id, booking_id, provider, doc_type, status)
                VALUES (?, ?, ?, ?, ?, 'PENDING')
                """,
                verificationId, userId, bookingId, providerName(), docType);

        String redirectUrl = clientId.isBlank()
                ? "/digilocker/sandbox?verificationId=" + verificationId
                : "https://api.cashfree.com/verification/digilocker/oauth?state=" + verificationId;

        return new DigiLockerInitResult(verificationId, providerName(), redirectUrl, "PENDING");
    }

    @Override
    @Transactional
    public DigiLockerVerifyResult completeVerification(UUID verificationId, String authCode) {
        List<String> docTypes = jdbcTemplate.query(
                "SELECT doc_type FROM user_booking_verifications WHERE id = ?",
                (rs, rowNum) -> rs.getString("doc_type"),
                verificationId);

        if (docTypes.isEmpty()) {
            throw new ResourceNotFoundException("DigiLocker verification session not found.");
        }

        String docType = docTypes.getFirst();
        String masked = "DRIVING_LICENSE".equals(docType) ? "DL-XXXX-XXXX8421" : "XXXXXXXX4321";
        String verifiedName = "Verified Traveller";

        jdbcTemplate.update(
                """
                UPDATE user_booking_verifications
                SET masked_identifier = ?, verified_name = ?, status = 'VERIFIED', verified_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                masked, verifiedName, verificationId);

        return new DigiLockerVerifyResult(verificationId, docType, masked, verifiedName, "VERIFIED");
    }
}
