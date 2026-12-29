package com.ticketing.booking.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

// Published on booking-events (key = bookingId); order-service reads the same fields
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingRequested {
    private String bookingId;
    private Long customerId;
    private Long eventId;
    private Long ticketCount;
    private BigDecimal totalPrice;
}
