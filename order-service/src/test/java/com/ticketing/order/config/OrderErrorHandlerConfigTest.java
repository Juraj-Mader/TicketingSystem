package com.ticketing.order.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.listener.ListenerExecutionFailedException;
import org.springframework.security.oauth2.client.ClientAuthorizationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.util.backoff.BackOff;
import org.springframework.util.backoff.BackOffExecution;
import org.springframework.web.client.HttpClientErrorException;

import static org.assertj.core.api.Assertions.assertThat;

// A booking the user was told succeeded must not be dropped because of an auth problem:
// those failures are retried with a growing pause until the problem is fixed
class OrderErrorHandlerConfigTest {

    @Test
    void refusedToken_isRetriedWithoutLimit() {
        assertKeepsRetrying(listenerFailure(new HttpClientErrorException(HttpStatus.UNAUTHORIZED)));
        assertKeepsRetrying(listenerFailure(new HttpClientErrorException(HttpStatus.FORBIDDEN)));
    }

    // Wrong client secret, or Keycloak down: the token request itself fails
    @Test
    void tokenRequestFailure_isRetriedWithoutLimit() {
        assertKeepsRetrying(listenerFailure(
                new ClientAuthorizationException(new OAuth2Error("invalid_client"), "inventory")));
    }

    // Everything else keeps Spring Kafka's default handling
    @Test
    void otherFailures_useTheDefault() {
        assertThat(OrderErrorHandlerConfig.backOffFor(listenerFailure(new IllegalStateException("boom")))).isNull();
        assertThat(OrderErrorHandlerConfig.backOffFor(
                listenerFailure(new HttpClientErrorException(HttpStatus.CONFLICT)))).isNull();
    }

    private static void assertKeepsRetrying(Exception failure) {
        BackOff backOff = OrderErrorHandlerConfig.backOffFor(failure);
        assertThat(backOff).isNotNull();
        BackOffExecution execution = backOff.start();
        long first = execution.nextBackOff();
        long last = first;
        for (int i = 0; i < 1_000; i++) {
            last = execution.nextBackOff();
            assertThat(last).isNotEqualTo(BackOffExecution.STOP);
        }
        assertThat(first).isEqualTo(1_000L);
        // Capped well below Kafka's max.poll.interval.ms (5 min), so the consumer stays in its group
        assertThat(last).isEqualTo(30_000L);
    }

    // Spring Kafka hands the error handler the listener's exception wrapped like this
    private static Exception listenerFailure(Exception cause) {
        return new ListenerExecutionFailedException("listener failed", cause);
    }
}
