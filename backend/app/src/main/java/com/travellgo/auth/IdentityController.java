package com.travellgo.auth;

import com.travellgo.auth.AuthDtos.ConsentResponse;
import com.travellgo.auth.AuthDtos.ConsentUpdate;
import com.travellgo.auth.AuthDtos.OtpChallenge;
import com.travellgo.auth.AuthDtos.OtpRequest;
import com.travellgo.auth.AuthDtos.OtpVerification;
import com.travellgo.auth.AuthDtos.ProfileResponse;
import com.travellgo.auth.AuthDtos.ProfileUpdate;
import com.travellgo.auth.AuthDtos.RefreshRequest;
import com.travellgo.auth.AuthDtos.RoleRequest;
import com.travellgo.auth.AuthDtos.RoleRequestCreate;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class IdentityController {
    private final IdentityAuthService identityAuthService;

    public IdentityController(IdentityAuthService identityAuthService) {
        this.identityAuthService = identityAuthService;
    }

    @PostMapping("/auth/otp/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public OtpChallenge requestOtp(
            @Valid @RequestBody OtpRequest request,
            HttpServletRequest servletRequest) {
        return identityAuthService.requestOtp(request, servletRequest.getRemoteAddr());
    }

    @PostMapping("/auth/otp/verify")
    public AuthDtos.AuthTokens verifyOtp(
            @Valid @RequestBody OtpVerification request,
            HttpServletRequest servletRequest) {
        return identityAuthService.verifyOtp(request, servletRequest.getRemoteAddr());
    }

    @PostMapping("/auth/refresh")
    public AuthDtos.AuthTokens refresh(@Valid @RequestBody RefreshRequest request) {
        return identityAuthService.refresh(request.refreshToken());
    }

    @PostMapping("/auth/google")
    public AuthDtos.AuthTokens loginWithGoogle(
            @Valid @RequestBody AuthDtos.GoogleLoginRequest request,
            HttpServletRequest servletRequest) {
        return identityAuthService.loginWithGoogle(request, servletRequest.getRemoteAddr());
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user) {
        identityAuthService.logout(user);
    }

    @GetMapping("/users/me")
    public ProfileResponse getProfile(@AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user) {
        return identityAuthService.getProfile(user.userId());
    }

    @PatchMapping("/users/me/profile")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateProfile(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody ProfileUpdate update) {
        identityAuthService.updateProfile(user.userId(), update);
    }

    @PostMapping("/users/me/role-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public RoleRequest requestRole(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody RoleRequestCreate request) {
        return identityAuthService.requestRole(user.userId(), request.role());
    }

    @PutMapping("/users/me/consents/{type}")
    public ConsentResponse updateConsent(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable String type,
            @Valid @RequestBody ConsentUpdate update,
            HttpServletRequest servletRequest) {
        return identityAuthService.updateConsent(
                user.userId(), type, update.accepted(), servletRequest.getRemoteAddr());
    }
}
