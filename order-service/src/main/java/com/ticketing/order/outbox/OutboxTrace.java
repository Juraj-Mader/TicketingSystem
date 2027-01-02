package com.ticketing.order.outbox;

import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import io.micrometer.tracing.propagation.Propagator;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Callable;

// Keeps one booking in one trace although the relay publishes its messages later, on another thread:
// the outbox row carries the request's trace position, and the relay continues from there
// (the same code as in booking-service: the services share no library)
@Component
public class OutboxTrace {

    private static final String TRACEPARENT = "traceparent";   // the W3C header, also the format of the column

    private final Tracer tracer;
    private final Propagator propagator;

    public OutboxTrace(Tracer tracer, Propagator propagator) {
        this.tracer = tracer;
        this.propagator = propagator;
    }

    // Where the current request is in its trace, or null when it has none
    public String current() {
        Span span = tracer.currentSpan();
        if (span == null) {
            return null;
        }
        Map<String, String> headers = new HashMap<>();
        propagator.inject(span.context(), headers, Map::put);
        return headers.get(TRACEPARENT);
    }

    // Runs the action as a step of the saved trace; without one it just runs
    public <T> T resume(String traceparent, Callable<T> action) throws Exception {
        if (traceparent == null) {
            return action.call();
        }
        Span span = propagator.extract(Map.of(TRACEPARENT, traceparent), Map::get).name("outbox publish").start();
        try (Tracer.SpanInScope scope = tracer.withSpan(span)) {
            return action.call();
        } catch (Exception e) {
            span.error(e);
            throw e;
        } finally {
            span.end();
        }
    }
}
