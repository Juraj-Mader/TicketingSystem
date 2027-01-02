-- When the order's booking was cancelled and its tickets went back; NULL for a valid order
ALTER TABLE orders ADD COLUMN cancelled_at DATETIME(6) NULL;
