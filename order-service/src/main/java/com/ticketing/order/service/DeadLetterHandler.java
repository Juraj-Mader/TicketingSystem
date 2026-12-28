package com.ticketing.order.service;

import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.entity.RejectReason;
import com.ticketing.order.repository.ProcessedBookingRepository;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.TopicPartition;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.ConsumerRecordRecoverer;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

// Last stop for a booking-events message that can't be processed: it goes to booking-events.DLT for a
// person to look at, and if it still names a booking, that booking is rejected (INVALID_REQUEST) so it
// doesn't stay PENDING forever.
@Component
@Slf4j
public class DeadLetterHandler implements ConsumerRecordRecoverer {

    public static final String DEAD_LETTER_SUFFIX = ".DLT";

    private final DeadLetterPublishingRecoverer deadLetterPublisher;
    private final ProcessedBookingRepository processedBookingRepository;
    private final BookingResults bookingResults;
    private final TransactionTemplate transaction;
    private final JsonMapper jsonMapper;

    public DeadLetterHandler(KafkaTemplate<String, String> kafkaTemplate,
                             ProcessedBookingRepository processedBookingRepository, BookingResults bookingResults,
                             TransactionTemplate transaction, JsonMapper jsonMapper) {
        // Publishes to booking-events.DLT, same partition, with the failure in the record headers.
        // (Spring Kafka 4 would name it booking-events-dlt by default.)
        this.deadLetterPublisher = new DeadLetterPublishingRecoverer(kafkaTemplate,
                (record, failure) -> new TopicPartition(record.topic() + DEAD_LETTER_SUFFIX, record.partition()));
        this.processedBookingRepository = processedBookingRepository;
        this.bookingResults = bookingResults;
        this.transaction = transaction;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void accept(ConsumerRecord<?, ?> record, Exception failure) {
        deadLetterPublisher.accept(record, failure);
        log.error("Booking event at {}-{}@{} sent to the dead-letter topic: {}",
                record.topic(), record.partition(), record.offset(), failure.getMessage());
        readableBookingId(record.value()).ifPresent(this::rejectIfNotProcessed);
    }

    private void rejectIfNotProcessed(String bookingId) {
        try {
            transaction.execute(status -> {
                if (processedBookingRepository.existsById(bookingId)) {
                    return null;   // it already has an answer
                }
                processedBookingRepository.insert(bookingId, OrderOutcome.REJECTED.name(),
                        RejectReason.INVALID_REQUEST.name(), Instant.now().truncatedTo(ChronoUnit.MICROS));
                bookingResults.emit(bookingId, OrderOutcome.REJECTED, RejectReason.INVALID_REQUEST);
                return null;
            });
            log.warn("Booking {} rejected as INVALID_REQUEST", bookingId);
        } catch (DataIntegrityViolationException e) {
            log.info("Booking {} got an answer in the meantime", bookingId);
        }
    }

    private Optional<String> readableBookingId(Object value) {
        if (!(value instanceof String json)) {
            return Optional.empty();
        }
        try {
            JsonNode bookingId = jsonMapper.readTree(json).get("bookingId");
            if (bookingId != null && bookingId.isString() && OrderService.UUID.matcher(bookingId.asString()).matches()) {
                return Optional.of(bookingId.asString());
            }
        } catch (JacksonException e) {
            // not JSON at all: nothing to reject
        }
        return Optional.empty();
    }
}
