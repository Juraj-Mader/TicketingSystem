package com.ticketing.order.service;

import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.entity.RejectReason;
import com.ticketing.order.event.BookingResult;
import com.ticketing.order.outbox.OutboxEvent;
import com.ticketing.order.outbox.OutboxEventRepository;
import com.ticketing.order.outbox.OutboxTrace;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

// Writes the answer for a booking to the outbox; the relay publishes it on booking-results.
// Call it inside the transaction that records the answer, so both are saved together.
@Component
public class BookingResults {

    public static final String BOOKING_RESULTS_TOPIC = "booking-results";

    private final OutboxEventRepository outboxEventRepository;
    private final OutboxTrace outboxTrace;
    private final JsonMapper jsonMapper;

    public BookingResults(OutboxEventRepository outboxEventRepository, OutboxTrace outboxTrace, JsonMapper jsonMapper) {
        this.outboxEventRepository = outboxEventRepository;
        this.outboxTrace = outboxTrace;
        this.jsonMapper = jsonMapper;
    }

    public void emit(String bookingId, OrderOutcome outcome, RejectReason reason) {
        outboxEventRepository.save(OutboxEvent.builder()
                .aggregateId(bookingId)
                .type("BookingResult")
                .topic(BOOKING_RESULTS_TOPIC)
                .payload(jsonMapper.writeValueAsString(new BookingResult(bookingId, outcome, reason)))
                .traceparent(outboxTrace.current())
                .createdAt(Instant.now().truncatedTo(ChronoUnit.MICROS))
                .build());
    }
}
