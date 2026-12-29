package com.ticketing.booking.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.ExponentialBackOff;

import java.time.Duration;

// How the booking-results listener handles failures (Spring Boot gives this bean to the listener container).
// BookingResultListener already skips results it can't read, so anything that still fails is the booking
// database being unreachable. That is retried with a growing pause until it works: skipping the result
// would leave the booking PENDING forever, and applying it twice is harmless (only PENDING changes).
@Configuration
public class BookingResultsErrorHandlerConfig {

    @Bean
    public CommonErrorHandler bookingResultsErrorHandler(
            @Value("${booking.results.retry.first-pause:1s}") Duration firstPause,
            @Value("${booking.results.retry.longest-pause:30s}") Duration longestPause) {
        ExponentialBackOff backOff = new ExponentialBackOff(firstPause.toMillis(), 2.0);
        backOff.setMaxInterval(longestPause.toMillis());   // no attempt or time limit; well below max.poll.interval.ms
        return new DefaultErrorHandler(backOff);
    }
}
