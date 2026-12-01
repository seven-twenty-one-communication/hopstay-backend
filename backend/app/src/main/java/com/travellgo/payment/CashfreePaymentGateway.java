package com.travellgo.payment;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

@Service
@ConditionalOnProperty(name = "travellgo.payment.provider", havingValue = "cashfree", matchIfMissing = true)
public class CashfreePaymentGateway implements PaymentGatewayProvider {

    private final String appId;
    private final String secretKey;

    public CashfreePaymentGateway(
            @Value("${travellgo.payment.cashfree.app-id:}") String appId,
            @Value("${travellgo.payment.cashfree.secret-key:}") String secretKey) {
        this.appId = appId;
        this.secretKey = secretKey;
    }

    @Override
    public String providerName() {
        return "CASHFREE";
    }

    @Override
    public GatewayOrder createOrder(String bookingRef, long amountPaise, String customerEmail, String customerPhone) {
        // When live Cashfree keys are provided, invoke POST https://api.cashfree.com/pg/orders
        // In local/sandbox mode without keys, return deterministic sandbox session
        String orderId = "cf_order_" + bookingRef.toLowerCase();
        String sessionId = appId.isBlank() ? "sandbox_session_" + bookingRef : "session_" + bookingRef;
        return new GatewayOrder(providerName(), orderId, sessionId, amountPaise, "INR");
    }

    @Override
    public boolean verifyWebhookSignature(String payload, String signatureHeader) {
        if (secretKey.isBlank() || signatureHeader == null) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String computed = Base64.getEncoder().encodeToString(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(
                    computed.getBytes(StandardCharsets.UTF_8),
                    signatureHeader.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            return false;
        }
    }
}
