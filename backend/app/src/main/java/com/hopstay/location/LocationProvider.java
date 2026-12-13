package com.hopstay.location;

import com.hopstay.location.LocationDtos.AttractionItem;
import com.hopstay.location.LocationDtos.AutocompleteItem;
import com.hopstay.location.LocationDtos.DestinationDetail;
import com.hopstay.location.LocationDtos.DestinationSummary;

import java.util.List;

/**
 * Pluggable Location SPI.
 * MVP uses {@link InternalLocationProvider} backed by PostgreSQL/PostGIS with zero external API cost.
 */
public interface LocationProvider {
    List<AutocompleteItem> autocomplete(String query, int limit);

    List<DestinationSummary> getFeaturedDestinations();

    DestinationDetail getDestinationBySlug(String slug);

    List<AttractionItem> findNearbyAttractions(double latitude, double longitude, double radiusKm, int limit);
}
