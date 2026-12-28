package com.ticketing.booking.outbox;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Runs the relay in the background; tests turn it off (outbox.relay.enabled=false) and call it directly
@Component
@EnableScheduling
@ConditionalOnProperty(name = "outbox.relay.enabled", havingValue = "true", matchIfMissing = true)
public class OutboxRelayScheduler {

    private final OutboxRelay relay;

    public OutboxRelayScheduler(OutboxRelay relay) {
        this.relay = relay;
    }

    @Scheduled(fixedDelayString = "${outbox.relay.fixed-delay:500}")
    public void publish() {
        relay.publishBatch();
    }

    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT1M")
    public void cleanUp() {
        relay.deleteOldPublished();
    }
}
