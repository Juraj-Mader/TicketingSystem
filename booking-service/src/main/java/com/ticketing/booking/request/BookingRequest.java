package com.ticketing.booking.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Max;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class BookingRequest {

    @NotNull(message = "eventId is required")
    private Long eventId;

    @NotNull(message = "ticketCount is required")
    @Positive(message = "ticketCount must be greater than 0")
    @Max(value = MAX_TICKETS_PER_BOOKING, message = "ticketCount must be at most {value}")
    private Long ticketCount;

    public static final int MAX_TICKETS_PER_BOOKING = 10;
}
