package com.ticketing.inventory.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

// What order-service sends to reserve tickets for one booking
public record ReservationRequest(
        @NotNull(message = "bookingId is required")
        @Pattern(regexp = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$",
                message = "bookingId must be a UUID")
        String bookingId,

        @NotNull(message = "tickets is required")
        @Positive(message = "tickets must be greater than 0")
        Long tickets) {
}
