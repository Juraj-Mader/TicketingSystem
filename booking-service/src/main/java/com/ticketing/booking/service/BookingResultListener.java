package com.ticketing.booking.service;

import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.event.BookingResult;
import com.ticketing.booking.repository.BookingRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

// Finishes PENDING and CANCELLING bookings with order-service's answer. Idempotent: CONFIRMED and REJECTED only
// change a PENDING booking, CANCELLED only a CANCELLING one, so a repeated or late result is ignored.
@Component
@Slf4j
public class BookingResultListener {

    private final BookingRepository bookingRepository;
    private final JsonMapper jsonMapper;

    public BookingResultListener(BookingRepository bookingRepository, JsonMapper jsonMapper) {
        this.bookingRepository = bookingRepository;
        this.jsonMapper = jsonMapper;
    }

    @KafkaListener(topics = "booking-results", groupId = "booking-service")
    public void onResult(String payload) {
        BookingResult result;
        try {
            result = jsonMapper.readValue(payload, BookingResult.class);
        } catch (JacksonException e) {
            log.error("Unreadable booking result skipped: {}", e.getOriginalMessage());
            return;
        }
        if (result.bookingId() == null || result.status() == null || result.status() == BookingStatus.PENDING
                || result.status() == BookingStatus.CANCELLING) {
            log.error("Booking result without a booking id or a final status skipped: {}", payload);
            return;
        }
        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
        int updated = result.status() == BookingStatus.CANCELLED
                ? bookingRepository.finishCancelling(result.bookingId(), now)
                : bookingRepository.finishPending(result.bookingId(), result.status(), result.reason(), now);
        if (updated == 1) {
            log.info("Booking {} is {}{}", result.bookingId(), result.status(),
                    result.reason() == null ? "" : " (" + result.reason() + ")");
        } else {
            log.info("Result for booking {} ignored: unknown or already final", result.bookingId());
        }
    }
}
