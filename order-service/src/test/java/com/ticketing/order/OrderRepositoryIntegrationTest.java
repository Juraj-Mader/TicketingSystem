package com.ticketing.order;

import com.ticketing.order.entity.Order;
import com.ticketing.order.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

// Runs order-service's own Flyway migrations against a real MySQL (Kafka listener off: no broker here)
@SpringBootTest(properties = {"spring.kafka.listener.auto-startup=false", "outbox.relay.enabled=false"})
@Testcontainers
class OrderRepositoryIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void savedOrder_getsIdAndPlacedAt() {
        Order saved = orderRepository.saveAndFlush(order(1L, 1L));

        Order reloaded = orderRepository.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getId()).isNotNull();
        assertThat(reloaded.getPlacedAt()).isNotNull();
        assertThat(reloaded.getTotalPrice()).isEqualByComparingTo("199.98");
        assertThat(reloaded.getTicketCount()).isEqualTo(2L);
    }

    // Customers and events live in other services' schemas, so there are no foreign keys to them
    @Test
    void order_acceptsUnknownCustomerAndEvent() {
        Order saved = orderRepository.saveAndFlush(order(999L, 999L));

        assertThat(orderRepository.findById(saved.getId())).isPresent();
    }

    private static Order order(Long customerId, Long eventId) {
        return Order.builder()
                .totalPrice(new BigDecimal("199.98"))
                .ticketCount(2L)
                .customerId(customerId)
                .eventId(eventId)
                .build();
    }
}
