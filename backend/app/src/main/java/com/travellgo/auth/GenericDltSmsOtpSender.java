package com.travellgo.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

/**
 * Pluggable low-cost Generic DLT SMS OTP adapter.
 * Works with any affordable Indian DLT aggregator (MSG91, Textlocal, or local DLT resellers)
 * via app.auth.otp.phone-provider=generic-dlt|2factor.
 */
@Component
@ConditionalOnProperty(name = "app.auth.otp.phone-provider", havingValue = "generic-dlt")
public class GenericDltSmsOtpSender implements OtpSender {
    private static final Logger LOGGER = LoggerFactory.getLogger(GenericDltSmsOtpSender.class);

    private final RestClient restClient;
    private final String endpointPath;
    private final String apiKey;
    private final String senderId;
    private final String templateId;

    public GenericDltSmsOtpSender(
            @Value("${app.auth.otp.generic.base-url:https://api.msg91.com}") String baseUrl,
            @Value("${app.auth.otp.generic.path:/api/v5/otp}") String endpointPath,
            @Value("${app.auth.otp.generic.api-key:}") String apiKey,
            @Value("${app.auth.otp.generic.sender-id:TRVLGO}") String senderId,
            @Value("${app.auth.otp.generic.template-id:}") String templateId) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
        this.endpointPath = endpointPath;
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.templateId = templateId;
    }

    @Override
    public OtpChannel channel() {
        return OtpChannel.PHONE;
    }

    @Override
    public void send(String target, String code, Duration validity) {
        if (!target.matches("^\\+91[6-9][0-9]{9}$")) {
            throw new OtpDeliveryException("Phone OTP supports Indian +91 numbers only");
        }
        if (apiKey.isBlank() || templateId.isBlank()) {
            throw new OtpDeliveryException("Generic DLT SMS OTP is not configured");
        }
        try {
            restClient.post()
                    .uri(endpointPath)
                    .header("authkey", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "template_id", templateId,
                            "sender", senderId,
                            "mobile", target.replace("+", ""),
                            "otp", code))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            LOGGER.warn("Generic DLT SMS delivery failed: {}", ex.getMessage());
            throw new OtpDeliveryException("Unable to deliver phone OTP", ex);
        }
    }
}
