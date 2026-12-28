package com.ticketing.booking.event;

import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.RejectReason;

// Read from booking-results: order-service's answer for one booking
public record BookingResult(String bookingId, BookingStatus status, RejectReason reason) {
}
