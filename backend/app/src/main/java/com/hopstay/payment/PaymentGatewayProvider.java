package com.hopstay.payment;

/**
 * Pluggable Payment Gateway SPI.
 * Switch providers anytime via hopstay.payment.provider=cashfree|razorpay
 * without changing booking or frontend checkout logic.
 */
public interface PaymentGatewayProvider {
    String providerName();

    GatewayOrder createOrder(String bookingRef, long amountPaise, String customerEmail, String customerPhone);

    boolean verifyWebhookSignature(String payload, String signatureHeader);

    record GatewayOrder(
            String provider,
            String providerOrderId,
            String checkoutSessionId,
            long amountPaise,
            String currency) {
    }
}
