package com.travellgo.portal;

import com.travellgo.portal.PortalDtos.CreatePropertyRequest;
import com.travellgo.portal.PortalDtos.CreateVehicleRequest;
import com.travellgo.portal.PortalDtos.PendingModerationItem;
import com.travellgo.portal.PortalDtos.ReviewCreateRequest;
import com.travellgo.portal.PortalDtos.ReviewResponse;
import com.travellgo.portal.PortalDtos.WishlistToggleResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class PortalService {
    private final JdbcTemplate jdbcTemplate;

    public PortalService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public UUID createPartnerProperty(UUID hostUserId, CreatePropertyRequest req) {
        UUID id = UUID.randomUUID();
        String slug = toSlug(req.title()) + "-" + id.toString().substring(0, 6);
        jdbcTemplate.update(
                """
                INSERT INTO prop_properties (
                    id, slug, host_user_id, title, property_type, category_label, location_label,
                    description, base_price_paise, cleaning_fee_paise, max_guests, bedrooms, bathrooms,
                    amenities, house_rules, trust_badge, latitude, longitude, location, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2, 2, 'Wi-Fi|Power backup', 'Valid govt ID at check-in', 'New Host', ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, 'UNDER_REVIEW')
                """,
                id, slug, hostUserId, req.title(), req.propertyType().toUpperCase(Locale.ROOT),
                req.categoryLabel(), req.locationLabel(), req.description(),
                req.basePricePaise(), req.cleaningFeePaise(), req.maxGuests(),
                req.latitude(), req.longitude(), req.longitude(), req.latitude());
        return id;
    }

    @Transactional
    public UUID createVendorVehicle(UUID vendorUserId, CreateVehicleRequest req) {
        UUID id = UUID.randomUUID();
        String slug = toSlug(req.title()) + "-" + id.toString().substring(0, 6);
        jdbcTemplate.update(
                """
                INSERT INTO veh_listings (
                    id, slug, vendor_user_id, vehicle_type, title, registration_plate, is_commercial_plate,
                    pickup_hub_label, daily_rate_paise, security_deposit_paise, helmets_included,
                    latitude, longitude, location, status
                ) VALUES (?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, 2, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, 'DRAFT')
                """,
                id, slug, vendorUserId, req.vehicleType().toUpperCase(Locale.ROOT), req.title(),
                req.registrationPlate().toUpperCase(Locale.ROOT), req.pickupHubLabel(),
                req.dailyRatePaise(), req.securityDepositPaise(),
                req.latitude(), req.longitude(), req.longitude(), req.latitude());
        return id;
    }

    public List<PendingModerationItem> listPendingModeration() {
        List<PendingModerationItem> items = new ArrayList<>();
        items.addAll(jdbcTemplate.query(
                "SELECT id, title, location_label, status FROM prop_properties WHERE status = 'UNDER_REVIEW' ORDER BY created_at DESC",
                (rs, rowNum) -> new PendingModerationItem(
                        UUID.fromString(rs.getString("id")),
                        "PROPERTY",
                        rs.getString("title"),
                        rs.getString("location_label"),
                        rs.getString("status"))));
        items.addAll(jdbcTemplate.query(
                "SELECT id, title, pickup_hub_label, status FROM veh_listings WHERE status = 'DRAFT' ORDER BY created_at DESC",
                (rs, rowNum) -> new PendingModerationItem(
                        UUID.fromString(rs.getString("id")),
                        "VEHICLE",
                        rs.getString("title"),
                        rs.getString("pickup_hub_label"),
                        rs.getString("status"))));
        return items;
    }

    @Transactional
    public void moderateProperty(UUID propertyId, boolean approve) {
        String status = approve ? "APPROVED" : "SUSPENDED";
        jdbcTemplate.update("UPDATE prop_properties SET status = ? WHERE id = ?", status, propertyId);
    }

    @Transactional
    public void moderateVehicle(UUID vehicleId, boolean approve) {
        String status = approve ? "APPROVED" : "SUSPENDED";
        jdbcTemplate.update("UPDATE veh_listings SET status = ? WHERE id = ?", status, vehicleId);
    }

    @Transactional
    public WishlistToggleResponse toggleWishlist(UUID userId, UUID propertyId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM user_wishlists WHERE user_id = ? AND property_id = ?",
                Integer.class, userId, propertyId);
        if (count != null && count > 0) {
            jdbcTemplate.update(
                    "DELETE FROM user_wishlists WHERE user_id = ? AND property_id = ?",
                    userId, propertyId);
            return new WishlistToggleResponse(propertyId, false);
        }
        jdbcTemplate.update(
                "INSERT INTO user_wishlists (id, user_id, property_id) VALUES (?, ?, ?)",
                UUID.randomUUID(), userId, propertyId);
        return new WishlistToggleResponse(propertyId, true);
    }

    public List<UUID> listWishlistPropertyIds(UUID userId) {
        return jdbcTemplate.query(
                "SELECT property_id FROM user_wishlists WHERE user_id = ? ORDER BY created_at DESC",
                (rs, rowNum) -> UUID.fromString(rs.getString("property_id")),
                userId);
    }

    @Transactional
    public ReviewResponse createReview(UUID userId, ReviewCreateRequest req) {
        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO review_reviews (id, booking_id, property_id, author_user_id, rating, comment)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                id, req.bookingId(), req.propertyId(), userId, req.rating(), req.comment());
        return new ReviewResponse(id, req.propertyId(), req.rating(), req.comment(), "just now");
    }

    private String toSlug(String input) {
        return input.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }
}
