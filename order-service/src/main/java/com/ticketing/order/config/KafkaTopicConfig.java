package com.ticketing.order.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

// The topics order-service publishes to; created on startup if they don't exist. A dead-letter topic has
// as many partitions as the topic it belongs to, because a dead letter keeps its original partition number.
@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopic bookingResultsTopic() {
        return TopicBuilder.name("booking-results").partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic bookingEventsDeadLetterTopic() {
        return TopicBuilder.name("booking-events.DLT").partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic bookingCancellationsDeadLetterTopic() {
        return TopicBuilder.name("booking-cancellations.DLT").partitions(3).replicas(1).build();
    }
}
