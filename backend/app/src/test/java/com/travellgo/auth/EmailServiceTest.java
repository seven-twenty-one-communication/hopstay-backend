package com.travellgo.auth;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmailServiceTest {
    private final JavaMailSender mailSender = mock(JavaMailSender.class);
    private final EmailService emailService = new EmailService(mailSender);
    private final MimeMessage message = new MimeMessage(Session.getInstance(new Properties()));

    @Test
    void sendsBrandedOtpEmailThroughConfiguredMailSender() throws Exception {
        when(mailSender.createMimeMessage()).thenReturn(message);

        emailService.sendOtp("otp@example.com", "guest@example.com", "042817", 5);

        verify(mailSender).send(message);
        assertThat(message.getSubject()).contains("Indian Travelgo");
        assertThat(message.getAllRecipients()).isNotEmpty();
    }

    @Test
    void sanitizesSmtpFailure() {
        when(mailSender.createMimeMessage()).thenReturn(message);
        doThrow(new MailSendException("SMTP detail with secret")).when(mailSender).send(message);

        assertThatThrownBy(() ->
                emailService.sendOtp("otp@example.com", "guest@example.com", "042817", 5))
                .isInstanceOf(OtpDeliveryException.class)
                .hasMessage("Email OTP delivery failed")
                .hasNoCause();
    }
}
