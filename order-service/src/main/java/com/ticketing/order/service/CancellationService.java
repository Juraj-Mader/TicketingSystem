package com.ticketing.order.service;

import com.ticketing.order.client.InventoryServiceClient;
import com.ticketing.order.entity.Order;
import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.event.CancellationRequested;
import com.ticketing.order.repository.OrderRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

// Cancels a confirmed booking: gives its tickets back, then marks the order and sends the answer in one
// transaction. Safe to run twice: inventory returns the tickets only once.
@Service
@Slf4j
public class CancellationService {

    public static final String BOOKING_CANCELLATIONS_TOPIC = "booking-cancellations";

    private final InventoryServiceClient inventoryServiceClient;
    private final OrderRepository orderRepository;
    private final BookingResults bookingResults;
    private final TransactionTemplate transaction;
    private final JsonMapper jsonMapper;

    public CancellationService(InventoryServiceClient inventoryServiceClient, OrderRepository orderRepository,
                               BookingResults bookingResults, TransactionTemplate transaction, JsonMapper jsonMapper) {
        this.inventoryServiceClient = inventoryServiceClient;
        this.orderRepository = orderRepository;
        this.bookingResults = bookingResults;
        this.transaction = transaction;
        this.jsonMapper = jsonMapper;
    }

    @KafkaListener(topics = BOOKING_CANCELLATIONS_TOPIC, groupId = "order-service")
    public void onCancellationRequested(String payload) {
        String bookingId = parse(payload);
        // The order was saved together with the CONFIRMED answer, so a booking that can be cancelled has one
        Order order = orderRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new InvalidBookingEventException("Booking " + bookingId + " has no order to cancel"));

        if (order.getCancelledAt() == null) {
            // Throws when inventory is down or refuses our token: nothing is saved and Kafka retries
            inventoryServiceClient.release(order.getEventId(), bookingId);
        }

        transaction.executeWithoutResult(status -> {
            orderRepository.markCancelled(bookingId, Instant.now().truncatedTo(ChronoUnit.MICROS));
            bookingResults.emit(bookingId, OrderOutcome.CANCELLED, null);
        });
        log.info("Booking {} CANCELLED: event {}, tickets {}", bookingId, order.getEventId(), order.getTicketCount());
    }

    private String parse(String payload) {
        CancellationRequested cancellation;
        try {
            cancellation = jsonMapper.readValue(payload, CancellationRequested.class);
        } catch (JacksonException e) {
            throw new InvalidBookingEventException("Unreadable cancellation: " + e.getOriginalMessage(), e);
        }
        if (cancellation == null || cancellation.bookingId() == null
                || !OrderService.UUID.matcher(cancellation.bookingId()).matches()) {
            throw new InvalidBookingEventException("Cancellation without a valid bookingId");
        }
        return cancellation.bookingId();
    }
}
