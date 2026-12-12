package com.travellgo.stay;

import com.travellgo.common.exception.ResourceNotFoundException;
import com.travellgo.stay.StayDtos.StayDetail;
import com.travellgo.stay.StayDtos.StaySummary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class StayService {
    private final JdbcTemplate jdbcTemplate;

    public StayService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<StaySummary> searchStays(String query, String category, Integer guests) {
        String q = query == null ? "" : query.trim();
        String cat = category == null ? "" : category.trim();
        int minGuests = guests == null ? 1 : Math.max(1, guests);

        String sql = """
                SELECT id, slug, title, property_type, category_label, location_label,
                       base_price_paise, cleaning_fee_paise, max_guests, trust_badge,
                       rating_avg, review_count, latitude, longitude, image_url
                FROM prop_properties
                WHERE status = 'APPROVED'
                  AND max_guests >= ?
                  AND (? = '' OR title ILIKE ? OR location_label ILIKE ?)
                  AND (? = '' OR ? = 'All Stays' OR category_label = ? OR trust_badge = ?)
                ORDER BY rating_avg DESC, review_count DESC
                """;

        String pattern = "%" + q + "%";
        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new StaySummary(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("slug"),
                        rs.getString("title"),
                        rs.getString("property_type"),
                        rs.getString("category_label"),
                        rs.getString("location_label"),
                        rs.getLong("base_price_paise"),
                        rs.getLong("cleaning_fee_paise"),
                        rs.getInt("max_guests"),
                        rs.getString("trust_badge"),
                        rs.getDouble("rating_avg"),
                        rs.getInt("review_count"),
                        rs.getDouble("latitude"),
                        rs.getDouble("longitude"),
                        rs.getString("image_url")),
                minGuests,
                q, pattern, pattern,
                cat, cat, cat, cat);
    }

    public StayDetail getStayBySlug(String slug) {
        String sql = """
                SELECT id, slug, title, property_type, category_label, location_label,
                       description, base_price_paise, cleaning_fee_paise, max_guests,
                       bedrooms, bathrooms, amenities, house_rules, cancellation_policy,
                       trust_badge, rating_avg, review_count, latitude, longitude, image_url
                FROM prop_properties
                WHERE slug = ? AND status = 'APPROVED'
                """;

        List<StayDetail> items = jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new StayDetail(
                        new StaySummary(
                                UUID.fromString(rs.getString("id")),
                                rs.getString("slug"),
                                rs.getString("title"),
                                rs.getString("property_type"),
                                rs.getString("category_label"),
                                rs.getString("location_label"),
                                rs.getLong("base_price_paise"),
                                rs.getLong("cleaning_fee_paise"),
                                rs.getInt("max_guests"),
                                rs.getString("trust_badge"),
                                rs.getDouble("rating_avg"),
                                rs.getInt("review_count"),
                                rs.getDouble("latitude"),
                                rs.getDouble("longitude"),
                                rs.getString("image_url")),
                        rs.getString("description"),
                        rs.getInt("bedrooms"),
                        rs.getInt("bathrooms"),
                        Arrays.asList(rs.getString("amenities").split("\\|")),
                        Arrays.asList(rs.getString("house_rules").split("\\|")),
                        rs.getString("cancellation_policy")),
                slug);

        if (items.isEmpty()) {
            throw new ResourceNotFoundException("Stay not found: " + slug);
        }
        return items.getFirst();
    }
}
