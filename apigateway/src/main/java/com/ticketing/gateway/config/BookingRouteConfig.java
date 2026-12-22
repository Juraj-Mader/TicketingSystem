package com.ticketing.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

import java.net.URI;
import java.security.Principal;
import java.time.Duration;

import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.uri;
import static org.springframework.cloud.gateway.server.mvc.filter.Bucket4jFilterFunctions.rateLimit;
import static org.springframework.cloud.gateway.server.mvc.filter.CircuitBreakerFilterFunctions.circuitBreaker;
import static org.springframework.cloud.gateway.server.mvc.handler.HandlerFunctions.http;
import static org.springframework.web.servlet.function.RequestPredicates.path;

@Configuration
public class BookingRouteConfig {

    @Value("${BOOKING_SERVICE_URL:http://localhost:8081}")
    private String bookingServiceUrl;

    @Value("${ticketing.rate-limit.booking.capacity}")
    private long capacity;

    @Value("${ticketing.rate-limit.booking.period}")
    private Duration period;

    // Filters run in order: rate limit first, then the circuit breaker
    @Bean
    public RouterFunction<ServerResponse> bookingServiceRoute() {
        return GatewayRouterFunctions.route("booking-service")
                .route(path("/api/v1/booking/**"), http())
                .before(uri(bookingServiceUrl))
                .filter(rateLimit(capacity, period, BookingRouteConfig::userId))
                .filter(circuitBreaker("bookingServiceCircuitBreaker", URI.create("forward:/fallbackRoute")))
                .build();
    }

    // Bucket key = the user's id from the token ("sub"); an empty key makes the gateway answer 403
    private static String userId(ServerRequest request) {
        Principal user = request.servletRequest().getUserPrincipal();
        return user != null ? user.getName() : "";
    }
}