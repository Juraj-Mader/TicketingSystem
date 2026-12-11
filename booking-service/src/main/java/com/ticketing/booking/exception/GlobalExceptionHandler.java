package com.ticketing.booking.exception;

import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        return problem(ex.getErrorCode(), ex.getMessage());
    }

    @ExceptionHandler(NotEnoughTicketsException.class)
    public ProblemDetail handleNotEnoughTickets(NotEnoughTicketsException ex) {
        return problem(ErrorCode.NOT_ENOUGH_TICKETS, ex.getMessage());
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ProblemDetail handleServiceUnavailable(ResourceAccessException ex) {
        return problem(ErrorCode.INVENTORY_UNAVAILABLE, "Inventory service is not available");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> errors.put(error.getField(), error.getDefaultMessage()));
        ProblemDetail problem = problem(ErrorCode.VALIDATION_FAILED, "Request validation failed");
        problem.setProperty("errors", errors);
        return problem;
    }

    // Builds every error response the same way: status and title come from the enum
    private ProblemDetail problem(ErrorCode errorCode, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(errorCode.getStatus(), detail);
        problem.setTitle(errorCode.getTitle());
        problem.setProperty("code", errorCode.name());
        return problem;
    }
}