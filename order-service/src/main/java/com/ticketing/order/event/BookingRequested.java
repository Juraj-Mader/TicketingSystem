package com.ticketing.order.event;

import java.math.BigDecimal;

// Read from booking-events (published by booking-service's outbox)
public record BookingRequested(String bookingId, Long customerId, Long eventId, Long ticketCount, BigDecimal totalPrice) {
}
