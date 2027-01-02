package com.ticketing.order.config;

import com.ticketing.order.service.DeadLetterHandler;
import com.ticketing.order.service.InvalidBookingEventException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.RecoverableDataAccessException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.util.backoff.BackOff;
import org.springframework.util.backoff.ExponentialBackOff;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.client.ResourceAccessException;
import org.hibernate.exception.JDBCConnectionException;

import java.sql.SQLRecoverableException;
import java.sql.SQLTransientException;

// How the booking-events and booking-cancellations listeners handle failures (Spring Boot gives this bean to
// the listener containers):
// - an outage (inventory down or slow, our token refused, the database unreachable) is retried with a growing
//   pause, 1 s up to 30 s, until it passes: the booking stays PENDING (or CANCELLING) meanwhile, and
//   inventory's calls are idempotent, so the retries are safe;
// - an invalid message goes straight to the dead-letter topic (DeadLetterHandler);
// - anything else gets 6 attempts, then the dead-letter topic.
@Configuration
public class OrderErrorHandlerConfig {

    private static final long FIRST_PAUSE_MS = 1_000;
    private static final long LONGEST_PAUSE_MS = 30_000;   // well below max.poll.interval.ms (5 min)
    private static final int RETRIES_BEFORE_DEAD_LETTER = 5;   // 6 attempts in all

    @Bean
    public CommonErrorHandler orderErrorHandler(DeadLetterHandler deadLetterHandler) {
        DefaultErrorHandler handler = new DefaultErrorHandler(deadLetterHandler, defaultBackOff());
        handler.setBackOffFunction((record, failure) -> backOffFor(failure));
        handler.addNotRetryableExceptions(InvalidBookingEventException.class);
        return handler;
    }

    // For failures that aren't outages: 1 s, 2 s, 4 s, 8 s, 16 s, then the dead-letter topic
    static BackOff defaultBackOff() {
        ExponentialBackOff backOff = new ExponentialBackOff(FIRST_PAUSE_MS, 2.0);
        backOff.setMaxInterval(LONGEST_PAUSE_MS);
        backOff.setMaxAttempts(RETRIES_BEFORE_DEAD_LETTER);
        return backOff;
    }

    // The back-off for this failure, or null to use defaultBackOff()
    static BackOff backOffFor(Exception failure) {
        if (!isOutage(failure)) {
            return null;
        }
        ExponentialBackOff backOff = new ExponentialBackOff(FIRST_PAUSE_MS, 2.0);
        backOff.setMaxInterval(LONGEST_PAUSE_MS);   // no attempt or time limit: retry until it works
        return backOff;
    }

    private static boolean isOutage(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof OAuth2AuthorizationException            // token request failed
                    || cause instanceof HttpServerErrorException          // inventory answered 5xx
                    || cause instanceof ResourceAccessException           // inventory unreachable or too slow
                    || cause instanceof DataAccessResourceFailureException   // database unreachable
                    || cause instanceof TransientDataAccessException
                    || cause instanceof RecoverableDataAccessException
                    || cause instanceof CannotCreateTransactionException     // no connection for a transaction
                    || cause instanceof JDBCConnectionException              // Hibernate lost the connection
                    || cause instanceof SQLTransientException                // pool timeout, lock wait timeout
                    || cause instanceof SQLRecoverableException) {           // connection dropped
                return true;
            }
            if (cause instanceof HttpClientErrorException http
                    && (http.getStatusCode().isSameCodeAs(HttpStatus.UNAUTHORIZED)
                        || http.getStatusCode().isSameCodeAs(HttpStatus.FORBIDDEN))) {
                return true;   // our token was refused
            }
        }
        return false;
    }
}
