package com.ticketing.booking.response;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class EventInventoryResponse {
    private Long eventId;
    private String event;
    private LocalDateTime startsAt;   // local time at the venue
    private Long capacity;
    private BigDecimal ticketPrice;
}