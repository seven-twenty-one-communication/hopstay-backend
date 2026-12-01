package com.travellgo.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record OtpRequest(
            @NotNull OtpChannel channel,
            @NotBlank @Size(max = 254) String target) {
    }

    public record OtpChallenge(UUID challengeId, long expiresInSeconds) {
    }

    public record OtpVerification(
            @NotNull UUID challengeId,
            @NotBlank @Pattern(regexp = "[0-9]{6}") String code,
            boolean acceptTerms,
            boolean acceptPrivacy) {
    }

    public record AuthTokens(
            UUID userId,
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresInSeconds,
            List<String> roles) {
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }

    public record GoogleLoginRequest(
            @NotBlank @Email String email,
            @Size(max = 120) String displayName,
            String idToken,
            boolean acceptTerms,
            boolean acceptPrivacy) {
    }

    public record ProfileResponse(
            UUID userId,
            String email,
            String phone,
            boolean emailVerified,
            boolean phoneVerified,
            String displayName,
            String preferredLanguage,
            List<String> roles,
            List<RoleRequest> roleRequests) {
    }

    public record ProfileUpdate(
            @Size(max = 120) String displayName,
            @Pattern(regexp = "[a-z]{2}(-[A-Z]{2})?") String preferredLanguage) {
    }

    public record RoleRequest(UUID id, String role, String status, String createdAt) {
    }

    public record RoleRequestCreate(
            @NotBlank @Pattern(regexp = "HOST|VEHICLE_PROVIDER") String role) {
    }

    public record ConsentUpdate(@NotNull Boolean accepted) {
    }

    public record ConsentResponse(String type, String policyVersion, boolean accepted) {
    }
}
