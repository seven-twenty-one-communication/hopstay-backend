package com.travellgo.booking;

import com.travellgo.auth.JwtAuthenticationFilter;
import com.travellgo.booking.BookingDtos.BookingResponse;
import com.travellgo.booking.BookingDtos.ConfirmPaymentRequest;
import com.travellgo.booking.BookingDtos.CreateStayBookingRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {
    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/stays")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse createStayBooking(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @Valid @RequestBody CreateStayBookingRequest request) {
        return bookingService.createStayBooking(user.userId(), request);
    }

    @PostMapping("/{bookingId}/confirm-payment")
    public BookingResponse confirmPayment(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable UUID bookingId,
            @Valid @RequestBody ConfirmPaymentRequest request) {
        return bookingService.confirmPayment(user.userId(), bookingId, request.providerPaymentId());
    }

    @PostMapping("/{bookingId}/cancel")
    public BookingResponse cancelBooking(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable UUID bookingId) {
        return bookingService.cancelBooking(user.userId(), bookingId);
    }

    @GetMapping("/my-trips")
    public List<BookingResponse> myTrips(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user) {
        return bookingService.getMyTrips(user.userId());
    }

    @GetMapping("/{bookingId}")
    public BookingResponse getBooking(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable UUID bookingId) {
        return bookingService.getBookingForUser(user.userId(), bookingId);
    }
}
