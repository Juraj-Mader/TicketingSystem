package com.ticketing.booking.entity;

// PENDING and CANCELLING wait for order-service's answer on booking-results:
// PENDING -> CONFIRMED or REJECTED, and CONFIRMED -> CANCELLING -> CANCELLED
public enum BookingStatus {
    PENDING, CONFIRMED, REJECTED, CANCELLING, CANCELLED
}
