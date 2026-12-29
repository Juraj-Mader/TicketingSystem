package com.ticketing.booking.service;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.Customer;
import com.ticketing.booking.event.BookingRequested;
import com.ticketing.booking.exception.ErrorCode;
import com.ticketing.booking.exception.NotEnoughTicketsException;
import com.ticketing.booking.exception.ResourceNotFoundException;
import com.ticketing.booking.outbox.OutboxEvent;
import com.ticketing.booking.outbox.OutboxEventRepository;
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
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@Slf4j
public class BookingService {

    public static final String BOOKING_EVENTS_TOPIC = "booking-events";
    static final int MAX_PAGE_SIZE = 50;

    private final CustomerRepository customerRepository;
    private final InventoryServiceClient inventoryServiceClient;
    private final BookingRepository bookingRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final TransactionTemplate transaction;
    private final JsonMapper jsonMapper;

    public BookingService(final CustomerRepository customerRepository,
                          final InventoryServiceClient inventoryServiceClient,
                          final BookingRepository bookingRepository,
                          final OutboxEventRepository outboxEventRepository,
                          final TransactionTemplate transaction,
                          final JsonMapper jsonMapper) {
        this.customerRepository = customerRepository;
        this.inventoryServiceClient = inventoryServiceClient;
        this.bookingRepository = bookingRepository;
        this.outboxEventRepository = outboxEventRepository;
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
            outboxEventRepository.save(outboxEvent(stored, now));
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

    public BookingPage listBookings(final String keycloakId, final int page, final int size) {
        int pageNumber = Math.max(page, 0);
        int pageSize = Math.clamp(size, 1, MAX_PAGE_SIZE);
        return customerRepository.findByKeycloakId(keycloakId)
                .map(customer -> toPage(bookingRepository.findByCustomerIdOrderByCreatedAtDesc(
                        customer.getId(), PageRequest.of(pageNumber, pageSize))))
                .orElseGet(() -> BookingPage.builder().items(List.of()).page(pageNumber).size(pageSize).build());
    }

    private OutboxEvent outboxEvent(final Booking booking, final Instant now) {
        BookingRequested message = BookingRequested.builder()
                .bookingId(booking.getId())
                .customerId(booking.getCustomerId())
                .eventId(booking.getEventId())
                .ticketCount(booking.getTicketCount())
                .totalPrice(booking.getTotalPrice())
                .build();
        return OutboxEvent.builder()
                .aggregateId(booking.getId())
                .type("BookingRequested")
                .topic(BOOKING_EVENTS_TOPIC)
                .payload(jsonMapper.writeValueAsString(message))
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
