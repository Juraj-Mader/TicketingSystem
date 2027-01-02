package com.ticketing.order.service;

import com.ticketing.order.client.InventoryServiceClient;
import com.ticketing.order.client.ReservationOutcome;
import com.ticketing.order.entity.Order;
import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.entity.ProcessedBooking;
import com.ticketing.order.entity.RejectReason;
import com.ticketing.order.outbox.OutboxEvent;
import com.ticketing.order.outbox.OutboxEventRepository;
import com.ticketing.order.outbox.OutboxTrace;
import com.ticketing.order.repository.OrderRepository;
import com.ticketing.order.repository.ProcessedBookingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceTest {

    private static final String BOOKING_ID = "0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11";
    private static final String EVENT = """
            {"bookingId":"%s","customerId":1,"eventId":1,"ticketCount":2,"totalPrice":199.98}
            """.formatted(BOOKING_ID);

    @Mock
    private InventoryServiceClient inventoryServiceClient;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProcessedBookingRepository processedBookingRepository;

    @Mock
    private OutboxEventRepository outboxEventRepository;

    @Mock
    private OutboxTrace outboxTrace;

    @Mock
    private TransactionTemplate transaction;

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        when(transaction.execute(any())).thenAnswer(call ->
                call.getArgument(0, TransactionCallback.class).doInTransaction(null));
        BookingResults results = new BookingResults(outboxEventRepository, outboxTrace, jsonMapper);
        orderService = new OrderService(inventoryServiceClient, orderRepository, processedBookingRepository,
                results, transaction, jsonMapper);
    }

    @Test
    void reserved_savesProcessedOrderAndConfirmedResult() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.empty());
        when(inventoryServiceClient.reserve(1L, BOOKING_ID, 2L)).thenReturn(ReservationOutcome.RESERVED);

        orderService.onBookingRequested(EVENT);

        verify(processedBookingRepository).insert(eq(BOOKING_ID), eq("CONFIRMED"), eq(null), any(Instant.class));
        ArgumentCaptor<Order> order = ArgumentCaptor.forClass(Order.class);
        verify(orderRepository).save(order.capture());
        assertThat(order.getValue().getBookingId()).isEqualTo(BOOKING_ID);
        assertThat(order.getValue().getCustomerId()).isEqualTo(1L);
        assertThat(order.getValue().getTotalPrice()).isEqualByComparingTo("199.98");
        assertResult("CONFIRMED", null);
    }

    @Test
    void soldOut_savesRejectedWithoutOrder() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.empty());
        when(inventoryServiceClient.reserve(1L, BOOKING_ID, 2L)).thenReturn(ReservationOutcome.SOLD_OUT);

        orderService.onBookingRequested(EVENT);

        verify(processedBookingRepository).insert(eq(BOOKING_ID), eq("REJECTED"), eq("SOLD_OUT"), any(Instant.class));
        verify(orderRepository, never()).save(any());
        assertResult("REJECTED", "SOLD_OUT");
    }

    @Test
    void eventNotFound_savesRejected() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.empty());
        when(inventoryServiceClient.reserve(1L, BOOKING_ID, 2L)).thenReturn(ReservationOutcome.EVENT_NOT_FOUND);

        orderService.onBookingRequested(EVENT);

        assertResult("REJECTED", "EVENT_NOT_FOUND");
    }

    // A redelivered booking: no second reservation, no second order, the stored answer goes out again
    @Test
    void alreadyProcessed_reEmitsStoredResult() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.of(
                new ProcessedBooking(BOOKING_ID, OrderOutcome.REJECTED, RejectReason.SOLD_OUT, Instant.now())));

        orderService.onBookingRequested(EVENT);

        verifyNoInteractions(inventoryServiceClient, orderRepository);
        verify(processedBookingRepository, never()).insert(anyString(), anyString(), any(), any());
        assertResult("REJECTED", "SOLD_OUT");
    }

    @Test
    void inventoryUnavailable_orTokenRefused_throwsAndSavesNothing() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.empty());
        when(inventoryServiceClient.reserve(anyLong(), anyString(), anyLong()))
                .thenThrow(new ResourceAccessException("Connection refused"))
                .thenThrow(new HttpClientErrorException(HttpStatus.UNAUTHORIZED));

        assertThatThrownBy(() -> orderService.onBookingRequested(EVENT)).isInstanceOf(ResourceAccessException.class);
        assertThatThrownBy(() -> orderService.onBookingRequested(EVENT)).isInstanceOf(HttpClientErrorException.class);

        verifyNoInteractions(orderRepository, outboxEventRepository);
        verify(processedBookingRepository, never()).insert(anyString(), anyString(), any(), any());
    }

    @Test
    void unreadableOrIncompleteEvent_isInvalid() {
        assertThatThrownBy(() -> orderService.onBookingRequested("not json"))
                .isInstanceOf(InvalidBookingEventException.class);
        assertThatThrownBy(() -> orderService.onBookingRequested(
                "{\"bookingId\":\"" + BOOKING_ID + "\",\"customerId\":1,\"ticketCount\":2,\"totalPrice\":1}"))
                .isInstanceOf(InvalidBookingEventException.class)
                .hasMessageContaining("eventId");
        assertThatThrownBy(() -> orderService.onBookingRequested(
                "{\"bookingId\":\"" + BOOKING_ID + "\",\"customerId\":1,\"eventId\":1,\"ticketCount\":0,\"totalPrice\":1}"))
                .isInstanceOf(InvalidBookingEventException.class)
                .hasMessageContaining("ticketCount");

        verifyNoInteractions(inventoryServiceClient, orderRepository, outboxEventRepository);
    }

    @Test
    void tenTickets_areAllowed() {
        when(processedBookingRepository.findById(BOOKING_ID)).thenReturn(Optional.empty());
        when(inventoryServiceClient.reserve(1L, BOOKING_ID, 10L)).thenReturn(ReservationOutcome.RESERVED);

        orderService.onBookingRequested(eventWithTickets(10));

        verify(orderRepository).save(any());
        assertResult("CONFIRMED", null);
    }

    // booking-service checks this too, but a message can reach the topic without going through it
    @Test
    void moreThanTenTickets_isInvalidAndReservesNothing() {
        assertThatThrownBy(() -> orderService.onBookingRequested(eventWithTickets(11)))
                .isInstanceOf(InvalidBookingEventException.class)
                .hasMessageContaining("11 tickets").hasMessageContaining("at most 10");

        verifyNoInteractions(inventoryServiceClient, orderRepository, outboxEventRepository);
    }

    private static String eventWithTickets(int tickets) {
        return EVENT.replace("\"ticketCount\":2", "\"ticketCount\":" + tickets);
    }

    private void assertResult(String status, String reason) {
        ArgumentCaptor<OutboxEvent> outbox = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(outboxEventRepository).save(outbox.capture());
        assertThat(outbox.getValue().getTopic()).isEqualTo("booking-results");
        assertThat(outbox.getValue().getAggregateId()).isEqualTo(BOOKING_ID);
        JsonNode payload = jsonMapper.readTree(outbox.getValue().getPayload());
        assertThat(payload.get("bookingId").asString()).isEqualTo(BOOKING_ID);
        assertThat(payload.get("status").asString()).isEqualTo(status);
        if (reason == null) {
            assertThat(payload.get("reason").isNull()).isTrue();
        } else {
            assertThat(payload.get("reason").asString()).isEqualTo(reason);
        }
    }
}
