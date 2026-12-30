package com.ticketing.inventory;

import com.ticketing.inventory.entity.Event;
import com.ticketing.inventory.entity.EventCategory;
import com.ticketing.inventory.exception.CapacityConflictException;
import com.ticketing.inventory.repository.EventRepository;
import com.ticketing.inventory.repository.VenueRepository;
import com.ticketing.inventory.service.InventoryService;
import com.ticketing.inventory.service.ReservationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.util.ArrayList;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Testcontainers
class InventoryIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private VenueRepository venueRepository;

    @BeforeEach
    void resetData() {
        setLeftCapacity(22000L);
    }

    @Test
    void flywayMigrations_loadSampleData() {
        Event event = eventRepository.findById(1L).orElseThrow();

        assertThat(event.getName()).isEqualTo("Northbound Echoes");
        assertThat(event.getCategory()).isEqualTo(EventCategory.CONCERT);
        assertThat(event.getStartsAt()).isEqualTo(LocalDateTime.of(2027, 6, 12, 19, 30));
        assertThat(event.getVenue().getName()).isEqualTo("Tehelné pole");
        assertThat(event.getVenue().getCity()).isEqualTo("Bratislava");
        assertThat(event.getVenue().getCountry()).isEqualTo("SK");
    }

    @Test
    void catalogue_has12EventsWithinVenueCapacity() {
        List<Event> events = eventRepository.findAll();

        assertThat(events).hasSize(12);
        assertThat(venueRepository.count()).isEqualTo(11);
        assertThat(events).allSatisfy(event ->
                assertThat(event.getTotalCapacity()).isLessThanOrEqualTo(event.getVenue().getTotalCapacity()));
    }

    // 100 tickets are sold: they stay sold, only the tickets left change
    @Test
    void updateEventCapacity_keepsSoldTickets_andRepeatingItChangesNothing() {
        setLeftCapacity(21900L);

        inventoryService.updateEventCapacity(1L, 21000L);
        assertCapacity(21000L, 20900L);
        inventoryService.updateEventCapacity(1L, 21000L);
        assertCapacity(21000L, 20900L);
        inventoryService.updateEventCapacity(1L, 22500L);
        assertCapacity(22500L, 22400L);
    }

    @Test
    void updateEventCapacity_canStopAtSoldTickets_butNotBelow() {
        setLeftCapacity(21900L);

        assertThatThrownBy(() -> inventoryService.updateEventCapacity(1L, 99L))
                .isInstanceOf(CapacityConflictException.class);
        assertCapacity(22000L, 21900L);
        inventoryService.updateEventCapacity(1L, 100L);
        assertCapacity(100L, 0L);
    }

    @Test
    void updateEventCapacity_moreThanVenue_isRejected() {
        assertThatThrownBy(() -> inventoryService.updateEventCapacity(1L, 22501L))
                .isInstanceOf(CapacityConflictException.class);
        assertCapacity(22000L, 22000L);
    }

    @Test
    void updateVenueCapacity_smallerThanEvent_isRejectedByRealQuery() {
        assertThatThrownBy(() -> inventoryService.updateVenueCapacity(1L, 100L))
                .isInstanceOf(CapacityConflictException.class);

        assertThat(venueRepository.findById(1L).orElseThrow().getTotalCapacity()).isEqualTo(22500L);
    }

    // Bookings made while the capacity changes back and forth: none is lost, none is counted twice
    @Test
    void updateEventCapacity_whileTicketsAreSold_losesNoBooking() throws Exception {
        int bookings = 30;
        ExecutorService executor = Executors.newFixedThreadPool(10);
        CountDownLatch startSignal = new CountDownLatch(1);
        List<Future<?>> results = new ArrayList<>();
        for (int i = 0; i < bookings; i++) {
            long total = i % 2 == 0 ? 21000L : 22500L;
            results.add(executor.submit(() -> {
                startSignal.await();
                return reservationService.reserve(1L, UUID.randomUUID().toString(), 2L);
            }));
            results.add(executor.submit(() -> {
                startSignal.await();
                inventoryService.updateEventCapacity(1L, total);
                return null;
            }));
        }

        startSignal.countDown();
        for (Future<?> result : results) {
            result.get(30, TimeUnit.SECONDS);
        }
        executor.shutdown();

        inventoryService.updateEventCapacity(1L, 22000L);
        assertCapacity(22000L, 22000L - 2L * bookings);
    }

    private void setLeftCapacity(long left) {
        Event event = eventRepository.findById(1L).orElseThrow();
        event.setTotalCapacity(22000L);
        event.setLeftCapacity(left);
        eventRepository.save(event);
    }

    private void assertCapacity(long total, long left) {
        Event event = eventRepository.findById(1L).orElseThrow();
        assertThat(event.getTotalCapacity()).isEqualTo(total);
        assertThat(event.getLeftCapacity()).isEqualTo(left);
    }
}
