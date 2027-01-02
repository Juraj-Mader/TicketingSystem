package com.ticketing.order.outbox;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.TimeUnit;

// Publishes saved outbox rows to Kafka (the same code as booking-service: the services share no library).
// At-least-once: a crash after sending but before marking sends the
// row again later, so consumers are idempotent (booking-service only moves PENDING to a final status).
@Component
@Slf4j
public class OutboxRelay {

    private static final long SEND_TIMEOUT_SECONDS = 10;
    private static final long KEEP_PUBLISHED_DAYS = 7;

    private final OutboxEventRepository repository;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final OutboxTrace outboxTrace;
    private final TransactionTemplate transaction;
    private final int batchSize;

    public OutboxRelay(OutboxEventRepository repository, KafkaTemplate<String, String> kafkaTemplate,
                       OutboxTrace outboxTrace, TransactionTemplate transaction,
                       @Value("${outbox.relay.batch-size:100}") int batchSize) {
        this.repository = repository;
        this.kafkaTemplate = kafkaTemplate;
        this.outboxTrace = outboxTrace;
        // READ COMMITTED: the locking read below then locks only the rows it found, not the gap after them,
        // so new outbox rows (new bookings) never wait for a slow send while Kafka is down
        this.transaction = new TransactionTemplate(transaction.getTransactionManager());
        this.transaction.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        this.batchSize = batchSize;
    }

    // Sends the oldest unpublished rows and marks each one after Kafka acknowledged it.
    // SKIP LOCKED lets several order instances run this at once without sending a row twice.
    public int publishBatch() {
        Integer published = transaction.execute(status -> {
            List<OutboxEvent> batch = repository.lockUnpublished(batchSize);
            int sent = 0;
            for (OutboxEvent event : batch) {
                try {
                    outboxTrace.resume(event.getTraceparent(), () ->
                            kafkaTemplate.send(event.getTopic(), event.getAggregateId(), event.getPayload())
                                    .get(SEND_TIMEOUT_SECONDS, TimeUnit.SECONDS));
                } catch (Exception e) {
                    // Keep what was sent so far; the rest is tried again on the next run
                    log.warn("Outbox row {} not published yet: {}", event.getId(), e.getMessage());
                    if (e instanceof InterruptedException) {
                        Thread.currentThread().interrupt();
                    }
                    break;
                }
                event.setPublishedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));
                sent++;
            }
            return sent;
        });
        if (published != null && published > 0) {
            log.debug("Published {} outbox rows", published);
        }
        return published == null ? 0 : published;
    }

    public int deleteOldPublished() {
        Instant before = Instant.now().minus(KEEP_PUBLISHED_DAYS, ChronoUnit.DAYS);
        Integer deleted = transaction.execute(status -> repository.deletePublishedBefore(before));
        return deleted == null ? 0 : deleted;
    }
}
