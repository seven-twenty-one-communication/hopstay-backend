package com.travellgo.booking;

import com.travellgo.booking.BookingDtos.BookingResponse;
import com.travellgo.booking.BookingDtos.CreateStayBookingRequest;
import com.travellgo.common.exception.BadRequestException;
import com.travellgo.common.exception.ConflictException;
import com.travellgo.common.exception.ForbiddenException;
import com.travellgo.common.exception.ResourceNotFoundException;
import com.travellgo.payment.PaymentGatewayProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final JdbcTemplate jdbcTemplate;
    private final PaymentGatewayProvider paymentGatewayProvider;

    public BookingService(JdbcTemplate jdbcTemplate, PaymentGatewayProvider paymentGatewayProvider) {
        this.jdbcTemplate = jdbcTemplate;
        this.paymentGatewayProvider = paymentGatewayProvider;
    }

    @Transactional
    public BookingResponse createStayBooking(UUID guestUserId, CreateStayBookingRequest req) {
        if (!req.checkOutDate().isAfter(req.checkInDate())) {
            throw new BadRequestException("Check-out date must be after check-in date.");
        }
        int nights = (int) ChronoUnit.DAYS.between(req.checkInDate(), req.checkOutDate());
        if (nights > 30) {
            throw new BadRequestException("Maximum stay duration is 30 nights per booking.");
        }

        List<PropertyPriceRow> props = jdbcTemplate.query(
                """
                SELECT id, title, location_label, base_price_paise, cleaning_fee_paise, max_guests
                FROM prop_properties
                WHERE id = ? AND status = 'APPROVED'
                """,
                (rs, rowNum) -> new PropertyPriceRow(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("title"),
                        rs.getString("location_label"),
                        rs.getLong("base_price_paise"),
                        rs.getLong("cleaning_fee_paise"),
                        rs.getInt("max_guests")),
                req.propertyId());

        if (props.isEmpty()) {
            throw new ResourceNotFoundException("Property not found or unavailable.");
        }
        PropertyPriceRow prop = props.getFirst();
        if (req.guestsCount() > prop.maxGuests()) {
            throw new BadRequestException("Guest count exceeds property capacity of " + prop.maxGuests());
        }

        Integer overlapping = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM book_bookings
                WHERE property_id = ?
                  AND (status = 'CONFIRMED' OR (status = 'AWAITING_PAYMENT' AND hold_expires_at > CURRENT_TIMESTAMP))
                  AND check_in_date < ?
                  AND check_out_date > ?
                """,
                Integer.class,
                req.propertyId(),
                req.checkOutDate(),
                req.checkInDate());

        if (overlapping != null && overlapping > 0) {
            throw new ConflictException("Selected dates are currently held or booked by another guest.");
        }

        long baseAmountPaise = prop.basePricePaise() * nights;
        long cleaningFeePaise = prop.cleaningFeePaise();
        // Proposed 10% platform service fee; exact fee structure subject to final approval
        long serviceFeePaise = Math.round(baseAmountPaise * 0.10);
        // GST Section 9(5): 12% if nightly tariff <= Rs 7,500 (750000 paise), else 18%
        double gstRate = prop.basePricePaise() <= 750_000L ? 0.12 : 0.18;
        long gstPaise = Math.round((baseAmountPaise + cleaningFeePaise) * gstRate);
        long totalAmountPaise = baseAmountPaise + cleaningFeePaise + serviceFeePaise + gstPaise;

        UUID bookingId = UUID.randomUUID();
        String bookingRef = "TG-STAY-" + (1000 + RANDOM.nextInt(9000));
        OffsetDateTime holdExpiresAt = OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(10);

        jdbcTemplate.update(
                """
                INSERT INTO book_bookings (
                    id, booking_ref, guest_user_id, property_id, check_in_date, check_out_date,
                    nights, guests_count, base_amount_paise, cleaning_fee_paise, service_fee_paise,
                    gst_paise, total_amount_paise, status, hold_expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?)
                """,
                bookingId, bookingRef, guestUserId, prop.id(), req.checkInDate(), req.checkOutDate(),
                nights, req.guestsCount(), baseAmountPaise, cleaningFeePaise, serviceFeePaise,
                gstPaise, totalAmountPaise, holdExpiresAt);

        PaymentGatewayProvider.GatewayOrder gatewayOrder = paymentGatewayProvider.createOrder(
                bookingRef, totalAmountPaise, null, null);

        jdbcTemplate.update(
                """
                INSERT INTO pay_payments (id, booking_id, provider, provider_order_id, amount_paise, status)
                VALUES (?, ?, ?, ?, ?, 'CREATED')
                """,
                UUID.randomUUID(), bookingId, gatewayOrder.provider(), gatewayOrder.providerOrderId(), totalAmountPaise);

        return new BookingResponse(
                bookingId,
                bookingRef,
                prop.id(),
                prop.title(),
                prop.locationLabel(),
                req.checkInDate(),
                req.checkOutDate(),
                nights,
                req.guestsCount(),
                baseAmountPaise,
                cleaningFeePaise,
                serviceFeePaise,
                gstPaise,
                totalAmountPaise,
                "AWAITING_PAYMENT",
                holdExpiresAt.toString());
    }

    @Transactional
    public BookingResponse confirmPayment(UUID guestUserId, UUID bookingId, String providerPaymentId) {
        BookingResponse existing = getBookingForUser(guestUserId, bookingId);
        if (!"AWAITING_PAYMENT".equals(existing.status())) {
            throw new ConflictException("Booking is not awaiting payment: " + existing.status());
        }

        jdbcTemplate.update(
                """
                UPDATE pay_payments
                SET provider_payment_id = ?, status = 'CAPTURED'
                WHERE booking_id = ? AND status = 'CREATED'
                """,
                providerPaymentId, bookingId);

        jdbcTemplate.update(
                "UPDATE book_bookings SET status = 'CONFIRMED' WHERE id = ?",
                bookingId);

        return getBookingForUser(guestUserId, bookingId);
    }

    @Transactional
    public BookingResponse cancelBooking(UUID guestUserId, UUID bookingId) {
        BookingResponse existing = getBookingForUser(guestUserId, bookingId);
        if ("CANCELLED".equals(existing.status())) {
            return existing;
        }
        jdbcTemplate.update(
                "UPDATE book_bookings SET status = 'CANCELLED' WHERE id = ?",
                bookingId);
        return getBookingForUser(guestUserId, bookingId);
    }

    public List<BookingResponse> getMyTrips(UUID guestUserId) {
        return jdbcTemplate.query(
                """
                SELECT b.id, b.booking_ref, b.property_id, p.title AS property_title, p.location_label,
                       b.check_in_date, b.check_out_date, b.nights, b.guests_count,
                       b.base_amount_paise, b.cleaning_fee_paise, b.service_fee_paise,
                       b.gst_paise, b.total_amount_paise, b.status, b.hold_expires_at
                FROM book_bookings b
                JOIN prop_properties p ON p.id = b.property_id
                WHERE b.guest_user_id = ?
                ORDER BY b.created_at DESC
                """,
                (rs, rowNum) -> mapBooking(rs),
                guestUserId);
    }

    public BookingResponse getBookingForUser(UUID guestUserId, UUID bookingId) {
        List<BookingOwnerRow> rows = jdbcTemplate.query(
                """
                SELECT b.guest_user_id, b.id, b.booking_ref, b.property_id, p.title AS property_title, p.location_label,
                       b.check_in_date, b.check_out_date, b.nights, b.guests_count,
                       b.base_amount_paise, b.cleaning_fee_paise, b.service_fee_paise,
                       b.gst_paise, b.total_amount_paise, b.status, b.hold_expires_at
                FROM book_bookings b
                JOIN prop_properties p ON p.id = b.property_id
                WHERE b.id = ?
                """,
                (rs, rowNum) -> new BookingOwnerRow(
                        UUID.fromString(rs.getString("guest_user_id")),
                        mapBooking(rs)),
                bookingId);

        if (rows.isEmpty()) {
            throw new ResourceNotFoundException("Booking not found.");
        }
        BookingOwnerRow row = rows.getFirst();
        if (!row.guestUserId().equals(guestUserId)) {
            throw new ForbiddenException("Access denied to this booking.");
        }
        return row.booking();
    }

    private BookingResponse mapBooking(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new BookingResponse(
                UUID.fromString(rs.getString("id")),
                rs.getString("booking_ref"),
                UUID.fromString(rs.getString("property_id")),
                rs.getString("property_title"),
                rs.getString("location_label"),
                rs.getDate("check_in_date").toLocalDate(),
                rs.getDate("check_out_date").toLocalDate(),
                rs.getInt("nights"),
                rs.getInt("guests_count"),
                rs.getLong("base_amount_paise"),
                rs.getLong("cleaning_fee_paise"),
                rs.getLong("service_fee_paise"),
                rs.getLong("gst_paise"),
                rs.getLong("total_amount_paise"),
                rs.getString("status"),
                rs.getString("hold_expires_at"));
    }

    private record PropertyPriceRow(
            UUID id,
            String title,
            String locationLabel,
            long basePricePaise,
            long cleaningFeePaise,
            int maxGuests) {
    }

    private record BookingOwnerRow(UUID guestUserId, BookingResponse booking) {
    }
}
