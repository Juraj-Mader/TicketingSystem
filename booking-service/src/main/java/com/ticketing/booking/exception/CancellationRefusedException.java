package com.ticketing.booking.exception;

// The booking exists but can't be cancelled (any more); the error code says why
public class CancellationRefusedException extends RuntimeException {

    private final ErrorCode errorCode;

    public CancellationRefusedException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
