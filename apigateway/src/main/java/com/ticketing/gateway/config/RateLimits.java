package com.ticketing.gateway.config;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.servlet.function.HandlerFilterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

import java.security.Principal;
import java.time.Duration;
import java.util.function.Function;

import static org.springframework.cloud.gateway.server.mvc.filter.Bucket4jFilterFunctions.rateLimit;

// Shared pieces of the gateway's rate limits (Bucket4j, in memory, one bucket per key).
// Bucket4j finds a bucket by its key alone, so every limit puts its own prefix on the key.
final class RateLimits {

    private RateLimits() {
    }

    // The limit itself, wrapped so a 429 gets the same ProblemDetail shape as the services' errors
    static HandlerFilterFunction<ServerResponse, ServerResponse> limit(String what, long capacity, Duration period,
                                                                       Function<ServerRequest, String> key) {
        return problemOn429(what, capacity, period).andThen(rateLimit(capacity, period, key));
    }

    // Bucket key = the user's id from the token ("sub"); an empty key makes the gateway answer 403
    static Function<ServerRequest, String> perUser(String prefix) {
        return request -> {
            Principal user = request.servletRequest().getUserPrincipal();
            return user != null ? prefix + ":" + user.getName() : "";
        };
    }

    // Bucket key = the client's IP. X-Forwarded-For can be sent by anyone, so it is only used behind a
    // proxy we trust; that proxy appends the address it saw, so the last entry is the real client.
    static Function<ServerRequest, String> perClientIp(String prefix, boolean trustForwardedFor) {
        return request -> {
            if (trustForwardedFor) {
                String forwardedFor = request.headers().firstHeader("X-Forwarded-For");
                if (forwardedFor != null && !forwardedFor.isBlank()) {
                    String[] hops = forwardedFor.split(",");
                    return prefix + ":" + hops[hops.length - 1].trim();
                }
            }
            return prefix + ":" + request.servletRequest().getRemoteAddr();
        };
    }

    // The rate limiter answers 429 with an empty body: replace it with a ProblemDetail and Retry-After
    private static HandlerFilterFunction<ServerResponse, ServerResponse> problemOn429(String what, long capacity,
                                                                                      Duration period) {
        long retryAfterSeconds = Math.ceilDiv(period.toSeconds(), capacity);   // one token comes back this often
        return (request, next) -> {
            ServerResponse response = next.handle(request);
            if (!response.statusCode().isSameCodeAs(HttpStatus.TOO_MANY_REQUESTS)) {
                return response;
            }
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                    what + " limit reached: " + capacity + " per " + period.toSeconds() + " s");
            problem.setTitle("Too many requests");
            problem.setProperty("code", "RATE_LIMITED");
            return ServerResponse.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds))
                    .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                    .body(problem);
        };
    }
}
