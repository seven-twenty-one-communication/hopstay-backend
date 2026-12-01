package com.travellgo.location;

import com.travellgo.location.LocationDtos.AttractionItem;
import com.travellgo.location.LocationDtos.AutocompleteItem;
import com.travellgo.location.LocationDtos.DestinationDetail;
import com.travellgo.location.LocationDtos.DestinationSummary;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/v1/locations")
public class LocationController {
    private final LocationProvider locationProvider;

    public LocationController(LocationProvider locationProvider) {
        this.locationProvider = locationProvider;
    }

    @GetMapping("/autocomplete")
    public List<AutocompleteItem> autocomplete(
            @RequestParam("q") String query,
            @RequestParam(defaultValue = "8") @Min(1) @Max(15) int limit) {
        return locationProvider.autocomplete(query, limit);
    }

    @GetMapping("/destinations")
    public List<DestinationSummary> listDestinations() {
        return locationProvider.getFeaturedDestinations();
    }

    @GetMapping("/destinations/{slug}")
    public DestinationDetail getDestination(@PathVariable String slug) {
        return locationProvider.getDestinationBySlug(slug);
    }

    @GetMapping("/nearby-attractions")
    public List<AttractionItem> nearbyAttractions(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "15") @Min(1) @Max(100) double radiusKm,
            @RequestParam(defaultValue = "12") @Min(1) @Max(30) int limit) {
        return locationProvider.findNearbyAttractions(lat, lng, radiusKm, limit);
    }
}
