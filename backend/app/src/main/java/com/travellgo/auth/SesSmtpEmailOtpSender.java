package com.travellgo.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@ConditionalOnProperty(name = "app.auth.otp.email-provider", havingValue = "ses-smtp")
public class SesSmtpEmailOtpSender implements OtpSender {
    private final EmailService emailService;
    private final String senderAddress;

    public SesSmtpEmailOtpSender(
            EmailService emailService,
            @Value("${app.auth.otp.email-from:}") String senderAddress) {
        this.emailService = emailService;
        this.senderAddress = senderAddress;
    }

    @Override
    public OtpChannel channel() {
        return OtpChannel.EMAIL;
    }

    @Override
    public void send(String target, String code, Duration validity) {
        if (senderAddress.isBlank()) {
            throw new OtpDeliveryException("Email OTP delivery is not configured");
        }
        emailService.sendOtp(senderAddress, target, code, Math.max(1, validity.toMinutes()));
    }
}
