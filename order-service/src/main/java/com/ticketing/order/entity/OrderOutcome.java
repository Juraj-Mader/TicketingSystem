package com.ticketing.order.entity;

// The answers sent on booking-results. processed_booking only ever holds the first two: a cancelled booking
// was confirmed before, and its order remembers the cancellation.
public enum OrderOutcome {
    CONFIRMED, REJECTED, CANCELLED
}
