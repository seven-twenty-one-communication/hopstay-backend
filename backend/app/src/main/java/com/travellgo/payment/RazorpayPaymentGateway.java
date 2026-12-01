package com.travellgo.payment;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
@ConditionalOnProperty(name = "travellgo.payment.provider", havingValue = "razorpay")
public class RazorpayPaymentGateway implements PaymentGatewayProvider {

    private final String webhookSecret;

    public RazorpayPaymentGateway(
            @Value("${travellgo.payment.razorpay.webhook-secret:}") String webhookSecret) {
        this.webhookSecret = webhookSecret;
    }

    @Override
    public String providerName() {
        return "RAZORPAY";
    }

    @Override
    public GatewayOrder createOrder(String bookingRef, long amountPaise, String customerEmail, String customerPhone) {
        String orderId = "rzp_order_" + bookingRef.toLowerCase();
        return new GatewayOrder(providerName(), orderId, orderId, amountPaise, "INR");
    }

    @Override
    public boolean verifyWebhookSignature(String payload, String signatureHeader) {
        if (webhookSecret.isBlank() || signatureHeader == null) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String computed = HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(
                    computed.getBytes(StandardCharsets.UTF_8),
                    signatureHeader.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            return false;
        }
    }
}
