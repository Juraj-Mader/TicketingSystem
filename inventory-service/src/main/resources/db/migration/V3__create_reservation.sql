-- One row per booking that took tickets. The booking id is the key, so a retried or redelivered
-- booking finds its reservation here instead of taking the tickets a second time.

CREATE TABLE reservation (
    booking_id CHAR(36)    NOT NULL PRIMARY KEY,   -- UUID from booking-service
    event_id   BIGINT      NOT NULL,
    tickets    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_reservation_event FOREIGN KEY (event_id) REFERENCES event (id),
    CONSTRAINT chk_reservation_tickets CHECK (tickets > 0)
);
