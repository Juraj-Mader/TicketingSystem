package com.ticketing.gateway.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

// With booking-service down, every booking request gets 503 "try again later", not 404 "no such booking".
// A real server is needed: MockMvc does not perform the forward to the fallback route.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "BOOKING_SERVICE_URL=http://127.0.0.1:1"   // nothing listens there
})
class BookingFallbackTest {

    @LocalServerPort
    private int port;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    private final HttpClient http = HttpClient.newHttpClient();

    @BeforeEach
    void userToken() {
        when(jwtDecoder.decode(anyString())).thenReturn(Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("fallback-user")
                .claim("realm_access", Map.of("roles", List.of("user")))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build());
    }

    @Test
    void bookingStatus_bookingServiceDown_returns503() throws Exception {
        HttpResponse<String> response = send(HttpRequest.newBuilder(url("/api/v1/booking/42")).GET());

        assertThat(response.statusCode()).isEqualTo(503);
    }

    @Test
    void booking_bookingServiceDown_returns503() throws Exception {
        HttpResponse<String> response = send(HttpRequest.newBuilder(url("/api/v1/booking"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"eventId\":1,\"ticketCount\":1}")));

        assertThat(response.statusCode()).isEqualTo(503);
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
        return http.send(request.header("Authorization", "Bearer token").build(), HttpResponse.BodyHandlers.ofString());
    }

    private URI url(String path) {
        return URI.create("http://localhost:" + port + path);
    }
}
