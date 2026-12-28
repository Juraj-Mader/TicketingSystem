package com.ticketing.order.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.util.backoff.BackOff;
import org.springframework.util.backoff.ExponentialBackOff;
import org.springframework.web.client.HttpClientErrorException;

// How the booking-events listener handles failures (Spring Boot gives this bean to the listener container).
// Spring Kafka's default retries 10 times with no pause and then skips the record, which would drop a
// booking the user was already told succeeded. Auth problems (a refused token, a failed token request)
// need a person to fix them, so those are retried with a growing pause until they work.
@Configuration
public class OrderErrorHandlerConfig {

    private static final long FIRST_PAUSE_MS = 1_000;
    private static final long LONGEST_PAUSE_MS = 30_000;   // well below max.poll.interval.ms (5 min)

    @Bean
    public CommonErrorHandler orderErrorHandler() {
        DefaultErrorHandler handler = new DefaultErrorHandler();
        handler.setBackOffFunction((record, failure) -> backOffFor(failure));
        return handler;
    }

    // The back-off for this failure, or null to keep the default (10 quick attempts, then skip)
    static BackOff backOffFor(Exception failure) {
        if (!isAuthFailure(failure)) {
            return null;
        }
        ExponentialBackOff backOff = new ExponentialBackOff(FIRST_PAUSE_MS, 2.0);
        backOff.setMaxInterval(LONGEST_PAUSE_MS);   // no attempt or time limit: retry until it works
        return backOff;
    }

    private static boolean isAuthFailure(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof OAuth2AuthorizationException) {
                return true;
            }
            if (cause instanceof HttpClientErrorException http
                    && (http.getStatusCode().isSameCodeAs(HttpStatus.UNAUTHORIZED)
                        || http.getStatusCode().isSameCodeAs(HttpStatus.FORBIDDEN))) {
                return true;
            }
        }
        return false;
    }
}
