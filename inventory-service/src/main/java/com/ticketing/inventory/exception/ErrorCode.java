package com.ticketing.inventory.exception;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Event not found"),
    VENUE_NOT_FOUND(HttpStatus.NOT_FOUND, "Venue not found"),
    RESERVATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Reservation not found"),
    NOT_ENOUGH_TICKETS(HttpStatus.CONFLICT, "Not enough tickets"),
    CAPACITY_CONFLICT(HttpStatus.CONFLICT, "Capacity conflict"),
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