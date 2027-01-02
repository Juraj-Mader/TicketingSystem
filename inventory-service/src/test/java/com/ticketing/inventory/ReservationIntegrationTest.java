package com.ticketing.inventory;

import com.ticketing.inventory.entity.Event;
import com.ticketing.inventory.exception.NotEnoughTicketsException;
import com.ticketing.inventory.exception.ResourceNotFoundException;
import com.ticketing.inventory.repository.EventRepository;
import com.ticketing.inventory.repository.ReservationRepository;
import com.ticketing.inventory.service.ReservationService;
import com.ticketing.inventory.service.ReservationService.ReservationResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Reservations are keyed by booking id, so a retried or redelivered booking never takes tickets twice
@SpringBootTest
@Testcontainers
class ReservationIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private EventRepository eventRepository;

    @BeforeEach
    void resetData() {
        reservationRepository.deleteAll();
        setLeftCapacity(22000L);
    }

    @Test
    void reserve_new_decrementsOnceAndReturnsCreated() {
        String bookingId = newBookingId();

        ReservationResult result = reservationService.reserve(1L, bookingId, 2L);

        assertThat(result.created()).isTrue();
        assertThat(result.reservation().bookingId()).isEqualTo(bookingId);
        assertThat(result.reservation().eventId()).isEqualTo(1L);
        assertThat(result.reservation().tickets()).isEqualTo(2L);
        assertThat(result.reservation().createdAt()).isNotNull();
        assertThat(leftCapacity()).isEqualTo(21998L);
    }

    @Test
    void reserve_sameBookingTwice_decrementsOnce() {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 2L);

        ReservationResult again = reservationService.reserve(1L, bookingId, 2L);

        assertThat(again.created()).isFalse();
        assertThat(again.reservation().tickets()).isEqualTo(2L);
        assertThat(leftCapacity()).isEqualTo(21998L);
        assertThat(reservationRepository.count()).isEqualTo(1);
    }

    @Test
    void reserve_notEnoughTickets_throwsAndKeepsCapacity() {
        assertThatThrownBy(() -> reservationService.reserve(1L, newBookingId(), 22001L))
                .isInstanceOf(NotEnoughTicketsException.class);

        assertThat(leftCapacity()).isEqualTo(22000L);
        assertThat(reservationRepository.count()).isZero();
    }

    @Test
    void reserve_unknownEvent_throwsNotFound() {
        assertThatThrownBy(() -> reservationService.reserve(999L, newBookingId(), 1L))
                .isInstanceOf(ResourceNotFoundException.class);

        assertThat(reservationRepository.count()).isZero();
    }

    // Two deliveries of one booking at the same moment: the loser of the race gets the winner's reservation
    @Test
    void reserve_sameBookingInParallel_decrementsOnce() throws Exception {
        String bookingId = newBookingId();

        List<ReservationResult> results = runInParallel(10, () -> reservationService.reserve(1L, bookingId, 3L));

        assertThat(results).hasSize(10);
        assertThat(results).filteredOn(ReservationResult::created).hasSize(1);
        assertThat(results).allSatisfy(result -> assertThat(result.reservation().bookingId()).isEqualTo(bookingId));
        assertThat(leftCapacity()).isEqualTo(21997L);
        assertThat(reservationRepository.count()).isEqualTo(1);
    }

    // The same race when the booking takes the last tickets: the losers must still see the winner's
    // reservation, not "sold out" (order-service would reject a booking whose tickets were taken)
    @Test
    void reserve_sameBookingInParallel_lastTickets_allGetTheReservation() throws Exception {
        setLeftCapacity(3L);
        String bookingId = newBookingId();

        List<ReservationResult> results = runInParallel(10, () -> reservationService.reserve(1L, bookingId, 3L));

        assertThat(results).hasSize(10);
        assertThat(results).filteredOn(ReservationResult::created).hasSize(1);
        assertThat(results).allSatisfy(result -> assertThat(result.reservation().bookingId()).isEqualTo(bookingId));
        assertThat(leftCapacity()).isZero();
    }

    @Test
    void reserve_thirtyBookingsInParallel_neverOversell() throws Exception {
        setLeftCapacity(20L);
        AtomicInteger soldOut = new AtomicInteger();

        List<ReservationResult> results = runInParallel(30, () -> {
            try {
                return reservationService.reserve(1L, newBookingId(), 1L);
            } catch (NotEnoughTicketsException e) {
                soldOut.incrementAndGet();
                return null;
            }
        });

        assertThat(results).filteredOn(result -> result != null && result.created()).hasSize(20);
        assertThat(soldOut.get()).isEqualTo(10);
        assertThat(leftCapacity()).isZero();
        assertThat(reservationRepository.count()).isEqualTo(20);
    }

    // ---- giving tickets back

    @Test
    void release_returnsTheTicketsOnce() {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 3L);

        reservationService.release(1L, bookingId);
        reservationService.release(1L, bookingId);

        assertThat(leftCapacity()).isEqualTo(22000L);
        assertThat(reservationRepository.findById(bookingId).orElseThrow().getReleasedAt()).isNotNull();
    }

    @Test
    void release_sameBookingInParallel_returnsTheTicketsOnce() throws Exception {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 3L);

        runInParallel(10, () -> {
            reservationService.release(1L, bookingId);
            return true;
        });

        assertThat(leftCapacity()).isEqualTo(22000L);
    }

    // A late copy of the booking message arrives after the cancellation: no tickets are taken again
    @Test
    void reserve_afterRelease_takesNothing() {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 3L);
        reservationService.release(1L, bookingId);

        assertThat(reservationService.reserve(1L, bookingId, 3L).created()).isFalse();
        assertThat(leftCapacity()).isEqualTo(22000L);
    }

    @Test
    void release_unknownBookingOrOtherEvent_throwsNotFoundAndReturnsNothing() {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 3L);

        assertThatThrownBy(() -> reservationService.release(1L, newBookingId())).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> reservationService.release(2L, bookingId)).isInstanceOf(ResourceNotFoundException.class);

        assertThat(leftCapacity()).isEqualTo(21997L);
    }

    // If the seats can't be returned, the reservation must not stay marked as released
    @Test
    void release_aboveTheTotal_changesNothing() {
        String bookingId = newBookingId();
        reservationService.reserve(1L, bookingId, 3L);
        setLeftCapacity(eventRepository.findById(1L).orElseThrow().getTotalCapacity());

        assertThatThrownBy(() -> reservationService.release(1L, bookingId)).isInstanceOf(IllegalStateException.class);

        assertThat(reservationRepository.findById(bookingId).orElseThrow().getReleasedAt()).isNull();
    }

    // Starts every call at the same moment and returns what they returned (an exception fails the test)
    private static <T> List<T> runInParallel(int calls, Callable<T> call) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(calls);
        CountDownLatch startSignal = new CountDownLatch(1);
        List<Future<T>> futures = new ArrayList<>();
        for (int i = 0; i < calls; i++) {
            futures.add(executor.submit(() -> {
                startSignal.await();
                return call.call();
            }));
        }
        startSignal.countDown();
        List<T> results = new ArrayList<>();
        for (Future<T> future : futures) {
            results.add(future.get(30, TimeUnit.SECONDS));
        }
        executor.shutdown();
        return results;
    }

    private void setLeftCapacity(long left) {
        Event event = eventRepository.findById(1L).orElseThrow();
        event.setLeftCapacity(left);
        eventRepository.save(event);
    }

    private long leftCapacity() {
        return eventRepository.findById(1L).orElseThrow().getLeftCapacity();
    }

    private static String newBookingId() {
        return UUID.randomUUID().toString();
    }
}
