package com.ticketing.order.event;

// Read from booking-cancellations (published by booking-service's outbox)
public record CancellationRequested(String bookingId) {
}
