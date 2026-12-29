package com.ticketing.booking;

import com.ticketing.booking.entity.Customer;
import com.ticketing.booking.repository.CustomerRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Runs booking-service's own Flyway migrations against a real MySQL
@SpringBootTest(properties = "outbox.relay.enabled=false")   // no background relay against a stopped container
@Testcontainers
class CustomerRepositoryIntegrationTest {

    // The Keycloak id of demo-user in docker/keycloak/realms/ticketing-security-realm-realm.json
    private static final String DEMO_USER_KEYCLOAK_ID = "8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13";

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13");

    @Autowired
    private CustomerRepository customerRepository;

    @Test
    void demoCustomer_isLinkedToKeycloakUser() {
        Customer customer = customerRepository.findByKeycloakId(DEMO_USER_KEYCLOAK_ID).orElseThrow();

        assertThat(customer.getId()).isEqualTo(1L);
        assertThat(customer.getName()).isEqualTo("Jozko Mrkvicka");
    }

    @Test
    void keycloakId_isUnique() {
        Customer duplicate = new Customer(2L, "Someone Else", "someone@example.com", "Main Street 1", DEMO_USER_KEYCLOAK_ID);

        assertThatThrownBy(() -> customerRepository.saveAndFlush(duplicate))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
