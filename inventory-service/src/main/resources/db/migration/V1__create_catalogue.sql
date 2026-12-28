-- Inventory owns the catalogue: venues and the events held there.
-- Customers and orders live in booking-service's and order-service's own schemas.

CREATE TABLE venue (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(255) NOT NULL,
    address        VARCHAR(255) NOT NULL,
    city           VARCHAR(100) NOT NULL,
    country        CHAR(2)      NOT NULL,   -- ISO 3166 code, e.g. SK, CZ
    total_capacity BIGINT       NOT NULL
);

CREATE TABLE event (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(255)   NOT NULL,
    category       VARCHAR(16)    NOT NULL,  -- CONCERT, SPORT, THEATRE, FESTIVAL
    starts_at      DATETIME       NOT NULL,  -- local time at the venue
    venue_id       BIGINT         NOT NULL,
    total_capacity BIGINT         NOT NULL,
    left_capacity  BIGINT         NOT NULL,
    ticket_price   DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_event_venue FOREIGN KEY (venue_id) REFERENCES venue (id),
    CONSTRAINT chk_event_category CHECK (category IN ('CONCERT', 'SPORT', 'THEATRE', 'FESTIVAL')),
    CONSTRAINT chk_event_left_capacity CHECK (left_capacity BETWEEN 0 AND total_capacity)
);
