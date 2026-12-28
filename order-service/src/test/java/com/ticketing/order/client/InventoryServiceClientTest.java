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
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

// Runs the real client wiring against a tiny local server that plays both Keycloak's token endpoint and inventory.
// Like the Kafka listener in production, the calls run outside any HTTP request.
class InventoryServiceClientTest {

    private static final String CLIENT_SECRET = "test-secret";

    private HttpServer server;
    private final AtomicInteger tokenRequests = new AtomicInteger();
    private volatile String tokenRequestBody;
    private volatile String tokenRequestAuthorization;
    private volatile String inventoryAuthorization;
    private volatile String inventoryPath;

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
            respond(exchange, 200, "");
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
    void updateInventory_sendsServiceToken() {
        client.updateInventory(1L, 2L);

        assertThat(inventoryPath).isEqualTo("/api/v1/inventory/event/1/capacity/2");
        assertThat(inventoryAuthorization).isEqualTo("Bearer service-token-1");
        assertThat(tokenRequestBody).contains("grant_type=client_credentials");
        assertThat(tokenRequestAuthorization).isEqualTo("Basic " + Base64.getEncoder()
                .encodeToString(("order-service:" + CLIENT_SECRET).getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void token_isCachedAcrossCalls() {
        client.updateInventory(1L, 2L);
        client.updateInventory(3L, 1L);

        assertThat(tokenRequests).hasValue(1);
        assertThat(inventoryAuthorization).isEqualTo("Bearer service-token-1");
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
