package com.travellgo.vehicle;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public final class VehicleDtos {
    private VehicleDtos() {
    }

    public record VehicleSummary(
            UUID id,
            String slug,
            String vehicleType,
            String title,
            String registrationPlate,
            boolean commercialPlate,
            String pickupHubLabel,
            long dailyRatePaise,
            long securityDepositPaise,
            int helmetsIncluded,
            double latitude,
            double longitude,
            String imageUrl) {
    }

    public record VehicleEnquiryRequest(
            @NotNull LocalDate pickupDate,
            @Min(1) @Max(30) int daysCount,
            @Size(max = 300) String note) {
    }

    public record VehicleEnquiryResponse(
            UUID id,
            UUID listingId,
            LocalDate pickupDate,
            int daysCount,
            String status) {
    }
}
