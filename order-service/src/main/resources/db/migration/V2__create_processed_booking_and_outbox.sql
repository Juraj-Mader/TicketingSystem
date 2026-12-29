-- Each booking is processed once: processed_booking remembers the answer, so a redelivered booking gets
-- the same answer again without a second reservation. Answers go out through the outbox.

CREATE TABLE processed_booking (
    booking_id   CHAR(36)    NOT NULL PRIMARY KEY,
    outcome      VARCHAR(16) NOT NULL,   -- CONFIRMED, REJECTED
    reason       VARCHAR(32) NULL,       -- SOLD_OUT, EVENT_NOT_FOUND, INVALID_REQUEST
    processed_at DATETIME(6) NOT NULL,
    CONSTRAINT chk_processed_outcome CHECK (outcome IN ('CONFIRMED', 'REJECTED'))
);

-- Orders placed before this change have no booking id; a booking never gets two orders
ALTER TABLE orders ADD COLUMN booking_id CHAR(36) NULL,
                   ADD CONSTRAINT uk_orders_booking UNIQUE (booking_id);

CREATE TABLE outbox_event (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    aggregate_id CHAR(36)     NOT NULL,   -- the booking id
    type         VARCHAR(64)  NOT NULL,   -- BookingResult
    topic        VARCHAR(128) NOT NULL,
    payload      TEXT         NOT NULL,
    created_at   DATETIME(6)  NOT NULL,
    published_at DATETIME(6)  NULL,
    INDEX idx_outbox_unpublished (published_at, id)
);
