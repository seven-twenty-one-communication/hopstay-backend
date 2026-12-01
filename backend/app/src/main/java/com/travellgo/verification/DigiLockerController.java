package com.travellgo.verification;

import com.travellgo.auth.JwtAuthenticationFilter;
import com.travellgo.verification.DigiLockerProvider.DigiLockerInitResult;
import com.travellgo.verification.DigiLockerProvider.DigiLockerVerifyResult;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/verifications/digilocker")
public class DigiLockerController {
    private final DigiLockerProvider digiLockerProvider;

    public DigiLockerController(DigiLockerProvider digiLockerProvider) {
        this.digiLockerProvider = digiLockerProvider;
    }

    public record InitRequest(
            UUID bookingId,
            @NotBlank @Pattern(regexp = "AADHAAR_MASKED|DRIVING_LICENSE") String docType) {
    }

    public record CompleteRequest(@NotBlank String authCode) {
    }

    @PostMapping("/initiate")
    public DigiLockerInitResult initiate(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody InitRequest request) {
        return digiLockerProvider.initiateVerification(user.userId(), request.bookingId(), request.docType());
    }

    @PostMapping("/{verificationId}/complete")
    public DigiLockerVerifyResult complete(
            @PathVariable UUID verificationId,
            @Valid @RequestBody CompleteRequest request) {
        return digiLockerProvider.completeVerification(verificationId, request.authCode());
    }
}
