package com.ticketing.booking.exception;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    CUSTOMER_NOT_FOUND(HttpStatus.NOT_FOUND, "Customer not found"),
    BOOKING_NOT_FOUND(HttpStatus.NOT_FOUND, "Booking not found"),
    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Event not found"),
    NOT_ENOUGH_TICKETS(HttpStatus.CONFLICT, "Not enough tickets"),
    BOOKING_NOT_CANCELLABLE(HttpStatus.CONFLICT, "Booking can't be cancelled"),
    EVENT_STARTED(HttpStatus.CONFLICT, "Event has already started"),
    INVENTORY_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Inventory service unavailable"),
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Invalid request");

    private final HttpStatus status;
    private final String title;

    ErrorCode(HttpStatus status, String title) {
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}