package com.travellgo.vehicle;

import com.travellgo.common.exception.ResourceNotFoundException;
import com.travellgo.vehicle.VehicleDtos.VehicleEnquiryRequest;
import com.travellgo.vehicle.VehicleDtos.VehicleEnquiryResponse;
import com.travellgo.vehicle.VehicleDtos.VehicleSummary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class VehicleService {
    private final JdbcTemplate jdbcTemplate;

    public VehicleService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<VehicleSummary> listVehicles(String type, String query) {
        String t = type == null ? "" : type.trim().toUpperCase();
        String q = query == null ? "" : query.trim();
        String pattern = "%" + q + "%";

        String sql = """
                SELECT id, slug, vehicle_type, title, registration_plate, is_commercial_plate,
                       pickup_hub_label, daily_rate_paise, security_deposit_paise,
                       helmets_included, latitude, longitude, image_url
                FROM veh_listings
                WHERE status = 'APPROVED'
                  AND is_commercial_plate = TRUE
                  AND (? = '' OR ? = 'ALL' OR vehicle_type = ?)
                  AND (? = '' OR title ILIKE ? OR pickup_hub_label ILIKE ?)
                ORDER BY daily_rate_paise ASC
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new VehicleSummary(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("slug"),
                        rs.getString("vehicle_type"),
                        rs.getString("title"),
                        rs.getString("registration_plate"),
                        rs.getBoolean("is_commercial_plate"),
                        rs.getString("pickup_hub_label"),
                        rs.getLong("daily_rate_paise"),
                        rs.getLong("security_deposit_paise"),
                        rs.getInt("helmets_included"),
                        rs.getDouble("latitude"),
                        rs.getDouble("longitude"),
                        rs.getString("image_url")),
                t, t, t,
                q, pattern, pattern);
    }

    @Transactional
    public VehicleEnquiryResponse submitEnquiry(UUID guestUserId, UUID listingId, VehicleEnquiryRequest req) {
        Integer exists = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM veh_listings WHERE id = ? AND status = 'APPROVED'",
                Integer.class,
                listingId);
        if (exists == null || exists == 0) {
            throw new ResourceNotFoundException("Vehicle listing not found.");
        }

        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO veh_enquiries (id, listing_id, guest_user_id, pickup_date, days_count, note, status)
                VALUES (?, ?, ?, ?, ?, ?, 'SUBMITTED')
                """,
                id, listingId, guestUserId, req.pickupDate(), req.daysCount(), req.note());

        return new VehicleEnquiryResponse(id, listingId, req.pickupDate(), req.daysCount(), "SUBMITTED");
    }
}
