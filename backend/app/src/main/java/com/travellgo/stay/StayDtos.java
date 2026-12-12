package com.travellgo.stay;

import java.util.List;
import java.util.UUID;

public final class StayDtos {
    private StayDtos() {
    }

    public record StaySummary(
            UUID id,
            String slug,
            String title,
            String propertyType,
            String categoryLabel,
            String locationLabel,
            long basePricePaise,
            long cleaningFeePaise,
            int maxGuests,
            String trustBadge,
            double ratingAvg,
            int reviewCount,
            double latitude,
            double longitude,
            String imageUrl) {
    }

    public record StayDetail(
            StaySummary summary,
            String description,
            int bedrooms,
            int bathrooms,
            List<String> amenities,
            List<String> houseRules,
            String cancellationPolicy) {
    }
}
