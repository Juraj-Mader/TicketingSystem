package com.ticketing.order.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.listener.ListenerExecutionFailedException;
import org.springframework.security.oauth2.client.ClientAuthorizationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.util.backoff.BackOff;
import org.springframework.util.backoff.BackOffExecution;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.orm.jpa.JpaSystemException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.hibernate.exception.JDBCConnectionException;

import java.sql.SQLRecoverableException;
import java.sql.SQLTransientConnectionException;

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

    // Inventory or the database down: the booking waits (PENDING) and resolves once they are back
    @Test
    void inventoryOrDatabaseUnavailable_isRetriedWithoutLimit() {
        assertKeepsRetrying(listenerFailure(new HttpServerErrorException(HttpStatus.SERVICE_UNAVAILABLE)));
        assertKeepsRetrying(listenerFailure(new ResourceAccessException("Connection refused")));
        assertKeepsRetrying(listenerFailure(new CannotGetJdbcConnectionException("database down")));
    }

    // What JPA really throws when the orders database is down: the transaction can't start because the
    // pool has no connection. It must wait like any outage, not end up in the dead-letter topic.
    @Test
    void ordersDatabaseDown_asJpaReportsIt_isRetriedWithoutLimit() {
        assertKeepsRetrying(listenerFailure(new CannotCreateTransactionException(
                "Could not open JPA EntityManager for transaction",
                new JDBCConnectionException("Unable to acquire JDBC Connection",
                        new SQLTransientConnectionException("HikariPool-1 - Connection is not available")))));
        assertKeepsRetrying(listenerFailure(new JpaSystemException(
                new RuntimeException(new SQLRecoverableException("Communications link failure")))));
    }

    // Anything unexpected: 6 attempts (1 s, 2 s, 4 s, 8 s, 16 s apart), then the dead-letter topic
    @Test
    void otherFailures_retrySixTimesThenDeadLetter() {
        BackOffExecution execution = OrderErrorHandlerConfig.defaultBackOff().start();
        assertThat(execution.nextBackOff()).isEqualTo(1_000L);
        assertThat(execution.nextBackOff()).isEqualTo(2_000L);
        assertThat(execution.nextBackOff()).isEqualTo(4_000L);
        assertThat(execution.nextBackOff()).isEqualTo(8_000L);
        assertThat(execution.nextBackOff()).isEqualTo(16_000L);
        assertThat(execution.nextBackOff()).isEqualTo(BackOffExecution.STOP);
    }

    // Everything else gets the handler's default back-off (null here)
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
