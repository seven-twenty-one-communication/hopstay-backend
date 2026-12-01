package com.travellgo.auth;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

@Component
@ConditionalOnProperty(name = "app.auth.otp.phone-provider", havingValue = "2factor")
public class TwoFactorPhoneOtpSender implements OtpSender {
    private static final Logger LOGGER = LoggerFactory.getLogger(TwoFactorPhoneOtpSender.class);

    private final RestClient restClient;
    private final String apiKey;
    private final String senderId;
    private final String template;

    @Autowired
    public TwoFactorPhoneOtpSender(
            @Value("${app.auth.otp.twofactor.base-url:https://2factor.in}") String baseUrl,
            @Value("${app.auth.otp.twofactor.api-key:}") String apiKey,
            @Value("${app.auth.otp.twofactor.sender-id:}") String senderId,
            @Value("${app.auth.otp.twofactor.template:}") String template,
            @Value("${app.auth.otp.twofactor.connect-timeout-ms:3000}") long connectTimeoutMs,
            @Value("${app.auth.otp.twofactor.read-timeout-ms:5000}") long readTimeoutMs) {
        URI endpoint = URI.create(baseUrl);
        if (!"https".equalsIgnoreCase(endpoint.getScheme()) || endpoint.getHost() == null) {
            throw new IllegalArgumentException("2Factor base URL must use HTTPS");
        }
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofMillis(connectTimeoutMs)).build());
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory).build();
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.template = template;
    }

    TwoFactorPhoneOtpSender(
            RestClient restClient,
            String apiKey,
            String senderId,
            String template) {
        this.restClient = restClient;
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.template = template;
    }

    @Override
    public OtpChannel channel() {
        return OtpChannel.PHONE;
    }

    @Override
    public void send(String target, String code, Duration validity) {
        if (!target.matches("^\\+91[6-9][0-9]{9}$")) {
            throw new OtpDeliveryException("2Factor phone OTP supports Indian numbers only");
        }
        if (apiKey.isBlank() || senderId.isBlank() || template.isBlank()) {
            throw new OtpDeliveryException("2Factor phone OTP is not configured");
        }

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("From", senderId);
        form.add("To", target);
        form.add("TemplateName", template);
        form.add("VAR1", code);

        try {
            JsonNode response = restClient.post()
                    .uri("/API/V1/{apiKey}/ADDON_SERVICES/SEND/TSMS", apiKey)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(JsonNode.class);
            String status = response == null ? "" : response.path("Status").asText();
            if (!"success".equalsIgnoreCase(status)) {
                throw new OtpDeliveryException("2Factor phone OTP delivery failed");
            }
            LOGGER.info("OTP SMS delivery succeeded (provider=2Factor)");
        } catch (RestClientException ex) {
            LOGGER.warn("OTP SMS delivery failed (provider=2Factor, errorType={})",
                    ex.getClass().getSimpleName());
            throw new OtpDeliveryException("2Factor phone OTP delivery failed");
        }
    }
}
