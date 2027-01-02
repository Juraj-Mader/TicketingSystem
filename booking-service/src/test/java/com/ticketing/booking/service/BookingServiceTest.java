package com.ticketing.booking.service;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.Customer;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BookingServiceTest {

    private static final String KEYCLOAK_ID = "8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13";

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private InventoryServiceClient inventoryServiceClient;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private OutboxEventRepository outboxEventRepository;

    @Mock
    private OutboxTrace outboxTrace;

    @Mock
    private TransactionTemplate transaction;

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        // Runs the transaction block straight away, as a real transaction would
        when(transaction.execute(any())).thenAnswer(call ->
                call.getArgument(0, TransactionCallback.class).doInTransaction(null));
        doCallRealMethod().when(transaction).executeWithoutResult(any());
        when(bookingRepository.save(any(Booking.class))).thenAnswer(call -> call.getArgument(0));
        bookingService = new BookingService(customerRepository, inventoryServiceClient, bookingRepository,
                outboxEventRepository, outboxTrace, transaction, jsonMapper);
    }

    @Test
    void createBooking_savesPendingBookingAndOutboxRow() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(inventory(100, "99.99"));

        BookingResponse response = bookingService.createBooking(KEYCLOAK_ID, request(1, 2));

        ArgumentCaptor<Booking> booking = ArgumentCaptor.forClass(Booking.class);
        verify(bookingRepository).save(booking.capture());
        assertThat(booking.getValue().getStatus()).isEqualTo(BookingStatus.PENDING);
        assertThat(booking.getValue().getCustomerId()).isEqualTo(1L);
        assertThat(booking.getValue().getTotalPrice()).isEqualByComparingTo("199.98");

        ArgumentCaptor<OutboxEvent> outbox = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(outboxEventRepository).save(outbox.capture());
        assertThat(outbox.getValue().getAggregateId()).isEqualTo(booking.getValue().getId());
        assertThat(outbox.getValue().getType()).isEqualTo("BookingRequested");
        assertThat(outbox.getValue().getTopic()).isEqualTo("booking-events");
        assertThat(outbox.getValue().getPublishedAt()).isNull();
        JsonNode payload = jsonMapper.readTree(outbox.getValue().getPayload());
        assertThat(payload.get("bookingId").asString()).isEqualTo(booking.getValue().getId());
        assertThat(payload.get("customerId").asLong()).isEqualTo(1L);
        assertThat(payload.get("eventId").asLong()).isEqualTo(1L);
        assertThat(payload.get("ticketCount").asLong()).isEqualTo(2L);
        assertThat(payload.get("totalPrice").decimalValue()).isEqualByComparingTo("199.98");

        assertThat(response.getBookingId()).isEqualTo(booking.getValue().getId());
        assertThat(response.getStatus()).isEqualTo(BookingStatus.PENDING);
        assertThat(response.getTotalPrice()).isEqualByComparingTo("199.98");
    }

    @Test
    void createBooking_exactlyEnoughTickets_succeeds() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(inventory(2, "10.00"));

        assertThat(bookingService.createBooking(KEYCLOAK_ID, request(1, 2)).getTicketCount()).isEqualTo(2L);
    }

    @Test
    void createBooking_noCustomerForAccount_throwsNotFound() {
        when(customerRepository.findByKeycloakId("unknown-id")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.createBooking("unknown-id", request(1, 2)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("No customer linked to account: unknown-id")
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.CUSTOMER_NOT_FOUND);

        verifyNoInteractions(inventoryServiceClient, bookingRepository, outboxEventRepository);
    }

    @Test
    void createBooking_eventMissing_savesNothing() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(inventoryServiceClient.getInventory(99L))
                .thenThrow(new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: 99"));

        assertThatThrownBy(() -> bookingService.createBooking(KEYCLOAK_ID, request(99, 2)))
                .isInstanceOf(ResourceNotFoundException.class);

        verifyNoInteractions(bookingRepository, outboxEventRepository);
    }

    @Test
    void createBooking_notEnoughTickets_savesNothing() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(inventory(1, "99.99"));

        assertThatThrownBy(() -> bookingService.createBooking(KEYCLOAK_ID, request(1, 2)))
                .isInstanceOf(NotEnoughTicketsException.class)
                .hasMessageContaining("requested 2, available 1");

        verifyNoInteractions(bookingRepository, outboxEventRepository);
    }

    @Test
    void getBooking_own_returnsIt() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(bookingRepository.findByIdAndCustomerId("b-1", 1L)).thenReturn(Optional.of(booking("b-1")));

        BookingResponse response = bookingService.getBooking(KEYCLOAK_ID, "b-1");

        assertThat(response.getBookingId()).isEqualTo("b-1");
        assertThat(response.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
    }

    // Someone else's booking looks exactly like one that doesn't exist, so ids can't be probed
    @Test
    void getBooking_otherCustomer_throwsBookingNotFound() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(bookingRepository.findByIdAndCustomerId("b-2", 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.getBooking(KEYCLOAK_ID, "b-2"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.BOOKING_NOT_FOUND);
    }

    @Test
    void getBooking_noCustomer_throwsBookingNotFound() {
        when(customerRepository.findByKeycloakId("unknown-id")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.getBooking("unknown-id", "b-1"))
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.BOOKING_NOT_FOUND);
    }

    // ---- cancelling

    @Test
    void cancelBooking_confirmed_startsCancellingAndWritesOutboxRow() {
        givenBooking(BookingStatus.CONFIRMED);
        givenEventStartsIn(Duration.ofMinutes(5));
        when(bookingRepository.startCancelling(eq("b-1"), any())).thenReturn(1);

        bookingService.cancelBooking(KEYCLOAK_ID, "b-1");

        ArgumentCaptor<OutboxEvent> outbox = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(outboxEventRepository).save(outbox.capture());
        assertThat(outbox.getValue().getTopic()).isEqualTo("booking-cancellations");
        assertThat(outbox.getValue().getType()).isEqualTo("CancellationRequested");
        assertThat(outbox.getValue().getAggregateId()).isEqualTo("b-1");
        assertThat(outbox.getValue().getPayload()).isEqualTo("{\"bookingId\":\"b-1\"}");
    }

    // Two clicks at the same moment: only the one that changed the status sends a message
    @Test
    void cancelBooking_otherRequestWasFaster_sendsNothing() {
        givenBooking(BookingStatus.CONFIRMED);
        givenEventStartsIn(Duration.ofMinutes(5));
        when(bookingRepository.startCancelling(eq("b-1"), any())).thenReturn(0);

        bookingService.cancelBooking(KEYCLOAK_ID, "b-1");

        verifyNoInteractions(outboxEventRepository);
    }

    @Test
    void cancelBooking_askedBefore_changesNothing() {
        for (BookingStatus status : List.of(BookingStatus.CANCELLING, BookingStatus.CANCELLED)) {
            givenBooking(status);

            assertThat(bookingService.cancelBooking(KEYCLOAK_ID, "b-1").getStatus()).isEqualTo(status);
        }
        verify(bookingRepository, never()).startCancelling(any(), any());
        verifyNoInteractions(outboxEventRepository, inventoryServiceClient);
    }

    @Test
    void cancelBooking_pendingOrRejected_isRefused() {
        for (BookingStatus status : List.of(BookingStatus.PENDING, BookingStatus.REJECTED)) {
            givenBooking(status);

            assertThatThrownBy(() -> bookingService.cancelBooking(KEYCLOAK_ID, "b-1"))
                    .hasFieldOrPropertyWithValue("errorCode", ErrorCode.BOOKING_NOT_CANCELLABLE);
        }
        verifyNoInteractions(outboxEventRepository);
    }

    @Test
    void cancelBooking_eventStarted_isRefused() {
        givenBooking(BookingStatus.CONFIRMED);
        givenEventStartsIn(Duration.ofMinutes(-1));

        assertThatThrownBy(() -> bookingService.cancelBooking(KEYCLOAK_ID, "b-1"))
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.EVENT_STARTED);

        verify(bookingRepository, never()).startCancelling(any(), any());
        verifyNoInteractions(outboxEventRepository);
    }

    @Test
    void cancelBooking_someoneElses_throwsBookingNotFound() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(bookingRepository.findByIdAndCustomerId("b-2", 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.cancelBooking(KEYCLOAK_ID, "b-2"))
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.BOOKING_NOT_FOUND);
    }

    @Test
    void listBookings_newestFirstAndSizeCapped() {
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(bookingRepository.findByCustomerIdOrderByCreatedAtDesc(any(Long.class), any(Pageable.class)))
                .thenAnswer(call -> new PageImpl<>(List.of(booking("b-2"), booking("b-1")),
                        call.getArgument(1, Pageable.class), 2));

        BookingPage page = bookingService.listBookings(KEYCLOAK_ID, 0, 500);

        verify(bookingRepository).findByCustomerIdOrderByCreatedAtDesc(1L, PageRequest.of(0, 50));
        assertThat(page.getItems()).extracting(BookingResponse::getBookingId).containsExactly("b-2", "b-1");
        assertThat(page.getSize()).isEqualTo(50);
        assertThat(page.getTotalItems()).isEqualTo(2);
        assertThat(page.getTotalPages()).isEqualTo(1);
    }

    @Test
    void listBookings_noCustomer_isEmpty() {
        when(customerRepository.findByKeycloakId("unknown-id")).thenReturn(Optional.empty());

        BookingPage page = bookingService.listBookings("unknown-id", 0, 20);

        assertThat(page.getItems()).isEmpty();
        assertThat(page.getTotalItems()).isZero();
    }

    // helpers

    private void givenBooking(BookingStatus status) {
        Booking booking = booking("b-1");
        booking.setStatus(status);
        when(customerRepository.findByKeycloakId(KEYCLOAK_ID)).thenReturn(Optional.of(customer()));
        when(bookingRepository.findByIdAndCustomerId("b-1", 1L)).thenReturn(Optional.of(booking));
    }

    private void givenEventStartsIn(Duration time) {
        EventInventoryResponse event = inventory(100, "99.99");
        event.setStartsAt(LocalDateTime.now(BookingService.VENUE_ZONE).plus(time));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(event);
    }

    private static BookingRequest request(long eventId, long ticketCount) {
        return BookingRequest.builder().eventId(eventId).ticketCount(ticketCount).build();
    }

    private static EventInventoryResponse inventory(long capacity, String price) {
        EventInventoryResponse response = new EventInventoryResponse();
        response.setEventId(1L);
        response.setEvent("Northbound Echoes");
        response.setCapacity(capacity);
        response.setTicketPrice(new BigDecimal(price));
        return response;
    }

    private static Customer customer() {
        return new Customer(1L, "Jozko Mrkvicka", "jozko@example.com", "Bratislavova 12", KEYCLOAK_ID);
    }

    private static Booking booking(String id) {
        Instant now = Instant.now();
        return Booking.builder().id(id).customerId(1L).eventId(1L).ticketCount(2L)
                .totalPrice(new BigDecimal("199.98")).status(BookingStatus.CONFIRMED)
                .createdAt(now).updatedAt(now).build();
    }
}
