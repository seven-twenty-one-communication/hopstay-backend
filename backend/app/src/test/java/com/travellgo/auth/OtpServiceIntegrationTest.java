package com.travellgo.auth;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class OtpServiceIntegrationTest {
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres"));

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtTokenService jwtTokenService;

    @MockitoBean(name = "phoneOtpSender")
    private OtpSender phoneOtpSender;

    @MockitoBean(name = "emailOtpSender")
    private OtpSender emailOtpSender;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("management.health.redis.enabled", () -> false);
    }

    @BeforeEach
    void resetStateAndProviderMocks() {
        jdbcTemplate.execute("TRUNCATE TABLE auth_users CASCADE");
        jdbcTemplate.update("DELETE FROM auth_otp_challenges");
        reset(phoneOtpSender, emailOtpSender);
        when(phoneOtpSender.channel()).thenReturn(OtpChannel.PHONE);
        when(emailOtpSender.channel()).thenReturn(OtpChannel.EMAIL);
    }

    @Test
    void storesOnlyOtpDigestAndDeliversOnlyRequestedChannel() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/otp/request")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(Map.of(
                                "channel", "PHONE",
                                "target", "9876543210"))))
                .andExpect(status().isAccepted())
                .andReturn();

        JsonNode response = objectMapper.readTree(result.getResponse().getContentAsByteArray());
        UUID challengeId = UUID.fromString(response.path("challengeId").asText());
        var target = org.mockito.ArgumentCaptor.forClass(String.class);
        var code = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(phoneOtpSender).send(target.capture(), code.capture(), eq(Duration.ofSeconds(300)));
        verify(emailOtpSender, never()).send(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any());

        assertThat(response.path("expiresInSeconds").asLong()).isEqualTo(300);
        assertThat(target.getValue()).isEqualTo("+919876543210");
        assertThat(code.getValue()).matches("[0-9]{6}");

        byte[] storedHash = jdbcTemplate.queryForObject(
                "SELECT code_hash FROM auth_otp_challenges WHERE id = ?", byte[].class, challengeId);
        assertThat(storedHash).containsExactly(jwtTokenService.otpDigest(challengeId, code.getValue()));
        assertThat(storedHash).isNotEqualTo(code.getValue().getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void emailOtpUsesOnlyEmailProviderAndCodeCanBeConsumedOnce() throws Exception {
        MvcResult request = mockMvc.perform(post("/api/v1/auth/otp/request")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(Map.of(
                                "channel", "EMAIL",
                                "target", "Guest@Example.com"))))
                .andExpect(status().isAccepted())
                .andReturn();
        UUID challengeId = UUID.fromString(objectMapper.readTree(request.getResponse().getContentAsByteArray())
                .path("challengeId").asText());
        var code = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(emailOtpSender).send(eq("guest@example.com"), code.capture(), eq(Duration.ofSeconds(300)));
        verify(phoneOtpSender, never()).send(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any());

        byte[] verification = objectMapper.writeValueAsBytes(Map.of(
                "challengeId", challengeId,
                "code", code.getValue(),
                "acceptTerms", true,
                "acceptPrivacy", true));
        mockMvc.perform(post("/api/v1/auth/otp/verify").contentType("application/json").content(verification))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/otp/verify").contentType("application/json").content(verification))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void locksChallengeAfterFiveInvalidVerificationAttempts() throws Exception {
        MvcResult request = requestPhoneOtp("9876543210")
                .andExpect(status().isAccepted())
                .andReturn();
        UUID challengeId = UUID.fromString(objectMapper.readTree(request.getResponse().getContentAsByteArray())
                .path("challengeId").asText());
        var correctCode = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(phoneOtpSender).send(eq("+919876543210"), correctCode.capture(), eq(Duration.ofSeconds(300)));
        String wrongCode = correctCode.getValue().startsWith("0")
                ? "1" + correctCode.getValue().substring(1)
                : "0" + correctCode.getValue().substring(1);

        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(post("/api/v1/auth/otp/verify")
                            .contentType("application/json")
                            .content(objectMapper.writeValueAsBytes(Map.of(
                                    "challengeId", challengeId,
                                    "code", wrongCode,
                                    "acceptTerms", true,
                                    "acceptPrivacy", true))))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(Map.of(
                                "challengeId", challengeId,
                                "code", correctCode.getValue(),
                                "acceptTerms", true,
                                "acceptPrivacy", true))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void appliesResendCooldownAndIpRateLimit() throws Exception {
        requestPhoneOtp("9876543210").andExpect(status().isAccepted());
        requestPhoneOtp("9876543210").andExpect(status().isTooManyRequests());
        requestPhoneOtp("9876543211").andExpect(status().isAccepted());
        requestPhoneOtp("9876543212").andExpect(status().isAccepted());
        requestPhoneOtp("9876543213").andExpect(status().isTooManyRequests());
    }

    private org.springframework.test.web.servlet.ResultActions requestPhoneOtp(String phone) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/otp/request")
                .contentType("application/json")
                .content(objectMapper.writeValueAsBytes(Map.of("channel", "PHONE", "target", phone))));
    }
}
