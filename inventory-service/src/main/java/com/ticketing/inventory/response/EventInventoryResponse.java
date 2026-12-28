package com.ticketing.inventory.response;

import com.ticketing.inventory.entity.EventCategory;
import com.ticketing.inventory.entity.Venue;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class EventInventoryResponse {
    private Long eventId;
    private String event;
    private EventCategory category;
    private LocalDateTime startsAt;
    private Long capacity;
    private Venue venue;
    private BigDecimal ticketPrice;
}
