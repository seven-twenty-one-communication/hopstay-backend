package com.travellgo.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.ResourceAccessException;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TwoFactorPhoneOtpSenderTest {
    @Test
    void sendsOtpInConfiguredTemplateFormAndAcceptsOnlyIndianNumbers() {
        RestClient restClient = mock(RestClient.class);
        RestClient.RequestBodyUriSpec request = mock(RestClient.RequestBodyUriSpec.class);
        RestClient.RequestBodySpec requestBody = mock(RestClient.RequestBodySpec.class);
        RestClient.ResponseSpec response = mock(RestClient.ResponseSpec.class);
        ObjectNode success = new ObjectMapper().createObjectNode().put("Status", "Success");
        when(restClient.post()).thenReturn(request);
        when(request.uri(anyString(), any(Object[].class))).thenReturn(request);
        when(request.contentType(MediaType.APPLICATION_FORM_URLENCODED)).thenReturn(requestBody);
        doReturn(requestBody).when(requestBody).body(any(Object.class));
        when(requestBody.retrieve()).thenReturn(response);
        when(response.body(eq(com.fasterxml.jackson.databind.JsonNode.class))).thenReturn(success);

        TwoFactorPhoneOtpSender sender = new TwoFactorPhoneOtpSender(
                restClient, "test-key", "TRVLGO", "travelgo-template");
        sender.send("+919876543210", "042817", Duration.ofMinutes(5));

        verify(request).uri("/API/V1/{apiKey}/ADDON_SERVICES/SEND/TSMS", "test-key");
        org.mockito.ArgumentCaptor<Object> body = org.mockito.ArgumentCaptor.forClass(Object.class);
        verify(requestBody).body(body.capture());
        @SuppressWarnings("unchecked")
        MultiValueMap<String, String> form = (MultiValueMap<String, String>) body.getValue();
        assertThat(form.getFirst("From")).isEqualTo("TRVLGO");
        assertThat(form.getFirst("To")).isEqualTo("+919876543210");
        assertThat(form.getFirst("TemplateName")).isEqualTo("travelgo-template");
        assertThat(form.getFirst("VAR1")).isEqualTo("042817");
    }

    @Test
    void rejectsNonIndianNumbersBeforeCallingProvider() {
        TwoFactorPhoneOtpSender sender = new TwoFactorPhoneOtpSender(
                mock(RestClient.class), "test-key", "TRVLGO", "travelgo-template");

        assertThatThrownBy(() ->
                sender.send("+14155550123", "042817", Duration.ofMinutes(5)))
                .isInstanceOf(OtpDeliveryException.class);
    }

    @Test
    void sanitizesProviderTimeoutDetails() {
        RestClient restClient = mock(RestClient.class);
        RestClient.RequestBodyUriSpec request = mock(RestClient.RequestBodyUriSpec.class);
        RestClient.RequestBodySpec requestBody = mock(RestClient.RequestBodySpec.class);
        RestClient.ResponseSpec response = mock(RestClient.ResponseSpec.class);
        when(restClient.post()).thenReturn(request);
        when(request.uri(anyString(), any(Object[].class))).thenReturn(request);
        when(request.contentType(MediaType.APPLICATION_FORM_URLENCODED)).thenReturn(requestBody);
        doReturn(requestBody).when(requestBody).body(any(Object.class));
        when(requestBody.retrieve()).thenReturn(response);
        when(response.body(eq(com.fasterxml.jackson.databind.JsonNode.class)))
                .thenThrow(new ResourceAccessException("timeout with secret API key"));
        TwoFactorPhoneOtpSender sender = new TwoFactorPhoneOtpSender(
                restClient, "test-key", "TRVLGO", "travelgo-template");

        assertThatThrownBy(() ->
                sender.send("+919876543210", "042817", Duration.ofMinutes(5)))
                .isInstanceOf(OtpDeliveryException.class)
                .hasMessage("2Factor phone OTP delivery failed")
                .hasNoCause();
    }
}
