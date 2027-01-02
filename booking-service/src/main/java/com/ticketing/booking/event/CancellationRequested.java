package com.ticketing.booking.event;

// Published on booking-cancellations (key = bookingId). order-service knows the rest from its own order.
public record CancellationRequested(String bookingId) {
}
