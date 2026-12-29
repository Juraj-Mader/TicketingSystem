package com.ticketing.booking.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

// The topic booking-service publishes to; created on startup if it doesn't exist (3 partitions, key = booking id)
@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopic bookingEventsTopic() {
        return TopicBuilder.name("booking-events").partitions(3).replicas(1).build();
    }
}
