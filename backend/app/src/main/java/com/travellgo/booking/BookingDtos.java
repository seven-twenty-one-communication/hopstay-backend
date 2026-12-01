package com.travellgo.booking;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public final class BookingDtos {
    private BookingDtos() {
    }

    public record CreateStayBookingRequest(
            @NotNull UUID propertyId,
            @NotNull LocalDate checkInDate,
            @NotNull LocalDate checkOutDate,
            @Min(1) @Max(16) int guestsCount) {
    }

    public record ConfirmPaymentRequest(
            @NotNull String providerPaymentId) {
    }

    public record BookingResponse(
            UUID id,
            String bookingRef,
            UUID propertyId,
            String propertyTitle,
            String locationLabel,
            LocalDate checkInDate,
            LocalDate checkOutDate,
            int nights,
            int guestsCount,
            long baseAmountPaise,
            long cleaningFeePaise,
            long serviceFeePaise,
            long gstPaise,
            long totalAmountPaise,
            String status,
            String holdExpiresAt) {
    }
}
