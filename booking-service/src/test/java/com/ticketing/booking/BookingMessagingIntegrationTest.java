package com.ticketing.booking;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.RejectReason;
import com.ticketing.booking.outbox.OutboxEvent;
import com.ticketing.booking.outbox.OutboxEventRepository;
import com.ticketing.booking.outbox.OutboxRelay;
import com.ticketing.booking.repository.BookingRepository;
import com.ticketing.booking.repository.CustomerRepository;
import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.EventInventoryResponse;
import com.ticketing.booking.service.BookingResultListener;
import com.ticketing.booking.service.BookingService;
import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.ConsumerRecords;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.KafkaException;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.CannotCreateTransactionException;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.mysql.MySQLContainer;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.when;

// The outbox relay publishes to a real Kafka, and results from order-service finish PENDING bookings
// The relay is called by the tests themselves; retry pauses are short so an outage test runs quickly
@SpringBootTest(properties = {"outbox.relay.enabled=false",
        "booking.results.retry.first-pause=10ms", "booking.results.retry.longest-pause=50ms"})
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

    @MockitoSpyBean
    private BookingRepository bookingRepository;

    @Autowired
    private BookingResultListener bookingResultListener;

    // Boot registers the template as KafkaTemplate<?, ?>; the typed field below gets the same (spied) bean
    @MockitoSpyBean
    private KafkaTemplate<?, ?> spiedKafkaTemplate;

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

    // Kafka is down while the relay sends: new bookings must still be saved at once, not wait for the
    // relay (its send can hang for seconds) or fail on a lock wait timeout
    @Test
    void kafkaDownDuringSend_newOutboxRowsAreNotBlocked() throws Exception {
        outboxEventRepository.save(outbox("kafka-down-test", "booking-a", "{}", null));
        CountDownLatch sending = new CountDownLatch(1);
        CountDownLatch kafkaBack = new CountDownLatch(1);
        doAnswer(call -> {
            sending.countDown();
            kafkaBack.await(20, TimeUnit.SECONDS);
            return CompletableFuture.failedFuture(new KafkaException("Kafka unreachable"));
        }).when(kafkaTemplate).send(eq("kafka-down-test"), anyString(), anyString());
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> relay = executor.submit(() -> outboxRelay.publishBatch());
            assertThat(sending.await(10, TimeUnit.SECONDS)).isTrue();

            Future<OutboxEvent> newBooking = executor.submit(() ->
                    outboxEventRepository.save(outbox("booking-events", "booking-b", "{}", null)));

            assertThat(newBooking.get(3, TimeUnit.SECONDS).getId()).isNotNull();
            kafkaBack.countDown();
            assertThat(relay.get(30, TimeUnit.SECONDS)).isZero();
        } finally {
            kafkaBack.countDown();
            executor.shutdownNow();
        }
    }

    // ---- tracing

    @Autowired
    private Tracer tracer;

    // Two bookings published in one run: each message stays in the trace of the request that made it
    @Test
    void publishBatch_continuesEachBookingsOwnTrace() {
        String topic = "relay-trace-" + UUID.randomUUID();
        String firstTrace = "4bf92f3577b34da6a3ce929d0e0e4736";
        String secondTrace = "0af7651916cd43dd8448eb211c80319c";
        outboxEventRepository.save(tracedOutbox(topic, "booking-1", "00-" + firstTrace + "-00f067aa0ba902b7-01"));
        outboxEventRepository.save(tracedOutbox(topic, "booking-2", "00-" + secondTrace + "-b7ad6b7169203331-01"));
        outboxEventRepository.save(outbox(topic, "booking-3", "{}", null));   // saved before the column existed

        assertThat(outboxRelay.publishBatch()).isEqualTo(3);

        Map<String, String> traces = new HashMap<>();
        readAll(topic, 3).forEach(message -> traces.put(message.key(), traceId(message)));
        assertThat(traces).containsEntry("booking-1", firstTrace).containsEntry("booking-2", secondTrace);
        assertThat(traces.get("booking-3")).isNotIn(firstTrace, secondTrace);
    }

    @Test
    void createBooking_savesTheRequestsTraceOnTheOutboxRow() {
        EventInventoryResponse event = new EventInventoryResponse();
        event.setCapacity(100L);
        event.setTicketPrice(new BigDecimal("99.99"));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(event);
        String keycloakId = customerRepository.findById(1L).orElseThrow().getKeycloakId();
        BookingRequest request = new BookingRequest();
        request.setEventId(1L);
        request.setTicketCount(2L);

        Span span = tracer.nextSpan().name("test request").start();
        try (Tracer.SpanInScope scope = tracer.withSpan(span)) {
            bookingService.createBooking(keycloakId, request);
        } finally {
            span.end();
        }

        assertThat(outboxEventRepository.findAll()).singleElement().satisfies(row ->
                assertThat(row.getTraceparent()).startsWith("00-" + span.context().traceId() + "-" + span.context().spanId()));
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

    // The booking database is unreachable for a while (12 failed attempts, more than Spring Kafka's default
    // of 10 quick ones): the result must wait and be applied once the database is back, not be skipped
    @Test
    void resultDuringDatabaseOutage_isRetriedUntilApplied() {
        Booking booking = bookingRepository.save(pendingBooking());
        AtomicInteger failures = new AtomicInteger();
        doAnswer(call -> {
            if (failures.incrementAndGet() <= 12) {
                throw new CannotCreateTransactionException("Could not open JPA EntityManager for transaction");
            }
            // A Spring Data repository is an interface: Spring's spy passes calls on to the real one
            return mockingDetails(bookingRepository).getMockCreationSettings().getDefaultAnswer().answer(call);
        }).when(bookingRepository).finishPending(any(), any(), any(), any());

        kafkaTemplate.send("booking-results", booking.getId(),
                "{\"bookingId\":\"" + booking.getId() + "\",\"status\":\"CONFIRMED\",\"reason\":null}");

        await().atMost(Duration.ofSeconds(30)).untilAsserted(() ->
                assertThat(bookingRepository.findById(booking.getId()).orElseThrow().getStatus())
                        .isEqualTo(BookingStatus.CONFIRMED));
        assertThat(failures.get()).isGreaterThan(12);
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

    // ---- cancelling

    @Autowired
    private BookingService bookingService;

    @Autowired
    private CustomerRepository customerRepository;

    @MockitoBean
    private InventoryServiceClient inventoryServiceClient;

    // The whole way on a real database: one message however often it is asked, then CANCELLED
    @Test
    void cancelling_writesOneMessage_andTheResultFinishesIt() {
        Booking booking = bookingRepository.save(booking(BookingStatus.CONFIRMED));
        String keycloakId = customerRepository.findById(1L).orElseThrow().getKeycloakId();
        EventInventoryResponse event = new EventInventoryResponse();
        event.setStartsAt(LocalDateTime.now().plusYears(1));
        when(inventoryServiceClient.getInventory(1L)).thenReturn(event);

        assertThat(bookingService.cancelBooking(keycloakId, booking.getId()).getStatus()).isEqualTo(BookingStatus.CANCELLING);
        assertThat(bookingService.cancelBooking(keycloakId, booking.getId()).getStatus()).isEqualTo(BookingStatus.CANCELLING);

        assertThat(outboxEventRepository.findAll()).singleElement().satisfies(row -> {
            assertThat(row.getTopic()).isEqualTo("booking-cancellations");
            assertThat(row.getAggregateId()).isEqualTo(booking.getId());
        });
        // A late copy of the first answer must not bring the ticket back
        bookingResultListener.onResult(result(booking.getId(), "CONFIRMED", null));
        assertThat(statusOf(booking)).isEqualTo(BookingStatus.CANCELLING);

        bookingResultListener.onResult(result(booking.getId(), "CANCELLED", null));
        assertThat(statusOf(booking)).isEqualTo(BookingStatus.CANCELLED);
    }

    // CANCELLED answers only a booking that is being cancelled
    @Test
    void cancelledResult_forOtherBookings_isIgnored() {
        Booking pending = bookingRepository.save(pendingBooking());
        Booking confirmed = bookingRepository.save(booking(BookingStatus.CONFIRMED));

        bookingResultListener.onResult(result(pending.getId(), "CANCELLED", null));
        bookingResultListener.onResult(result(confirmed.getId(), "CANCELLED", null));
        bookingResultListener.onResult(result(pending.getId(), "CANCELLING", null));

        assertThat(statusOf(pending)).isEqualTo(BookingStatus.PENDING);
        assertThat(statusOf(confirmed)).isEqualTo(BookingStatus.CONFIRMED);
    }

    private BookingStatus statusOf(Booking booking) {
        return bookingRepository.findById(booking.getId()).orElseThrow().getStatus();
    }

    private static Booking booking(BookingStatus status) {
        Booking booking = pendingBooking();
        booking.setStatus(status);
        return booking;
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

    private static OutboxEvent tracedOutbox(String topic, String key, String traceparent) {
        OutboxEvent row = outbox(topic, key, "{}", null);
        row.setTraceparent(traceparent);
        return row;
    }

    // The trace id is the second part of the traceparent header
    private static String traceId(ConsumerRecord<String, String> message) {
        return new String(message.headers().lastHeader("traceparent").value(), StandardCharsets.UTF_8).split("-")[1];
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
