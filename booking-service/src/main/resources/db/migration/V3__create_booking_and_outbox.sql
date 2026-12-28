-- Bookings and the outbox. A booking and its outbox row are written in one transaction, and a relay
-- publishes the outbox rows to Kafka afterwards, so a saved booking always reaches order-service.

CREATE TABLE booking (
    id           CHAR(36)       NOT NULL PRIMARY KEY,   -- UUID, also the Kafka key
    customer_id  BIGINT         NOT NULL,
    event_id     BIGINT         NOT NULL,               -- lives in inventory's schema: no foreign key
    ticket_count BIGINT         NOT NULL,
    total_price  DECIMAL(10, 2) NOT NULL,
    status       VARCHAR(16)    NOT NULL,               -- PENDING, CONFIRMED, REJECTED
    reason       VARCHAR(32)    NULL,                   -- why it was rejected
    created_at   DATETIME(6)    NOT NULL,
    updated_at   DATETIME(6)    NOT NULL,
    CONSTRAINT fk_booking_customer FOREIGN KEY (customer_id) REFERENCES customer (id),
    CONSTRAINT chk_booking_status CHECK (status IN ('PENDING', 'CONFIRMED', 'REJECTED')),
    INDEX idx_booking_customer_created (customer_id, created_at)
);

CREATE TABLE outbox_event (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    aggregate_id CHAR(36)     NOT NULL,                 -- the booking id
    type         VARCHAR(64)  NOT NULL,                 -- e.g. BookingRequested
    topic        VARCHAR(128) NOT NULL,
    payload      TEXT         NOT NULL,                 -- the message, as JSON
    created_at   DATETIME(6)  NOT NULL,
    published_at DATETIME(6)  NULL,                     -- set once Kafka acknowledged it
    INDEX idx_outbox_unpublished (published_at, id)
);
