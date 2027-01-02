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
import static org.springframework.web.servlet.function.RequestPredicates.path;

// Booking has three limits per user, each with its own bucket: few bookings, some cancellations, many status reads
@Configuration
public class BookingRouteConfig {

    private static final String PATH = "/api/v1/booking/**";
    private static final String CANCELLATION_PATH = "/api/v1/booking/{bookingId}/cancellation";

    @Value("${BOOKING_SERVICE_URL:http://localhost:8081}")
    private String bookingServiceUrl;

    @Value("${ticketing.rate-limit.booking.capacity}")
    private long bookingCapacity;

    @Value("${ticketing.rate-limit.booking.period}")
    private Duration bookingPeriod;

    @Value("${ticketing.rate-limit.booking-cancellations.capacity}")
    private long cancellationsCapacity;

    @Value("${ticketing.rate-limit.booking-cancellations.period}")
    private Duration cancellationsPeriod;

    @Value("${ticketing.rate-limit.booking-reads.capacity}")
    private long readsCapacity;

    @Value("${ticketing.rate-limit.booking-reads.period}")
    private Duration readsPeriod;

    // Each filter wraps the ones listed after it: rate limit (with its problem body) → circuit breaker
    @Bean
    public RouterFunction<ServerResponse> bookingServiceRoute() {
        return GatewayRouterFunctions.route("booking-service")
                .route(POST(PATH).and(path(CANCELLATION_PATH).negate()), http())
                .before(uri(bookingServiceUrl))
                .filter(limit("Booking", bookingCapacity, bookingPeriod, perUser("booking-post")))
                .filter(circuitBreaker("bookingServiceCircuitBreaker", URI.create("forward:/fallbackRoute")))
                .build();
    }

    @Bean
    public RouterFunction<ServerResponse> bookingCancellationsRoute() {
        return GatewayRouterFunctions.route("booking-service-cancellations")
                .route(POST(CANCELLATION_PATH), http())
                .before(uri(bookingServiceUrl))
                .filter(limit("Cancellation", cancellationsCapacity, cancellationsPeriod, perUser("booking-cancel")))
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
