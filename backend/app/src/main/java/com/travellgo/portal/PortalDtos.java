package com.travellgo.portal;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public final class PortalDtos {
    private PortalDtos() {
    }

    public record CreatePropertyRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank String propertyType,
            @NotBlank String categoryLabel,
            @NotBlank String locationLabel,
            @NotBlank @Size(max = 2000) String description,
            @Min(10000) long basePricePaise,
            @Min(0) long cleaningFeePaise,
            @Min(1) @Max(20) int maxGuests,
            double latitude,
            double longitude) {
    }

    public record CreateVehicleRequest(
            @NotBlank String vehicleType,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 32) String registrationPlate,
            @NotBlank @Size(max = 160) String pickupHubLabel,
            @Min(10000) long dailyRatePaise,
            @Min(0) long securityDepositPaise,
            double latitude,
            double longitude) {
    }

    public record ModerationDecisionRequest(
            @NotNull Boolean approve) {
    }

    public record PendingModerationItem(
            UUID id,
            String kind,
            String title,
            String subtitle,
            String status) {
    }

    public record WishlistToggleResponse(
            UUID propertyId,
            boolean saved) {
    }

    public record ReviewCreateRequest(
            @NotNull UUID propertyId,
            UUID bookingId,
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(max = 1000) String comment) {
    }

    public record ReviewResponse(
            UUID id,
            UUID propertyId,
            int rating,
            String comment,
            String createdAt) {
    }

    public record ModerationQueueResponse(
            List<PendingModerationItem> pendingItems) {
    }
}
