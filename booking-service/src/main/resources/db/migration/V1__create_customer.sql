-- Booking owns the customers. keycloak_id links a customer to their Keycloak account (the "sub" in the token).

CREATE TABLE customer (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    address     VARCHAR(255) NOT NULL,
    keycloak_id VARCHAR(36)  NULL,
    CONSTRAINT uk_customer_keycloak_id UNIQUE (keycloak_id)
);
