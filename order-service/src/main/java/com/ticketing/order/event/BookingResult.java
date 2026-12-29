package com.ticketing.order.event;

import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.entity.RejectReason;

// Published on booking-results: the answer for one booking (reason only when REJECTED)
public record BookingResult(String bookingId, OrderOutcome status, RejectReason reason) {
}
