package com.ticketing.booking;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.Customer;
import com.ticketing.booking.outbox.OutboxEvent;
import com.ticketing.booking.outbox.OutboxEventRepository;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.repository.CustomerRepository;
import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.BookingPage;
import com.ticketing.booking.response.BookingResponse;
import com.ticketing.booking.response.EventInventoryResponse;
import com.ticketing.booking.service.BookingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

// A booking and its outbox row are saved together or not at all (real MySQL, booking's own migrations)
@SpringBootTest(properties = "outbox.relay.enabled=false")
@Testcontainers
class BookingRepositoryIntegrationTest {

    private static final String DEMO_USER = "8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13";
    private static final String OTHER_USER = "5c1d0e2a-9b8f-4a7c-8e6d-1f2a3b4c5d6e";

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Autowired
    private BookingService bookingService;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @MockitoSpyBean
    private OutboxEventRepository outboxEventRepository;

    @MockitoBean
    private InventoryServiceClient inventoryServiceClient;

    @BeforeEach
    void setUp() {
        outboxEventRepository.deleteAll();
        bookingRepository.deleteAll();
        if (customerRepository.findByKeycloakId(OTHER_USER).isEmpty()) {
            customerRepository.save(new Customer(2L, "Other Customer", "other@example.com", "Somewhere 1", OTHER_USER));
        }
        EventInventoryResponse event = new EventInventoryResponse();
        event.setEventId(1L);
        event.setCapacity(22000L);
        event.setTicketPrice(new BigDecimal("99.99"));
        when(inventoryServiceClient.getInventory(anyLong())).thenReturn(event);
    }

    @Test
    void createBooking_writesBookingAndOutboxTogether() {
        BookingResponse response = bookingService.createBooking(DEMO_USER, request(2));

        Booking saved = bookingRepository.findById(response.getBookingId()).orElseThrow();
        assertThat(saved.getStatus().name()).isEqualTo("PENDING");
        assertThat(saved.getTotalPrice()).isEqualByComparingTo("199.98");

        List<OutboxEvent> outbox = outboxEventRepository.findAll();
        assertThat(outbox).hasSize(1);
        assertThat(outbox.getFirst().getAggregateId()).isEqualTo(response.getBookingId());
        assertThat(outbox.getFirst().getPayload()).contains(response.getBookingId());
        assertThat(outbox.getFirst().getPublishedAt()).isNull();
    }

    @Test
    void createBooking_outboxFails_noBookingSaved() {
        doThrow(new IllegalStateException("outbox write failed")).when(outboxEventRepository).save(any());

        assertThatThrownBy(() -> bookingService.createBooking(DEMO_USER, request(2)))
                .hasMessageContaining("outbox write failed");

        assertThat(bookingRepository.count()).isZero();
    }

    @Test
    void listBookings_newestFirst_onlyOwn() throws Exception {
        String first = bookingService.createBooking(DEMO_USER, request(1)).getBookingId();
        Thread.sleep(5);   // created_at keeps microseconds; make the order unambiguous
        String second = bookingService.createBooking(DEMO_USER, request(2)).getBookingId();
        String others = bookingService.createBooking(OTHER_USER, request(3)).getBookingId();

        BookingPage page = bookingService.listBookings(DEMO_USER, 0, 20);

        assertThat(page.getItems()).extracting(BookingResponse::getBookingId).containsExactly(second, first);
        assertThat(page.getTotalItems()).isEqualTo(2);
        assertThat(bookingService.getBooking(OTHER_USER, others).getBookingId()).isEqualTo(others);
    }

    private static BookingRequest request(long tickets) {
        return BookingRequest.builder().eventId(1L).ticketCount(tickets).build();
    }
}
