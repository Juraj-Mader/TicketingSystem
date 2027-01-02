package com.ticketing.booking.controller;

import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.BookingPage;
import com.ticketing.booking.response.BookingResponse;
import com.ticketing.booking.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    // 202: the booking is saved but not final yet; its status lives at the Location URL
    @PostMapping(consumes = "application/json", produces = "application/json", path = "/booking")
    public ResponseEntity<BookingResponse> createBooking(@AuthenticationPrincipal final Jwt jwt,
                                                         @Valid @RequestBody final BookingRequest request) {
        BookingResponse booking = bookingService.createBooking(jwt.getSubject(), request);
        return ResponseEntity.accepted()
                .location(URI.create("/api/v1/booking/" + booking.getBookingId()))
                .body(booking);
    }

    @GetMapping(produces = "application/json", path = "/booking/{bookingId}")
    public BookingResponse getBooking(@AuthenticationPrincipal final Jwt jwt,
                                      @PathVariable("bookingId") final String bookingId) {
        return bookingService.getBooking(jwt.getSubject(), bookingId);
    }

    // 202: the tickets go back in the background, then the booking becomes CANCELLED. Asking again is harmless.
    @PostMapping(produces = "application/json", path = "/booking/{bookingId}/cancellation")
    public ResponseEntity<BookingResponse> cancelBooking(@AuthenticationPrincipal final Jwt jwt,
                                                         @PathVariable("bookingId") final String bookingId) {
        BookingResponse booking = bookingService.cancelBooking(jwt.getSubject(), bookingId);
        return ResponseEntity.accepted()
                .location(URI.create("/api/v1/booking/" + booking.getBookingId()))
                .body(booking);
    }

    // The caller's bookings, newest first ("My tickets"); size is capped at 50
    @GetMapping(produces = "application/json", path = "/booking")
    public BookingPage listBookings(@AuthenticationPrincipal final Jwt jwt,
                                    @RequestParam(name = "page", defaultValue = "0") final int page,
                                    @RequestParam(name = "size", defaultValue = "20") final int size) {
        return bookingService.listBookings(jwt.getSubject(), page, size);
    }
}
