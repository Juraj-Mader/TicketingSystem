package com.ticketing.order.service;

import com.ticketing.order.client.InventoryServiceClient;
import com.ticketing.order.client.ReservationOutcome;
import com.ticketing.order.entity.Order;
import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.entity.ProcessedBooking;
import com.ticketing.order.entity.RejectReason;
import com.ticketing.order.event.BookingRequested;
import com.ticketing.order.repository.OrderRepository;
import com.ticketing.order.repository.ProcessedBookingRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.regex.Pattern;

// Turns each booking into an answer exactly once: reserve the tickets, then record the answer, the order
// and the outgoing result in one transaction. A redelivered booking gets the stored answer again.
@Service
@Slf4j
public class OrderService {

    static final Pattern UUID = Pattern.compile(
            "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$");

    // Same limit as BookingRequest in booking-service. Checked here again because a message can reach the
    // topic without going through that service.
    static final int MAX_TICKETS_PER_BOOKING = 10;

    private final InventoryServiceClient inventoryServiceClient;
    private final OrderRepository orderRepository;
    private final ProcessedBookingRepository processedBookingRepository;
    private final BookingResults bookingResults;
    private final TransactionTemplate transaction;
    private final JsonMapper jsonMapper;

    public OrderService(InventoryServiceClient inventoryServiceClient, OrderRepository orderRepository,
                        ProcessedBookingRepository processedBookingRepository, BookingResults bookingResults,
                        TransactionTemplate transaction, JsonMapper jsonMapper) {
        this.inventoryServiceClient = inventoryServiceClient;
        this.orderRepository = orderRepository;
        this.processedBookingRepository = processedBookingRepository;
        this.bookingResults = bookingResults;
        this.transaction = transaction;
        this.jsonMapper = jsonMapper;
    }

    // Failures are sorted by OrderErrorHandlerConfig: outages are retried until they pass,
    // invalid messages go to the dead-letter topic
    @KafkaListener(topics = "booking-events", groupId = "order-service")
    public void onBookingRequested(String payload) {
        BookingRequested booking = parse(payload);

        Optional<ProcessedBooking> earlier = processedBookingRepository.findById(booking.bookingId());
        if (earlier.isPresent()) {
            ProcessedBooking done = earlier.get();
            log.info("Booking {} was already processed ({}), sending its answer again", done.getBookingId(), done.getOutcome());
            transaction.execute(status -> {
                bookingResults.emit(done.getBookingId(), done.getOutcome(), done.getReason());
                return null;
            });
            return;
        }

        // Throws when inventory is down or refuses our token: nothing is saved and Kafka retries
        ReservationOutcome reservation = inventoryServiceClient.reserve(
                booking.eventId(), booking.bookingId(), booking.ticketCount());
        OrderOutcome outcome = reservation == ReservationOutcome.RESERVED ? OrderOutcome.CONFIRMED : OrderOutcome.REJECTED;
        RejectReason reason = rejectReason(reservation);

        transaction.execute(status -> {
            processedBookingRepository.insert(booking.bookingId(), outcome.name(),
                    reason == null ? null : reason.name(), Instant.now().truncatedTo(ChronoUnit.MICROS));
            if (outcome == OrderOutcome.CONFIRMED) {
                orderRepository.save(order(booking));
            }
            bookingResults.emit(booking.bookingId(), outcome, reason);
            return null;
        });
        log.info("Booking {} {}{}: event {}, tickets {}", booking.bookingId(), outcome,
                reason == null ? "" : " (" + reason + ")", booking.eventId(), booking.ticketCount());
    }

    private BookingRequested parse(String payload) {
        BookingRequested booking;
        try {
            booking = jsonMapper.readValue(payload, BookingRequested.class);
        } catch (JacksonException e) {
            throw new InvalidBookingEventException("Unreadable booking event: " + e.getOriginalMessage(), e);
        }
        if (booking == null || booking.bookingId() == null || !UUID.matcher(booking.bookingId()).matches()) {
            throw new InvalidBookingEventException("Booking event without a valid bookingId");
        }
        if (booking.customerId() == null) {
            throw new InvalidBookingEventException("Booking " + booking.bookingId() + " has no customerId");
        }
        if (booking.eventId() == null || booking.eventId() <= 0) {
            throw new InvalidBookingEventException("Booking " + booking.bookingId() + " has no valid eventId");
        }
        if (booking.ticketCount() == null || booking.ticketCount() <= 0) {
            throw new InvalidBookingEventException("Booking " + booking.bookingId() + " has no valid ticketCount");
        }
        if (booking.ticketCount() > MAX_TICKETS_PER_BOOKING) {
            throw new InvalidBookingEventException("Booking " + booking.bookingId() + " asks for "
                    + booking.ticketCount() + " tickets, at most " + MAX_TICKETS_PER_BOOKING + " are allowed");
        }
        if (booking.totalPrice() == null || booking.totalPrice().signum() < 0) {
            throw new InvalidBookingEventException("Booking " + booking.bookingId() + " has no valid totalPrice");
        }
        return booking;
    }

    private static RejectReason rejectReason(ReservationOutcome reservation) {
        return switch (reservation) {
            case RESERVED -> null;
            case SOLD_OUT -> RejectReason.SOLD_OUT;
            case EVENT_NOT_FOUND -> RejectReason.EVENT_NOT_FOUND;
            case INVALID_REQUEST -> RejectReason.INVALID_REQUEST;
        };
    }

    private static Order order(BookingRequested booking) {
        return Order.builder()
                .bookingId(booking.bookingId())
                .customerId(booking.customerId())
                .eventId(booking.eventId())
                .ticketCount(booking.ticketCount())
                .totalPrice(booking.totalPrice())
                .build();
    }
}
