package com.ticketing.booking.entity;

public enum RejectReason {
    SOLD_OUT,          // the tickets were gone by the time order-service reserved them
    EVENT_NOT_FOUND,
    INVALID_REQUEST    // order-service could not process the booking (it went to the dead-letter topic)
}
