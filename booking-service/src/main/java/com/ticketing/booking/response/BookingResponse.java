package com.ticketing.booking.response;

import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.RejectReason;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingResponse {
    private String bookingId;
    private BookingStatus status;
    private RejectReason reason;   // only for REJECTED
    private Long eventId;
    private Long ticketCount;
    private BigDecimal totalPrice;
    private Instant createdAt;

    public static BookingResponse from(Booking booking) {
        return BookingResponse.builder()
                .bookingId(booking.getId())
                .status(booking.getStatus())
                .reason(booking.getReason())
                .eventId(booking.getEventId())
                .ticketCount(booking.getTicketCount())
                .totalPrice(booking.getTotalPrice())
                .createdAt(booking.getCreatedAt())
                .build();
    }
}
