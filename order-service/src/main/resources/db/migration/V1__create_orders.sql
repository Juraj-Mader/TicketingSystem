-- Order owns the placed orders. customer_id and event_id point into booking's and inventory's
-- schemas, so there are no foreign keys: each service only reaches its own schema.

CREATE TABLE orders (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    total       DECIMAL(10, 2) NOT NULL,
    quantity    BIGINT         NOT NULL,
    placed_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    customer_id BIGINT         NOT NULL,
    event_id    BIGINT         NOT NULL,
    INDEX idx_orders_customer (customer_id)
);
