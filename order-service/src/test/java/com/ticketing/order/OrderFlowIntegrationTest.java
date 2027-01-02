package com.ticketing.order;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.ticketing.order.entity.OrderOutcome;
import com.ticketing.order.repository.OrderRepository;
import com.ticketing.order.repository.ProcessedBookingRepository;
import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.mysql.MySQLContainer;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

// The whole order-service flow on real MySQL and Kafka. A tiny local server plays Keycloak's token endpoint
// and inventory's reservation endpoint, and answers per booking as each test asks.
@SpringBootTest(properties = "outbox.relay.fixed-delay=100")
@Testcontainers
class OrderFlowIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Container
    @ServiceConnection
    static ConfluentKafkaContainer kafka = new ConfluentKafkaContainer("confluentinc/cp-kafka:7.5.0");

    private static final InventoryStub inventory = new InventoryStub();

    @DynamicPropertySource
    static void stubUrls(DynamicPropertyRegistry registry) {
        registry.add("inventory.service.url", () -> inventory.url() + "/api/v1/inventory");
        registry.add("spring.security.oauth2.client.provider.keycloak.token-uri", () -> inventory.url() + "/token");
        registry.add("spring.security.oauth2.client.registration.inventory.client-secret", () -> "test-secret");
    }

    @AfterAll
    static void stopStub() {
        inventory.stop();
    }

    @Autowired
    private KafkaTemplate<String, String> kafkaTemplate;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProcessedBookingRepository processedBookingRepository;

    @Test
    void bookingEvent_reserved_savesOrderAndEmitsConfirmed() {
        String bookingId = newBookingId();

        send(bookingId, event(bookingId, 1L));

        assertThat(awaitResults(bookingId, 1).getFirst()).contains("\"status\":\"CONFIRMED\"");
        assertThat(orderRepository.findByBookingId(bookingId)).isPresent();
        assertThat(processedBookingRepository.findById(bookingId).orElseThrow().getOutcome())
                .isEqualTo(OrderOutcome.CONFIRMED);
    }

    // The relay may publish a booking twice: one reservation call, one order, the same answer again
    @Test
    void sameEventTwice_oneReservationCallOneOrder_resultEmittedAgain() {
        String bookingId = newBookingId();

        send(bookingId, event(bookingId, 1L));
        send(bookingId, event(bookingId, 1L));

        List<String> results = awaitResults(bookingId, 2);
        assertThat(results).allSatisfy(result -> assertThat(result).contains("\"status\":\"CONFIRMED\""));
        assertThat(inventory.calls(bookingId)).isEqualTo(1);
        assertThat(orderRepository.findAll()).filteredOn(order -> bookingId.equals(order.getBookingId())).hasSize(1);
    }

    @Test
    void soldOut_emitsRejectedSoldOut_noOrder() {
        String bookingId = newBookingId();
        inventory.answer(bookingId, 409);

        send(bookingId, event(bookingId, 1L));

        assertThat(awaitResults(bookingId, 1).getFirst())
                .contains("\"status\":\"REJECTED\"").contains("\"reason\":\"SOLD_OUT\"");
        assertThat(orderRepository.findByBookingId(bookingId)).isEmpty();
    }

    // Inventory down: the booking waits, is retried, and resolves once inventory answers again
    @Test
    void inventoryDownThenUp_isRetriedUntilConfirmed() {
        String bookingId = newBookingId();
        inventory.answer(bookingId, 500, 503);

        send(bookingId, event(bookingId, 1L));

        assertThat(awaitResults(bookingId, 1).getFirst()).contains("\"status\":\"CONFIRMED\"");
        assertThat(inventory.calls(bookingId)).isEqualTo(3);
        assertThat(orderRepository.findByBookingId(bookingId)).isPresent();
    }

    // An event that can't be processed goes to the dead-letter topic, and its booking still gets an answer
    @Test
    void invalidEvent_goesToDltAndEmitsRejectedInvalidRequest() {
        String bookingId = newBookingId();
        String invalid = "{\"bookingId\":\"" + bookingId + "\",\"customerId\":1,\"ticketCount\":2,\"totalPrice\":10}";

        send(bookingId, invalid);

        assertThat(awaitResults(bookingId, 1).getFirst())
                .contains("\"status\":\"REJECTED\"").contains("\"reason\":\"INVALID_REQUEST\"");
        assertThat(awaitRecords("booking-events.DLT", bookingId, 1).getFirst()).isEqualTo(invalid);
        assertThat(inventory.calls(bookingId)).isZero();
    }

    @Test
    void moreThanTenTickets_goesToDltAndEmitsRejected_reservesNothing() {
        String bookingId = newBookingId();
        String tooMany = event(bookingId, 1L).replace("\"ticketCount\":2", "\"ticketCount\":11");

        send(bookingId, tooMany);

        assertThat(awaitResults(bookingId, 1).getFirst())
                .contains("\"status\":\"REJECTED\"").contains("\"reason\":\"INVALID_REQUEST\"");
        assertThat(awaitRecords("booking-events.DLT", bookingId, 1).getFirst()).isEqualTo(tooMany);
        assertThat(inventory.calls(bookingId)).isZero();
        assertThat(orderRepository.findByBookingId(bookingId)).isEmpty();
    }

    @Test
    void unreadableEvent_goesToDlt() {
        String key = "unreadable-" + UUID.randomUUID();

        send(key, "this is not json");

        assertThat(awaitRecords("booking-events.DLT", key, 1).getFirst()).isEqualTo("this is not json");
    }

    // ---- cancellations

    @Test
    void cancellation_releasesTickets_marksOrder_andEmitsCancelled() {
        String bookingId = confirmedBooking();

        cancel(bookingId);

        assertThat(awaitResults(bookingId, 2).getLast()).contains("\"status\":\"CANCELLED\"");
        assertThat(inventory.releases(bookingId)).isEqualTo(1);
        assertThat(orderRepository.findByBookingId(bookingId).orElseThrow().getCancelledAt()).isNotNull();
    }

    // Delivered twice: the tickets are given back once, the answer is sent again
    @Test
    void sameCancellationTwice_releasesOnce_emitsAgain() {
        String bookingId = confirmedBooking();

        cancel(bookingId);
        cancel(bookingId);

        List<String> results = awaitResults(bookingId, 3);
        assertThat(results.subList(1, 3)).allSatisfy(result -> assertThat(result).contains("\"status\":\"CANCELLED\""));
        assertThat(inventory.releases(bookingId)).isEqualTo(1);
    }

    @Test
    void cancellationWhileInventoryIsDown_isRetriedUntilItWorks() {
        String bookingId = confirmedBooking();
        inventory.answer(bookingId, 503, 500);

        cancel(bookingId);

        assertThat(awaitResults(bookingId, 2).getLast()).contains("\"status\":\"CANCELLED\"");
        assertThat(inventory.releases(bookingId)).isEqualTo(3);
    }

    // A cancellation nobody can process waits for a person; its booking must not be rejected
    @Test
    void cancellationWithoutOrder_goesToItsDlt_andAnswersNothing() {
        String bookingId = newBookingId();

        cancel(bookingId);

        assertThat(awaitRecords("booking-cancellations.DLT", bookingId, 1)).hasSize(1);
        assertThat(inventory.releases(bookingId)).isZero();
        assertThat(processedBookingRepository.findById(bookingId)).isEmpty();
    }

    // ---- tracing

    @Autowired
    private Tracer tracer;

    // The answer leaves through the outbox later, but still in the trace its booking arrived with.
    // The second one is invalid, so its answer comes from the dead-letter handler.
    @Test
    void answers_stayInTheTraceOfTheirBooking() {
        String confirmed = newBookingId();
        String rejected = newBookingId();

        String confirmedTrace = sendTraced(confirmed, event(confirmed, 1L));
        String rejectedTrace = sendTraced(rejected, event(rejected, 1L).replace("\"ticketCount\":2", "\"ticketCount\":11"));

        assertThat(traceId(awaitMessages("booking-results", confirmed, 1).getFirst())).isEqualTo(confirmedTrace);
        assertThat(traceId(awaitMessages("booking-results", rejected, 1).getFirst())).isEqualTo(rejectedTrace);
        assertThat(traceId(awaitMessages("booking-events.DLT", rejected, 1).getFirst())).isEqualTo(rejectedTrace);
    }

    private String sendTraced(String key, String value) {
        Span span = tracer.nextSpan().name("test request").start();
        try (Tracer.SpanInScope scope = tracer.withSpan(span)) {
            send(key, value);
            return span.context().traceId();
        } finally {
            span.end();
        }
    }

    // The trace id is the second part of the traceparent header
    private static String traceId(ConsumerRecord<String, String> message) {
        return new String(message.headers().lastHeader("traceparent").value(), StandardCharsets.UTF_8).split("-")[1];
    }

    // ---- helpers

    private String confirmedBooking() {
        String bookingId = newBookingId();
        send(bookingId, event(bookingId, 1L));
        awaitResults(bookingId, 1);
        return bookingId;
    }

    private void cancel(String bookingId) {
        kafkaTemplate.send("booking-cancellations", bookingId, "{\"bookingId\":\"" + bookingId + "\"}");
    }

    private void send(String key, String value) {
        kafkaTemplate.send("booking-events", key, value);
    }

    private static String event(String bookingId, long eventId) {
        return "{\"bookingId\":\"" + bookingId + "\",\"customerId\":1,\"eventId\":" + eventId
                + ",\"ticketCount\":2,\"totalPrice\":199.98}";
    }

    private static List<String> awaitResults(String bookingId, int expected) {
        return awaitRecords("booking-results", bookingId, expected);
    }

    private static List<String> awaitRecords(String topic, String key, int expected) {
        return awaitMessages(topic, key, expected).stream().map(ConsumerRecord::value).toList();
    }

    // Reads the topic from the start until `expected` records with this key arrived (or 60 s passed)
    private static List<ConsumerRecord<String, String>> awaitMessages(String topic, String key, int expected) {
        Map<String, Object> config = Map.of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, kafka.getBootstrapServers(),
                ConsumerConfig.GROUP_ID_CONFIG, "test-" + UUID.randomUUID(),
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        List<ConsumerRecord<String, String>> messages = new ArrayList<>();
        try (KafkaConsumer<String, String> consumer =
                     new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(topic));
            await().atMost(Duration.ofSeconds(60)).until(() -> {
                for (ConsumerRecord<String, String> record : consumer.poll(Duration.ofMillis(500))) {
                    if (key.equals(record.key())) {
                        messages.add(record);
                    }
                }
                return messages.size() >= expected;
            });
        }
        return messages;
    }

    private static String newBookingId() {
        return UUID.randomUUID().toString();
    }

    // Plays Keycloak's token endpoint and inventory's reservation endpoint
    static final class InventoryStub {

        private static final Pattern BOOKING_ID = Pattern.compile("\"bookingId\"\\s*:\\s*\"([^\"]+)\"");

        private final HttpServer server;
        private final Map<String, Deque<Integer>> answers = new ConcurrentHashMap<>();
        private final Map<String, AtomicInteger> calls = new ConcurrentHashMap<>();
        private final Map<String, AtomicInteger> releases = new ConcurrentHashMap<>();

        InventoryStub() {
            try {
                server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            server.createContext("/token", exchange -> respond(exchange, 200,
                    "{\"access_token\":\"service-token\",\"token_type\":\"Bearer\",\"expires_in\":300}"));
            server.createContext("/api/v1/inventory", exchange -> {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Matcher matcher = BOOKING_ID.matcher(body);
                String path = exchange.getRequestURI().getPath();
                boolean release = exchange.getRequestMethod().equals("DELETE");
                String bookingId = release ? path.substring(path.lastIndexOf('/') + 1)
                        : matcher.find() ? matcher.group(1) : "";
                (release ? releases : calls).computeIfAbsent(bookingId, id -> new AtomicInteger()).incrementAndGet();
                Deque<Integer> planned = answers.get(bookingId);
                Integer status = planned == null ? null : planned.poll();
                int code = status == null ? 201 : status;
                respond(exchange, code, code < 300 ? body : "{\"code\":\"X\"}");
            });
            server.start();
        }

        String url() {
            return "http://127.0.0.1:" + server.getAddress().getPort();
        }

        // The next calls for this booking get these statuses, in order; after that 201
        void answer(String bookingId, Integer... statuses) {
            answers.put(bookingId, new ArrayDeque<>(List.of(statuses)));
        }

        int calls(String bookingId) {
            AtomicInteger count = calls.get(bookingId);
            return count == null ? 0 : count.get();
        }

        int releases(String bookingId) {
            AtomicInteger count = releases.get(bookingId);
            return count == null ? 0 : count.get();
        }

        void stop() {
            server.stop(0);
        }

        private static void respond(HttpExchange exchange, int status, String body) throws IOException {
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        }
    }
}
