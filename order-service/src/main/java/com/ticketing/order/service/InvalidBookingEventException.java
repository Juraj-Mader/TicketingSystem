package com.ticketing.order.service;

// A booking-events or booking-cancellations message that can't be processed however often it is retried (unreadable JSON, a missing
// field). The error handler sends it straight to the topic's .DLT.
public class InvalidBookingEventException extends RuntimeException {

    public InvalidBookingEventException(String message) {
        super(message);
    }

    public InvalidBookingEventException(String message, Throwable cause) {
        super(message, cause);
    }
}
