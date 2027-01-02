package com.ticketing.booking.config;

import io.micrometer.observation.ObservationPredicate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.observation.ServerRequestObservationContext;
import org.springframework.scheduling.support.ScheduledTaskObservationContext;

@Configuration
public class ObservationConfig {

    // Grafana traces filter
    @Bean
    public ObservationPredicate skipActuatorRequests() {
        return (name, context) -> {
            if (context instanceof ServerRequestObservationContext serverContext) {
                return !serverContext.getCarrier().getRequestURI().startsWith("/actuator");
            }
            return true;
        };
    }

    // The outbox relay looks for rows twice a second: a trace of every look would bury the real ones.
    // What it publishes is still traced (see OutboxTrace).
    @Bean
    public ObservationPredicate skipScheduledTasks() {
        return (name, context) -> !(context instanceof ScheduledTaskObservationContext);
    }
}