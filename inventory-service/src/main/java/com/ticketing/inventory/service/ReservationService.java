package com.ticketing.inventory.service;

import com.ticketing.inventory.exception.ErrorCode;
import com.ticketing.inventory.exception.NotEnoughTicketsException;
import com.ticketing.inventory.exception.ResourceNotFoundException;
import com.ticketing.inventory.repository.EventRepository;
import com.ticketing.inventory.repository.ReservationRepository;
import com.ticketing.inventory.response.ReservationResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

// Takes tickets for a booking, and gives them back, exactly once, however often order-service asks
@Service
@Slf4j
public class ReservationService {

    private final EventRepository eventRepository;
    private final ReservationRepository reservationRepository;
    private final TransactionTemplate transaction;

    public ReservationService(EventRepository eventRepository, ReservationRepository reservationRepository,
                              TransactionTemplate transaction) {
        this.eventRepository = eventRepository;
        this.reservationRepository = reservationRepository;
        this.transaction = transaction;
    }

    public record ReservationResult(ReservationResponse reservation, boolean created) {
    }

    public ReservationResult reserve(Long eventId, String bookingId, Long tickets) {
        try {
            return transaction.execute(status -> reserveOnce(eventId, bookingId, tickets));
        } catch (DataIntegrityViolationException e) {
            // Another call for the same booking won the race and committed first; this one rolled back
            // (its decrement too), so answer with the reservation that was stored
            return existing(bookingId).orElseThrow(() -> e);
        } catch (NotEnoughTicketsException e) {
            // The same race when that booking took the last tickets: this call waited for the event row,
            // found the tickets gone and never reached the insert. Read again outside the transaction
            // (its snapshot was taken before the winner committed): if the booking has its tickets,
            // that is the answer, not "sold out".
            return existing(bookingId).orElseThrow(() -> e);
        }
    }

    // Gives the tickets of a cancelled booking back. Asking again changes nothing.
    public void release(Long eventId, String bookingId) {
        transaction.executeWithoutResult(status -> {
            Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
            if (reservationRepository.markReleased(bookingId, eventId, now) == 0) {
                if (!reservationRepository.existsByBookingIdAndEventId(bookingId, eventId)) {
                    throw new ResourceNotFoundException(ErrorCode.RESERVATION_NOT_FOUND,
                            "No reservation for booking " + bookingId + " and event " + eventId);
                }
                log.info("Booking {} already gave its tickets back, nothing returned again", bookingId);
                return;
            }
            Long tickets = reservationRepository.findById(bookingId).orElseThrow().getTickets();
            if (eventRepository.increaseCapacity(eventId, tickets) == 0) {
                // Can't happen while every sold ticket has a reservation; the exception also undoes the mark
                throw new IllegalStateException("Returning " + tickets + " tickets would exceed the total of event " + eventId);
            }
            log.info("Returned {} tickets of event {} from booking {}", tickets, eventId, bookingId);
        });
    }

    private ReservationResult reserveOnce(Long eventId, String bookingId, Long tickets) {
        Optional<ReservationResult> earlier = existing(bookingId);
        if (earlier.isPresent()) {
            log.info("Booking {} already has its tickets, nothing taken again", bookingId);
            return earlier.get();
        }
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: " + eventId);
        }
        // Same atomic UPDATE as before: only succeeds while enough tickets are left
        if (eventRepository.decreaseCapacity(eventId, tickets) == 0) {
            throw new NotEnoughTicketsException(
                    "Not enough tickets for event " + eventId + ": requested " + tickets);
        }
        Instant createdAt = Instant.now().truncatedTo(ChronoUnit.MICROS);   // what DATETIME(6) keeps
        reservationRepository.insert(bookingId, eventId, tickets, createdAt);
        log.info("Reserved {} tickets of event {} for booking {}", tickets, eventId, bookingId);
        return new ReservationResult(new ReservationResponse(bookingId, eventId, tickets, createdAt), true);
    }

    private Optional<ReservationResult> existing(String bookingId) {
        return reservationRepository.findById(bookingId)
                .map(reservation -> new ReservationResult(ReservationResponse.from(reservation), false));
    }
}
