package com.ticketing.inventory.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

// The new total number of seats of an event or a venue
public record CapacityRequest(
        @NotNull(message = "totalCapacity is required")
        @Positive(message = "totalCapacity must be greater than 0")
        Long totalCapacity) {
}
