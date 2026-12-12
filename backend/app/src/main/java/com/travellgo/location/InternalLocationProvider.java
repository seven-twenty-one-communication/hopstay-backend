package com.travellgo.location;

import com.travellgo.common.exception.ResourceNotFoundException;
import com.travellgo.location.LocationDtos.AttractionItem;
import com.travellgo.location.LocationDtos.AutocompleteItem;
import com.travellgo.location.LocationDtos.DestinationDetail;
import com.travellgo.location.LocationDtos.DestinationSummary;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "travellgo.location.provider", havingValue = "internal", matchIfMissing = true)
public class InternalLocationProvider implements LocationProvider {
    private final JdbcTemplate jdbcTemplate;

    public InternalLocationProvider(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<AutocompleteItem> autocomplete(String query, int limit) {
        String trimmed = query == null ? "" : query.trim();
        if (trimmed.isEmpty()) {
            return List.of();
        }
        int boundedLimit = Math.max(1, Math.min(limit, 15));
        String pattern = "%" + trimmed + "%";

        String sql = """
                SELECT id, kind, name, slug, subtitle, latitude, longitude
                FROM (
                    SELECT d.id, 'DESTINATION' AS kind, d.name, d.slug,
                           c.name || ', ' || s.name AS subtitle,
                           d.latitude, d.longitude,
                           similarity(d.name, ?) AS score
                    FROM loc_destinations d
                    JOIN loc_cities c ON c.id = d.city_id
                    JOIN loc_states s ON s.id = c.state_id
                    WHERE d.is_active = TRUE AND (d.name ILIKE ? OR d.name % ?)
                    UNION ALL
                    SELECT c.id, 'CITY' AS kind, c.name, c.slug,
                           s.name || ', India' AS subtitle,
                           c.latitude, c.longitude,
                           similarity(c.name, ?) AS score
                    FROM loc_cities c
                    JOIN loc_states s ON s.id = c.state_id
                    WHERE c.is_active = TRUE AND (c.name ILIKE ? OR c.name % ?)
                    UNION ALL
                    SELECT a.id, 'ATTRACTION' AS kind, a.name, a.slug,
                           d.name AS subtitle,
                           a.latitude, a.longitude,
                           similarity(a.name, ?) AS score
                    FROM loc_attractions a
                    JOIN loc_destinations d ON d.id = a.destination_id
                    WHERE a.is_active = TRUE AND (a.name ILIKE ? OR a.name % ?)
                ) combined
                ORDER BY score DESC, name ASC
                LIMIT ?
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new AutocompleteItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("kind"),
                        rs.getString("name"),
                        rs.getString("slug"),
                        rs.getString("subtitle"),
                        rs.getDouble("latitude"),
                        rs.getDouble("longitude")),
                trimmed, pattern, trimmed,
                trimmed, pattern, trimmed,
                trimmed, pattern, trimmed,
                boundedLimit);
    }

    @Override
    public List<DestinationSummary> getFeaturedDestinations() {
        String sql = """
                SELECT d.id, d.name, d.slug, c.name AS city_name, s.name AS state_name,
                       d.tagline, d.best_season, d.starting_price_paise,
                       d.latitude, d.longitude, d.is_featured, d.image_url
                FROM loc_destinations d
                JOIN loc_cities c ON c.id = d.city_id
                JOIN loc_states s ON s.id = c.state_id
                WHERE d.is_active = TRUE
                ORDER BY d.is_featured DESC, d.name ASC
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> new DestinationSummary(
                UUID.fromString(rs.getString("id")),
                rs.getString("name"),
                rs.getString("slug"),
                rs.getString("city_name"),
                rs.getString("state_name"),
                rs.getString("tagline"),
                rs.getString("best_season"),
                rs.getLong("starting_price_paise"),
                rs.getDouble("latitude"),
                rs.getDouble("longitude"),
                rs.getBoolean("is_featured"),
                rs.getString("image_url")));
    }

    @Override
    public DestinationDetail getDestinationBySlug(String slug) {
        String sql = """
                SELECT d.id, d.name, d.slug, c.name AS city_name, s.name AS state_name,
                       d.tagline, d.best_season, d.starting_price_paise,
                       d.latitude, d.longitude, d.is_featured, d.image_url
                FROM loc_destinations d
                JOIN loc_cities c ON c.id = d.city_id
                JOIN loc_states s ON s.id = c.state_id
                WHERE d.slug = ? AND d.is_active = TRUE
                """;

        List<DestinationSummary> results = jdbcTemplate.query(sql, (rs, rowNum) -> new DestinationSummary(
                UUID.fromString(rs.getString("id")),
                rs.getString("name"),
                rs.getString("slug"),
                rs.getString("city_name"),
                rs.getString("state_name"),
                rs.getString("tagline"),
                rs.getString("best_season"),
                rs.getLong("starting_price_paise"),
                rs.getDouble("latitude"),
                rs.getDouble("longitude"),
                rs.getBoolean("is_featured"),
                rs.getString("image_url")), slug);

        if (results.isEmpty()) {
            throw new ResourceNotFoundException("Destination not found: " + slug);
        }

        DestinationSummary destination = results.getFirst();
        List<AttractionItem> nearby = findNearbyAttractions(
                destination.latitude(), destination.longitude(), 25.0, 12);
        return new DestinationDetail(destination, nearby);
    }

    @Override
    public List<AttractionItem> findNearbyAttractions(
            double latitude, double longitude, double radiusKm, int limit) {
        double boundedRadiusMeters = Math.max(500.0, Math.min(radiusKm, 100.0) * 1000.0);
        int boundedLimit = Math.max(1, Math.min(limit, 30));

        String sql = """
                SELECT a.id, a.name, a.slug, a.category, a.description, a.famous_for,
                       a.entry_fee_paise, a.latitude, a.longitude,
                       ROUND((ST_Distance(a.location, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) / 1000.0)::numeric, 2) AS distance_km
                FROM loc_attractions a
                WHERE a.is_active = TRUE
                  AND ST_DWithin(a.location, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)
                ORDER BY distance_km ASC
                LIMIT ?
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new AttractionItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("name"),
                        rs.getString("slug"),
                        rs.getString("category"),
                        rs.getString("description"),
                        rs.getString("famous_for"),
                        rs.getLong("entry_fee_paise"),
                        rs.getDouble("latitude"),
                        rs.getDouble("longitude"),
                        rs.getDouble("distance_km")),
                longitude, latitude,
                longitude, latitude, boundedRadiusMeters,
                boundedLimit);
    }
}
