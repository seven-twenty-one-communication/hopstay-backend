package com.travellgo.portal;

import com.travellgo.auth.JwtAuthenticationFilter;
import com.travellgo.portal.PortalDtos.CreatePropertyRequest;
import com.travellgo.portal.PortalDtos.CreateVehicleRequest;
import com.travellgo.portal.PortalDtos.ModerationDecisionRequest;
import com.travellgo.portal.PortalDtos.ModerationQueueResponse;
import com.travellgo.portal.PortalDtos.ReviewCreateRequest;
import com.travellgo.portal.PortalDtos.ReviewResponse;
import com.travellgo.portal.PortalDtos.WishlistToggleResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class PortalController {
    private final PortalService portalService;

    public PortalController(PortalService portalService) {
        this.portalService = portalService;
    }

    @PostMapping("/partner/properties")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('HOST', 'SUPER_ADMIN')")
    public Map<String, UUID> createProperty(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody CreatePropertyRequest request) {
        return Map.of("propertyId", portalService.createPartnerProperty(user.userId(), request));
    }

    @PostMapping("/vendor/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('VEHICLE_PROVIDER', 'SUPER_ADMIN')")
    public Map<String, UUID> createVehicle(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody CreateVehicleRequest request) {
        return Map.of("vehicleId", portalService.createVendorVehicle(user.userId(), request));
    }

    @GetMapping("/admin/moderation/pending")
    public ModerationQueueResponse pendingModeration() {
        return new ModerationQueueResponse(portalService.listPendingModeration());
    }

    @PostMapping("/admin/moderation/properties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void moderateProperty(
            @PathVariable UUID id,
            @Valid @RequestBody ModerationDecisionRequest request) {
        portalService.moderateProperty(id, request.approve());
    }

    @PostMapping("/admin/moderation/vehicles/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void moderateVehicle(
            @PathVariable UUID id,
            @Valid @RequestBody ModerationDecisionRequest request) {
        portalService.moderateVehicle(id, request.approve());
    }

    @GetMapping("/wishlist")
    public List<UUID> listWishlist(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user) {
        return portalService.listWishlistPropertyIds(user.userId());
    }

    @PostMapping("/wishlist/{propertyId}/toggle")
    public WishlistToggleResponse toggleWishlist(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable UUID propertyId) {
        return portalService.toggleWishlist(user.userId(), propertyId);
    }

    @PostMapping("/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse createReview(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody ReviewCreateRequest request) {
        return portalService.createReview(user.userId(), request);
    }
}
