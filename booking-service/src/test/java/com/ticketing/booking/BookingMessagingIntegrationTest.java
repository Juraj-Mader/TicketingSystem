package com.ticketing.booking;

import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.RejectReason;
import com.ticketing.booking.outbox.OutboxEvent;
import com.ticketing.booking.outbox.OutboxEventRepository;
import com.ticketing.booking.outbox.OutboxRelay;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.service.BookingResultListener;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.ConsumerRecords;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.kafka.core.KafkaTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.mysql.MySQLContainer;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

// The outbox relay publishes to a real Kafka, and results from order-service finish PENDING bookings
@SpringBootTest(properties = "outbox.relay.enabled=false")   // the tests call the relay themselves
@Testcontainers
class BookingMessagingIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Container
    @ServiceConnection
    static ConfluentKafkaContainer kafka = new ConfluentKafkaContainer("confluentinc/cp-kafka:7.5.0");

    @Autowired
    private OutboxRelay outboxRelay;

    @Autowired
    private OutboxEventRepository outboxEventRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private BookingResultListener bookingResultListener;

    @Autowired
    private KafkaTemplate<String, String> kafkaTemplate;

    @BeforeEach
    void cleanUp() {
        outboxEventRepository.deleteAll();
        bookingRepository.deleteAll();
    }

    // ---- outbox relay

    @Test
    void publishBatch_sendsToTopicWithBookingIdKey_andMarksPublished() {
        String topic = "relay-test-" + UUID.randomUUID();
        OutboxEvent row = outboxEventRepository.save(outbox(topic, "booking-1", "{\"bookingId\":\"booking-1\"}", null));

        int published = outboxRelay.publishBatch();

        assertThat(published).isEqualTo(1);
        List<ConsumerRecord<String, String>> received = readAll(topic, 1);
        assertThat(received).hasSize(1);
        assertThat(received.getFirst().key()).isEqualTo("booking-1");
        assertThat(received.getFirst().value()).isEqualTo("{\"bookingId\":\"booking-1\"}");
        assertThat(outboxEventRepository.findById(row.getId()).orElseThrow().getPublishedAt()).isNotNull();
    }

    @Test
    void publishBatch_skipsPublished() {
        outboxEventRepository.save(outbox("relay-test-skip", "booking-2", "{}", Instant.now()));

        assertThat(outboxRelay.publishBatch()).isZero();
    }

    @Test
    void deleteOldPublished_removesOnlyOldPublishedRows() {
        Instant eightDaysAgo = Instant.now().minus(8, ChronoUnit.DAYS);
        OutboxEvent oldPublished = outboxEventRepository.save(outbox("t", "a", "{}", eightDaysAgo));
        OutboxEvent recentPublished = outboxEventRepository.save(outbox("t", "b", "{}", Instant.now().minus(1, ChronoUnit.DAYS)));
        OutboxEvent oldUnpublished = outboxEventRepository.save(outbox("t", "c", "{}", null));
        oldUnpublished.setCreatedAt(eightDaysAgo);
        outboxEventRepository.save(oldUnpublished);

        int deleted = outboxRelay.deleteOldPublished();

        assertThat(deleted).isEqualTo(1);
        assertThat(outboxEventRepository.findById(oldPublished.getId())).isEmpty();
        assertThat(outboxEventRepository.findById(recentPublished.getId())).isPresent();
        assertThat(outboxEventRepository.findById(oldUnpublished.getId())).isPresent();
    }

    // ---- results from order-service

    @Test
    void confirmedResult_onTheTopic_confirmsPendingBooking() {
        Booking booking = bookingRepository.save(pendingBooking());

        kafkaTemplate.send("booking-results", booking.getId(),
                "{\"bookingId\":\"" + booking.getId() + "\",\"status\":\"CONFIRMED\",\"reason\":null}");

        await().atMost(Duration.ofSeconds(30)).untilAsserted(() ->
                assertThat(bookingRepository.findById(booking.getId()).orElseThrow().getStatus())
                        .isEqualTo(BookingStatus.CONFIRMED));
    }

    @Test
    void rejectedResult_storesReason() {
        Booking booking = bookingRepository.save(pendingBooking());

        bookingResultListener.onResult(result(booking.getId(), "REJECTED", "SOLD_OUT"));

        Booking stored = bookingRepository.findById(booking.getId()).orElseThrow();
        assertThat(stored.getStatus()).isEqualTo(BookingStatus.REJECTED);
        assertThat(stored.getReason()).isEqualTo(RejectReason.SOLD_OUT);
        assertThat(stored.getUpdatedAt()).isAfter(stored.getCreatedAt());
    }

    // Only PENDING changes: a repeated or late result can't flip a final booking
    @Test
    void repeatedOrLateResult_isIgnored() {
        Booking booking = bookingRepository.save(pendingBooking());

        bookingResultListener.onResult(result(booking.getId(), "CONFIRMED", null));
        bookingResultListener.onResult(result(booking.getId(), "REJECTED", "SOLD_OUT"));

        Booking stored = bookingRepository.findById(booking.getId()).orElseThrow();
        assertThat(stored.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertThat(stored.getReason()).isNull();
    }

    @Test
    void resultForUnknownBooking_orUnreadable_isIgnored() {
        bookingResultListener.onResult(result(UUID.randomUUID().toString(), "CONFIRMED", null));
        bookingResultListener.onResult("not json");
        bookingResultListener.onResult("{\"bookingId\":\"x\",\"status\":\"PENDING\"}");

        assertThat(bookingRepository.count()).isZero();
    }

    // ---- helpers

    private static OutboxEvent outbox(String topic, String key, String payload, Instant publishedAt) {
        return OutboxEvent.builder().aggregateId(key).type("BookingRequested").topic(topic).payload(payload)
                .createdAt(Instant.now().truncatedTo(ChronoUnit.MICROS)).publishedAt(publishedAt).build();
    }

    private static Booking pendingBooking() {
        Instant created = Instant.now().minusSeconds(5).truncatedTo(ChronoUnit.MICROS);
        return Booking.builder().id(UUID.randomUUID().toString()).customerId(1L).eventId(1L).ticketCount(2L)
                .totalPrice(new BigDecimal("199.98")).status(BookingStatus.PENDING)
                .createdAt(created).updatedAt(created).build();
    }

    private static String result(String bookingId, String status, String reason) {
        return "{\"bookingId\":\"" + bookingId + "\",\"status\":\"" + status + "\",\"reason\":"
                + (reason == null ? "null" : "\"" + reason + "\"") + "}";
    }

    private static List<ConsumerRecord<String, String>> readAll(String topic, int expected) {
        Map<String, Object> config = Map.of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, kafka.getBootstrapServers(),
                ConsumerConfig.GROUP_ID_CONFIG, "test-" + UUID.randomUUID(),
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        List<ConsumerRecord<String, String>> records = new ArrayList<>();
        try (KafkaConsumer<String, String> consumer =
                     new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(topic));
            long deadline = System.currentTimeMillis() + 30_000;
            while (records.size() < expected && System.currentTimeMillis() < deadline) {
                ConsumerRecords<String, String> batch = consumer.poll(Duration.ofMillis(500));
                batch.forEach(records::add);
            }
        }
        return records;
    }
}
