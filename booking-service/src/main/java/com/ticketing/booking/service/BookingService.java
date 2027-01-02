package com.ticketing.booking.service;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.Customer;
import com.ticketing.booking.event.BookingRequested;
import com.ticketing.booking.event.CancellationRequested;
import com.ticketing.booking.exception.CancellationRefusedException;
import com.ticketing.booking.exception.ErrorCode;
import com.ticketing.booking.exception.NotEnoughTicketsException;
import com.ticketing.booking.exception.ResourceNotFoundException;
import com.ticketing.booking.outbox.OutboxEvent;
import com.ticketing.booking.outbox.OutboxEventRepository;
import com.ticketing.booking.outbox.OutboxTrace;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.repository.CustomerRepository;
import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.BookingPage;
import com.ticketing.booking.response.BookingResponse;
import com.ticketing.booking.response.EventInventoryResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@Slf4j
public class BookingService {

    public static final String BOOKING_EVENTS_TOPIC = "booking-events";
    public static final String BOOKING_CANCELLATIONS_TOPIC = "booking-cancellations";
    // Events start at the venue's local time; every venue is in Slovakia or Czechia
    static final ZoneId VENUE_ZONE = ZoneId.of("Europe/Bratislava");
    static final int MAX_PAGE_SIZE = 50;

    private final CustomerRepository customerRepository;
    private final InventoryServiceClient inventoryServiceClient;
    private final BookingRepository bookingRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final OutboxTrace outboxTrace;
    private final TransactionTemplate transaction;
    private final JsonMapper jsonMapper;

    public BookingService(final CustomerRepository customerRepository,
                          final InventoryServiceClient inventoryServiceClient,
                          final BookingRepository bookingRepository,
                          final OutboxEventRepository outboxEventRepository,
                          final OutboxTrace outboxTrace,
                          final TransactionTemplate transaction,
                          final JsonMapper jsonMapper) {
        this.customerRepository = customerRepository;
        this.inventoryServiceClient = inventoryServiceClient;
        this.bookingRepository = bookingRepository;
        this.outboxEventRepository = outboxEventRepository;
        this.outboxTrace = outboxTrace;
        this.transaction = transaction;
        this.jsonMapper = jsonMapper;
    }

    // Saves the booking as PENDING; order-service confirms or rejects it later (see BookingResultListener)
    public BookingResponse createBooking(final String keycloakId, final BookingRequest request) {
        Customer customer = customerRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.CUSTOMER_NOT_FOUND, "No customer linked to account: " + keycloakId));

        // Fast answer for obvious cases; the real check is inventory's reservation, later.
        // Done before the transaction, so no database connection waits on this HTTP call.
        final EventInventoryResponse inventory = inventoryServiceClient.getInventory(request.getEventId());
        if (inventory.getCapacity() < request.getTicketCount()) {
            throw new NotEnoughTicketsException(
                    "Not enough tickets for event " + request.getEventId()
                            + ": requested " + request.getTicketCount()
                            + ", available " + inventory.getCapacity());
        }

        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);   // what DATETIME(6) keeps
        Booking booking = Booking.builder()
                .id(UUID.randomUUID().toString())
                .customerId(customer.getId())
                .eventId(request.getEventId())
                .ticketCount(request.getTicketCount())
                .totalPrice(inventory.getTicketPrice().multiply(BigDecimal.valueOf(request.getTicketCount())))
                .status(BookingStatus.PENDING)
                .createdAt(now)
                .updatedAt(now)
                .build();

        // The booking and the message about it are saved together or not at all
        Booking saved = transaction.execute(status -> {
            Booking stored = bookingRepository.save(booking);
            outboxEventRepository.save(outboxEvent("BookingRequested", BOOKING_EVENTS_TOPIC, stored.getId(),
                    bookingRequested(stored), now));
            return stored;
        });
        log.info("Booking {} saved as PENDING for event {}, tickets: {}",
                saved.getId(), saved.getEventId(), saved.getTicketCount());
        return BookingResponse.from(saved);
    }

    public BookingResponse getBooking(final String keycloakId, final String bookingId) {
        return customerRepository.findByKeycloakId(keycloakId)
                .flatMap(customer -> bookingRepository.findByIdAndCustomerId(bookingId, customer.getId()))
                .map(BookingResponse::from)
                // Also for someone else's booking, so booking ids can't be probed
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.BOOKING_NOT_FOUND, "Booking not found: " + bookingId));
    }

    // Starts cancelling a confirmed booking; order-service gives the tickets back and the booking becomes
    // CANCELLED (see BookingResultListener). Only whole bookings, and only until the event starts.
    public BookingResponse cancelBooking(final String keycloakId, final String bookingId) {
        BookingResponse booking = getBooking(keycloakId, bookingId);
        if (booking.getStatus() == BookingStatus.CANCELLING || booking.getStatus() == BookingStatus.CANCELLED) {
            return booking;   // asked before: a second click changes nothing
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new CancellationRefusedException(ErrorCode.BOOKING_NOT_CANCELLABLE,
                    "Booking " + bookingId + " is " + booking.getStatus() + ", only confirmed bookings can be cancelled");
        }
        // Before the transaction, so no database connection waits on this HTTP call
        EventInventoryResponse event = inventoryServiceClient.getInventory(booking.getEventId());
        if (!event.getStartsAt().isAfter(LocalDateTime.now(VENUE_ZONE))) {
            throw new CancellationRefusedException(ErrorCode.EVENT_STARTED,
                    "Event " + booking.getEventId() + " has already started");
        }

        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
        // The new status and the message about it are saved together or not at all
        transaction.executeWithoutResult(status -> {
            if (bookingRepository.startCancelling(bookingId, now) == 1) {
                outboxEventRepository.save(outboxEvent("CancellationRequested", BOOKING_CANCELLATIONS_TOPIC, bookingId,
                        new CancellationRequested(bookingId), now));
                log.info("Booking {} is CANCELLING", bookingId);
            }
        });
        return getBooking(keycloakId, bookingId);
    }

    public BookingPage listBookings(final String keycloakId, final int page, final int size) {
        int pageNumber = Math.max(page, 0);
        int pageSize = Math.clamp(size, 1, MAX_PAGE_SIZE);
        return customerRepository.findByKeycloakId(keycloakId)
                .map(customer -> toPage(bookingRepository.findByCustomerIdOrderByCreatedAtDesc(
                        customer.getId(), PageRequest.of(pageNumber, pageSize))))
                .orElseGet(() -> BookingPage.builder().items(List.of()).page(pageNumber).size(pageSize).build());
    }

    private static BookingRequested bookingRequested(final Booking booking) {
        return BookingRequested.builder()
                .bookingId(booking.getId())
                .customerId(booking.getCustomerId())
                .eventId(booking.getEventId())
                .ticketCount(booking.getTicketCount())
                .totalPrice(booking.getTotalPrice())
                .build();
    }

    private OutboxEvent outboxEvent(final String type, final String topic, final String bookingId,
                                    final Object message, final Instant now) {
        return OutboxEvent.builder()
                .aggregateId(bookingId)
                .type(type)
                .topic(topic)
                .payload(jsonMapper.writeValueAsString(message))
                .traceparent(outboxTrace.current())
                .createdAt(now)
                .build();
    }

    private static BookingPage toPage(final Page<Booking> page) {
        return BookingPage.builder()
                .items(page.getContent().stream().map(BookingResponse::from).toList())
                .page(page.getNumber())
                .size(page.getSize())
                .totalItems(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .build();
    }
}
