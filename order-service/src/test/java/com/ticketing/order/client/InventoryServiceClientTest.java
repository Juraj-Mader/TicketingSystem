package com.ticketing.order.client;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.ticketing.order.config.InventoryClientConfig;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.InMemoryOAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Runs the real client wiring against a tiny local server that plays both Keycloak's token endpoint and inventory.
// Like the Kafka listener in production, the calls run outside any HTTP request.
class InventoryServiceClientTest {

    private static final String CLIENT_SECRET = "test-secret";
    private static final String BOOKING_ID = "0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11";

    private HttpServer server;
    private final AtomicInteger tokenRequests = new AtomicInteger();
    private volatile String tokenRequestBody;
    private volatile String tokenRequestAuthorization;
    private volatile String inventoryAuthorization;
    private volatile String inventoryPath;
    private volatile String inventoryMethod;
    private volatile String inventoryBody;
    private volatile int inventoryStatus = 201;

    private InventoryServiceClient client;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/token", exchange -> {
            tokenRequests.incrementAndGet();
            tokenRequestAuthorization = exchange.getRequestHeaders().getFirst("Authorization");
            tokenRequestBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            respond(exchange, 200, """
                    {"access_token":"service-token-1","token_type":"Bearer","expires_in":300}""");
        });
        server.createContext("/api/v1/inventory", exchange -> {
            inventoryAuthorization = exchange.getRequestHeaders().getFirst("Authorization");
            inventoryPath = exchange.getRequestURI().getPath();
            inventoryMethod = exchange.getRequestMethod();
            inventoryBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            respond(exchange, inventoryStatus, inventoryStatus < 300 ? "{}" : "{\"code\":\"X\"}");
        });
        server.start();

        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
        ClientRegistration registration = ClientRegistration.withRegistrationId(InventoryClientConfig.REGISTRATION_ID)
                .clientId("order-service")
                .clientSecret(CLIENT_SECRET)
                .authorizationGrantType(AuthorizationGrantType.CLIENT_CREDENTIALS)
                .tokenUri(baseUrl + "/token")
                .build();
        InMemoryClientRegistrationRepository registrations = new InMemoryClientRegistrationRepository(registration);
        OAuth2AuthorizedClientManager manager = InventoryClientConfig.serviceClientManager(
                registrations, new InMemoryOAuth2AuthorizedClientService(registrations));
        RestClient restClient = InventoryClientConfig.buildInventoryRestClient(
                RestClient.builder(), manager, baseUrl + "/api/v1/inventory");
        client = new InventoryServiceClient(restClient);
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    @Test
    void reserve_postsBookingIdAndTicketsWithServiceToken() {
        ReservationOutcome outcome = client.reserve(1L, BOOKING_ID, 2L);

        assertThat(outcome).isEqualTo(ReservationOutcome.RESERVED);
        assertThat(inventoryMethod).isEqualTo("POST");
        assertThat(inventoryPath).isEqualTo("/api/v1/inventory/event/1/reservations");
        assertThat(inventoryBody).contains("\"bookingId\":\"" + BOOKING_ID + "\"").contains("\"tickets\":2");
        assertThat(inventoryAuthorization).isEqualTo("Bearer service-token-1");
        assertThat(tokenRequestBody).contains("grant_type=client_credentials");
        assertThat(tokenRequestAuthorization).isEqualTo("Basic " + Base64.getEncoder()
                .encodeToString(("order-service:" + CLIENT_SECRET).getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void token_isCachedAcrossCalls() {
        client.reserve(1L, BOOKING_ID, 2L);
        client.reserve(3L, BOOKING_ID, 1L);

        assertThat(tokenRequests).hasValue(1);
        assertThat(inventoryAuthorization).isEqualTo("Bearer service-token-1");
    }

    // An existing reservation (200) counts as reserved too: that booking already has its tickets
    @Test
    void reserve_alreadyReserved_isReserved() {
        inventoryStatus = 200;
        assertThat(client.reserve(1L, BOOKING_ID, 2L)).isEqualTo(ReservationOutcome.RESERVED);
    }

    @Test
    void reserve_mapsRejections() {
        inventoryStatus = 409;
        assertThat(client.reserve(1L, BOOKING_ID, 2L)).isEqualTo(ReservationOutcome.SOLD_OUT);
        inventoryStatus = 404;
        assertThat(client.reserve(1L, BOOKING_ID, 2L)).isEqualTo(ReservationOutcome.EVENT_NOT_FOUND);
        inventoryStatus = 400;
        assertThat(client.reserve(1L, BOOKING_ID, 2L)).isEqualTo(ReservationOutcome.INVALID_REQUEST);
    }

    // Inventory down or our token refused: not an answer about the booking, so it fails and Kafka retries
    @Test
    void reserve_serverErrorOrRefusedToken_throws() {
        inventoryStatus = 503;
        assertThatThrownBy(() -> client.reserve(1L, BOOKING_ID, 2L)).isInstanceOf(HttpServerErrorException.class);
        inventoryStatus = 401;
        assertThatThrownBy(() -> client.reserve(1L, BOOKING_ID, 2L)).isInstanceOf(HttpClientErrorException.class);
        inventoryStatus = 403;
        assertThatThrownBy(() -> client.reserve(1L, BOOKING_ID, 2L)).isInstanceOf(HttpClientErrorException.class);
    }

    @Test
    void release_deletesTheReservationWithServiceToken() {
        inventoryStatus = 200;
        client.release(7L, BOOKING_ID);

        assertThat(inventoryMethod).isEqualTo("DELETE");
        assertThat(inventoryPath).isEqualTo("/api/v1/inventory/event/7/reservations/" + BOOKING_ID);
        assertThat(inventoryAuthorization).isEqualTo("Bearer service-token-1");
    }

    @Test
    void release_notFoundOrServerError_throws() {
        inventoryStatus = 404;
        assertThatThrownBy(() -> client.release(7L, BOOKING_ID)).isInstanceOf(HttpClientErrorException.class);
        inventoryStatus = 503;
        assertThatThrownBy(() -> client.release(7L, BOOKING_ID)).isInstanceOf(HttpServerErrorException.class);
    }

    private static void respond(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length == 0 ? -1 : bytes.length);
        if (bytes.length > 0) {
            exchange.getResponseBody().write(bytes);
        }
        exchange.close();
    }
}
