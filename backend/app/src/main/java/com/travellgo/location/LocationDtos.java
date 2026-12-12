package com.travellgo.location;

import java.util.List;
import java.util.UUID;

public final class LocationDtos {
    private LocationDtos() {
    }

    public record AutocompleteItem(
            UUID id,
            String kind,
            String name,
            String slug,
            String subtitle,
            double latitude,
            double longitude) {
    }

    public record DestinationSummary(
            UUID id,
            String name,
            String slug,
            String cityName,
            String stateName,
            String tagline,
            String bestSeason,
            long startingPricePaise,
            double latitude,
            double longitude,
            boolean featured,
            String imageUrl) {
    }

    public record AttractionItem(
            UUID id,
            String name,
            String slug,
            String category,
            String description,
            String famousFor,
            long entryFeePaise,
            double latitude,
            double longitude,
            Double distanceKm) {
    }

    public record DestinationDetail(
            DestinationSummary destination,
            List<AttractionItem> nearbyAttractions) {
    }
}
