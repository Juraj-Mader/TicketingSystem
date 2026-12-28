package com.ticketing.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.servlet.function.HandlerFilterFunction;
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

    // Each filter wraps the ones listed after it: problem body → rate limit → circuit breaker
    @Bean
    public RouterFunction<ServerResponse> bookingServiceRoute() {
        return GatewayRouterFunctions.route("booking-service")
                .route(path("/api/v1/booking/**"), http())
                .before(uri(bookingServiceUrl))
                .filter(rateLimitProblem())
                .filter(rateLimit(capacity, period, BookingRouteConfig::userId))
                .filter(circuitBreaker("bookingServiceCircuitBreaker", URI.create("forward:/fallbackRoute")))
                .build();
    }

    // The rate limiter answers 429 with an empty body: give it the same ProblemDetail shape as the services' errors
    private HandlerFilterFunction<ServerResponse, ServerResponse> rateLimitProblem() {
        long retryAfterSeconds = Math.ceilDiv(period.toSeconds(), capacity);   // one token comes back this often
        return (request, next) -> {
            ServerResponse response = next.handle(request);
            if (!response.statusCode().isSameCodeAs(HttpStatus.TOO_MANY_REQUESTS)) {
                return response;
            }
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                    "Booking limit reached: " + capacity + " per " + period.toSeconds() + " s");
            problem.setTitle("Too many requests");
            problem.setProperty("code", "RATE_LIMITED");
            return ServerResponse.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds))
                    .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                    .body(problem);
        };
    }

    // Bucket key = the user's id from the token ("sub"); an empty key makes the gateway answer 403
    private static String userId(ServerRequest request) {
        Principal user = request.servletRequest().getUserPrincipal();
        return user != null ? user.getName() : "";
    }
}