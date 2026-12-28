package com.ticketing.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerResponse;

import java.net.URI;
import java.time.Duration;

import static com.ticketing.gateway.config.RateLimits.limit;
import static com.ticketing.gateway.config.RateLimits.perUser;
import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.uri;
import static org.springframework.cloud.gateway.server.mvc.filter.CircuitBreakerFilterFunctions.circuitBreaker;
import static org.springframework.cloud.gateway.server.mvc.handler.HandlerFunctions.http;
import static org.springframework.web.servlet.function.RequestPredicates.GET;
import static org.springframework.web.servlet.function.RequestPredicates.POST;

// Booking has two limits per user: few bookings (POST), many status reads (GET), each with its own bucket
@Configuration
public class BookingRouteConfig {

    private static final String PATH = "/api/v1/booking/**";

    @Value("${BOOKING_SERVICE_URL:http://localhost:8081}")
    private String bookingServiceUrl;

    @Value("${ticketing.rate-limit.booking.capacity}")
    private long bookingCapacity;

    @Value("${ticketing.rate-limit.booking.period}")
    private Duration bookingPeriod;

    @Value("${ticketing.rate-limit.booking-reads.capacity}")
    private long readsCapacity;

    @Value("${ticketing.rate-limit.booking-reads.period}")
    private Duration readsPeriod;

    // Each filter wraps the ones listed after it: rate limit (with its problem body) → circuit breaker
    @Bean
    public RouterFunction<ServerResponse> bookingServiceRoute() {
        return GatewayRouterFunctions.route("booking-service")
                .route(POST(PATH), http())
                .before(uri(bookingServiceUrl))
                .filter(limit("Booking", bookingCapacity, bookingPeriod, perUser("booking-post")))
                .filter(circuitBreaker("bookingServiceCircuitBreaker", URI.create("forward:/fallbackRoute")))
                .build();
    }

    @Bean
    public RouterFunction<ServerResponse> bookingReadsRoute() {
        return GatewayRouterFunctions.route("booking-service-reads")
                .route(GET(PATH), http())
                .before(uri(bookingServiceUrl))
                .filter(limit("Booking status", readsCapacity, readsPeriod, perUser("booking-get")))
                .filter(circuitBreaker("bookingServiceCircuitBreaker", URI.create("forward:/fallbackRoute")))
                .build();
    }
}
