package com.travellgo.location;

import com.travellgo.location.LocationDtos.AttractionItem;
import com.travellgo.location.LocationDtos.AutocompleteItem;
import com.travellgo.location.LocationDtos.DestinationDetail;
import com.travellgo.location.LocationDtos.DestinationSummary;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Disabled stub for future Google Places integration.
 * Strictly prohibited in MVP to maintain zero external Places API cost.
 */
@Service
@ConditionalOnProperty(name = "travellgo.location.provider", havingValue = "google-places")
public class GooglePlacesLocationProvider implements LocationProvider {
    private static final String DISABLED_MSG =
            "Google Places API is strictly disabled in MVP for cost control.";

    @Override
    public List<AutocompleteItem> autocomplete(String query, int limit) {
        throw new UnsupportedOperationException(DISABLED_MSG);
    }

    @Override
    public List<DestinationSummary> getFeaturedDestinations() {
        throw new UnsupportedOperationException(DISABLED_MSG);
    }

    @Override
    public DestinationDetail getDestinationBySlug(String slug) {
        throw new UnsupportedOperationException(DISABLED_MSG);
    }

    @Override
    public List<AttractionItem> findNearbyAttractions(double latitude, double longitude, double radiusKm, int limit) {
        throw new UnsupportedOperationException(DISABLED_MSG);
    }
}
