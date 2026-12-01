package com.travellgo.askme;

import com.travellgo.askme.AskMeDtos.AskMeChatRequest;
import com.travellgo.askme.AskMeDtos.AskMeChatResponse;
import com.travellgo.askme.AskMeDtos.GroundedCard;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Grounded Ask Me AI Travel Assistant.
 * Strictly queries TravelGo's internal PostgreSQL catalog; never invents prices,
 * availability, ratings, or booking confirmations, and never calls Google Places API.
 */
@Service
public class AskMeService {
    private final JdbcTemplate jdbcTemplate;

    public AskMeService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public AskMeChatResponse chat(AskMeChatRequest req) {
        UUID sessionId = req.sessionId() != null ? req.sessionId() : UUID.randomUUID();
        String lower = req.message().toLowerCase(Locale.ROOT);

        String cityKeyword = extractCityKeyword(lower);
        List<GroundedCard> cards = new ArrayList<>();

        if (cityKeyword != null) {
            String pattern = "%" + cityKeyword + "%";

            // 1. Verified Stays from prop_properties
            cards.addAll(jdbcTemplate.query(
                    """
                    SELECT id, slug, title, location_label, base_price_paise
                    FROM prop_properties
                    WHERE status = 'APPROVED' AND (title ILIKE ? OR location_label ILIKE ?)
                    ORDER BY rating_avg DESC
                    LIMIT 3
                    """,
                    (rs, rowNum) -> new GroundedCard(
                            "STAY",
                            "VERIFIED_INVENTORY",
                            rs.getString("id"),
                            rs.getString("title"),
                            rs.getString("location_label"),
                            rs.getLong("base_price_paise"),
                            "/stays/" + rs.getString("slug")),
                    pattern, pattern));

            // 2. Verified Rides from veh_listings
            cards.addAll(jdbcTemplate.query(
                    """
                    SELECT id, title, pickup_hub_label, daily_rate_paise
                    FROM veh_listings
                    WHERE status = 'APPROVED' AND (title ILIKE ? OR pickup_hub_label ILIKE ?)
                    ORDER BY daily_rate_paise ASC
                    LIMIT 2
                    """,
                    (rs, rowNum) -> new GroundedCard(
                            "RIDE",
                            "VERIFIED_INVENTORY",
                            rs.getString("id"),
                            rs.getString("title"),
                            rs.getString("pickup_hub_label"),
                            rs.getLong("daily_rate_paise"),
                            "/rides"),
                    pattern, pattern));

            // 3. Verified Curated Attractions from loc_attractions
            cards.addAll(jdbcTemplate.query(
                    """
                    SELECT a.id, a.name, a.famous_for, d.slug AS dest_slug
                    FROM loc_attractions a
                    JOIN loc_destinations d ON d.id = a.destination_id
                    JOIN loc_cities c ON c.id = d.city_id
                    WHERE a.is_active = TRUE AND (c.name ILIKE ? OR d.name ILIKE ? OR a.name ILIKE ?)
                    LIMIT 3
                    """,
                    (rs, rowNum) -> new GroundedCard(
                            "ATTRACTION",
                            "VERIFIED_CATALOG",
                            rs.getString("id"),
                            rs.getString("name"),
                            rs.getString("famous_for"),
                            null,
                            "/destinations/" + rs.getString("dest_slug")),
                    pattern, pattern, pattern));
        }

        List<String> clarifying = new ArrayList<>();
        if (!lower.contains("people") && !lower.contains("guest") && !lower.contains("person")) {
            clarifying.add("How many guests are travelling, and what are your check-in / check-out dates?");
        }

        String reply;
        if (cityKeyword == null) {
            reply = "I can help plan verified stays, commercial scooty/car rentals, and curated local spots across Goa, Udaipur, Jaipur, and Manali. Which destination are you planning to visit?";
            clarifying.add("Tell me your destination city (e.g., Goa, Jaipur, Udaipur, or Manali).");
        } else if (cards.isEmpty()) {
            reply = "I checked TravelGo's verified catalog for '" + cityKeyword + "', and no live listings matched yet. We do not invent unverified properties or prices.";
        } else {
            reply = "Here are verified stays, commercial rides, and curated attractions from TravelGo's internal catalog for "
                    + capitalize(cityKeyword)
                    + ". Tap any verified card to check live dates or send an enquiry.";
        }

        return new AskMeChatResponse(
                sessionId,
                reply,
                cards,
                clarifying,
                List.of(
                        "Find a villa in Goa for 4 people",
                        "Scooter rentals near Baga Beach",
                        "Plan a 3-day trip to Jaipur"));
    }

    private String extractCityKeyword(String lower) {
        if (lower.contains("goa") || lower.contains("baga") || lower.contains("anjuna")) return "goa";
        if (lower.contains("jaipur") || lower.contains("amer") || lower.contains("hawa")) return "jaipur";
        if (lower.contains("udaipur") || lower.contains("pichola")) return "udaipur";
        if (lower.contains("manali") || lower.contains("solang")) return "manali";
        return null;
    }

    private String capitalize(String s) {
        return s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1);
    }
}
