package com.ticketing.booking.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.RestClientException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex) {
        return problem(ex.getErrorCode(), ex.getMessage());
    }

    @ExceptionHandler(NotEnoughTicketsException.class)
    public ProblemDetail handleNotEnoughTickets(NotEnoughTicketsException ex) {
        return problem(ErrorCode.NOT_ENOUGH_TICKETS, ex.getMessage());
    }

    @ExceptionHandler(CancellationRefusedException.class)
    public ProblemDetail handleCancellationRefused(CancellationRefusedException ex) {
        return problem(ex.getErrorCode(), ex.getMessage());
    }

    // Inventory is unreachable, answers with an error of its own (5xx) or refuses us: the same to the customer.
    // "Event not found" is a real answer and is handled in InventoryServiceClient.
    @ExceptionHandler(RestClientException.class)
    public ProblemDetail handleServiceUnavailable(RestClientException ex) {
        log.error("Inventory call failed: {}", ex.getMessage());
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