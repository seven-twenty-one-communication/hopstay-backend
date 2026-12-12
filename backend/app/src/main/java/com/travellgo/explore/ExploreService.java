package com.travellgo.explore;

import com.travellgo.common.exception.ResourceNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ExploreService {
    private final JdbcTemplate jdbcTemplate;

    public ExploreService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record DiningItem(UUID id, String citySlug, String name, String cuisine, String tag, long priceForTwoPaise, String imageUrl) {}
    public record ExperienceItem(UUID id, String citySlug, String title, String description, String badge, long pricePaise, String unitLabel, String imageUrl) {}
    public record CmsGuideItem(UUID id, String slug, String title, String regionLabel, String editorialSummary, String status, boolean needs90DayReview) {}
    public record HandoverItem(UUID id, String bookingRef, String guestName, String vehicleTitle, String pickupHub, int helmetsCount, int fuelPercent, String status) {}

    public List<DiningItem> listDining(String citySlug) {
        String city = citySlug == null ? "" : citySlug.trim().toLowerCase();
        return jdbcTemplate.query(
                """
                SELECT id, city_slug, name, cuisine, tag, price_for_two_paise, image_url
                FROM loc_dining
                WHERE is_active = TRUE AND (? = '' OR city_slug = ?)
                ORDER BY name ASC
                """,
                (rs, rowNum) -> new DiningItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("city_slug"),
                        rs.getString("name"),
                        rs.getString("cuisine"),
                        rs.getString("tag"),
                        rs.getLong("price_for_two_paise"),
                        rs.getString("image_url")),
                city, city);
    }

    public List<ExperienceItem> listExperiences(String citySlug) {
        String city = citySlug == null ? "" : citySlug.trim().toLowerCase();
        return jdbcTemplate.query(
                """
                SELECT id, city_slug, title, description, badge, price_paise, unit_label, image_url
                FROM loc_experiences
                WHERE is_active = TRUE AND (? = '' OR city_slug = ?)
                ORDER BY price_paise ASC
                """,
                (rs, rowNum) -> new ExperienceItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("city_slug"),
                        rs.getString("title"),
                        rs.getString("description"),
                        rs.getString("badge"),
                        rs.getLong("price_paise"),
                        rs.getString("unit_label"),
                        rs.getString("image_url")),
                city, city);
    }

    public List<CmsGuideItem> listCmsGuides() {
        return jdbcTemplate.query(
                """
                SELECT id, slug, title, region_label, editorial_summary, status, needs_90_day_review
                FROM cms_destination_guides
                ORDER BY needs_90_day_review DESC, title ASC
                """,
                (rs, rowNum) -> new CmsGuideItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("slug"),
                        rs.getString("title"),
                        rs.getString("region_label"),
                        rs.getString("editorial_summary"),
                        rs.getString("status"),
                        rs.getBoolean("needs_90_day_review")));
    }

    @Transactional
    public CmsGuideItem publishGuide(UUID guideId) {
        int updated = jdbcTemplate.update(
                """
                UPDATE cms_destination_guides
                SET status = 'PUBLISHED', needs_90_day_review = FALSE, last_reviewed_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                guideId);
        if (updated == 0) {
            throw new ResourceNotFoundException("Destination guide not found.");
        }
        return listCmsGuides().stream()
                .filter(g -> g.id().equals(guideId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Destination guide not found."));
    }

    public List<HandoverItem> listHandovers() {
        return jdbcTemplate.query(
                """
                SELECT id, booking_ref, guest_name, vehicle_title, pickup_hub, helmets_count, fuel_percent, status
                FROM veh_handovers
                ORDER BY created_at DESC
                """,
                (rs, rowNum) -> new HandoverItem(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("booking_ref"),
                        rs.getString("guest_name"),
                        rs.getString("vehicle_title"),
                        rs.getString("pickup_hub"),
                        rs.getInt("helmets_count"),
                        rs.getInt("fuel_percent"),
                        rs.getString("status")));
    }

    @Transactional
    public HandoverItem transitionHandover(UUID id, String nextStatus) {
        int updated = jdbcTemplate.update(
                "UPDATE veh_handovers SET status = ? WHERE id = ?",
                nextStatus, id);
        if (updated == 0) {
            throw new ResourceNotFoundException("Handover record not found.");
        }
        return listHandovers().stream()
                .filter(h -> h.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Handover record not found."));
    }
}
