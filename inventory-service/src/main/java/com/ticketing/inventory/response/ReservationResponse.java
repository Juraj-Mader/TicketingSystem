package com.ticketing.inventory.response;

import com.ticketing.inventory.entity.Reservation;

import java.time.Instant;

public record ReservationResponse(String bookingId, Long eventId, Long tickets, Instant createdAt) {

    public static ReservationResponse from(Reservation reservation) {
        return new ReservationResponse(reservation.getBookingId(), reservation.getEventId(),
                reservation.getTickets(), reservation.getCreatedAt());
    }
}
