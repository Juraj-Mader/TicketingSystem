package com.ticketing.gateway.config;

import com.ticketing.gateway.security.KeycloakRoleConverter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The whole gateway with a limit of 2 per minute. Booking-service isn't running:
// allowed requests end in the fallback, which is fine, because they still use a token.
@SpringBootTest(properties = {
        "ticketing.rate-limit.booking.capacity=2",
        "BOOKING_SERVICE_URL=http://localhost:1"
})
@AutoConfigureMockMvc
class BookingRateLimitTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void book_overLimit_returns429ProblemDetail() throws Exception {
        mockMvc.perform(booking("user-a"));
        mockMvc.perform(booking("user-a"));

        mockMvc.perform(booking("user-a"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "30"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void book_limitIsPerUser() throws Exception {
        mockMvc.perform(booking("user-b"));
        mockMvc.perform(booking("user-b"));
        mockMvc.perform(booking("user-b")).andExpect(status().isTooManyRequests());

        mockMvc.perform(booking("user-c"))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(429));
    }

    // Reading your bookings has its own, larger bucket: hitting the booking limit must not hide your status
    @Test
    void bookingReads_haveTheirOwnBucket() throws Exception {
        mockMvc.perform(booking("user-d"));
        mockMvc.perform(booking("user-d"));
        mockMvc.perform(booking("user-d")).andExpect(status().isTooManyRequests());

        // Allowed and not limited (no route target in this test, so it ends in the fallback)
        mockMvc.perform(get("/api/v1/booking").with(userToken("user-d")))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403, 429));
    }

    // Having booked a lot must not stop anyone from cancelling, and cancelling has a limit of its own
    @Test
    void cancellations_haveTheirOwnBucket() throws Exception {
        mockMvc.perform(booking("user-e"));
        mockMvc.perform(booking("user-e"));
        mockMvc.perform(booking("user-e")).andExpect(status().isTooManyRequests());

        for (int i = 0; i < 10; i++) {
            mockMvc.perform(cancellation("user-e"))
                    .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403, 404, 429));
        }
        mockMvc.perform(cancellation("user-e"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "6"))
                .andExpect(jsonPath("$.detail").value("Cancellation limit reached: 10 per 60 s"));
    }

    @Test
    void cancellation_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/v1/booking/b-1/cancellation")).andExpect(status().isUnauthorized());
    }

    private static RequestBuilder cancellation(String userId) {
        return post("/api/v1/booking/0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11/cancellation").with(userToken(userId));
    }

    // Each test uses its own user ids: the buckets live as long as the Spring context, which tests share
    private static RequestBuilder booking(String userId) {
        return post("/api/v1/booking")
                .with(userToken(userId))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        { "eventId": 1, "ticketCount": 1 }
                        """);
    }

    private static RequestPostProcessor userToken(String userId) {
        return jwt()
                .jwt(token -> token.subject(userId).claim("realm_access", Map.of("roles", List.of("user"))))
                .authorities(new KeycloakRoleConverter());
    }
}
