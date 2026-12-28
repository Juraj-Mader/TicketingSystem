package com.ticketing.order.client;

// Inventory's answer about one booking. Anything that is not an answer (inventory down, our token
// refused) is thrown instead, so Kafka retries it.
public enum ReservationOutcome {
    RESERVED, SOLD_OUT, EVENT_NOT_FOUND, INVALID_REQUEST
}
