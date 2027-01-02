-- The trace a message belongs to, as a W3C traceparent (always 55 characters), so the relay can continue it.
-- NULL when the request had no trace, and on rows saved before this change.
ALTER TABLE outbox_event ADD COLUMN traceparent VARCHAR(55) NULL;
