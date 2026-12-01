package com.travellgo.auth;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger LOGGER = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtp(String fromAddress, String recipient, String code, long expiryMinutes) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromAddress, "Indian Travelgo");
            helper.setTo(recipient);
            helper.setSubject("Your Indian Travelgo verification code");
            helper.setText(
                    "Your verification code is " + code + ". It expires in " + expiryMinutes
                            + " minutes. Do not share this code with anyone.",
                    OtpEmailTemplate.render(code, expiryMinutes));
            mailSender.send(message);
            LOGGER.info("OTP email delivery succeeded (provider=Amazon SES SMTP)");
        } catch (MailException | MessagingException | java.io.UnsupportedEncodingException ex) {
            LOGGER.warn("OTP email delivery failed (provider=Amazon SES SMTP, errorType={})",
                    ex.getClass().getSimpleName());
            throw new OtpDeliveryException("Email OTP delivery failed");
        }
    }
}
