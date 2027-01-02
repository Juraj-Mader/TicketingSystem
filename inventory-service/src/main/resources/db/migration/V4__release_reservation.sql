-- A cancelled booking gives its tickets back. The row stays and is only marked, so a repeated
-- cancellation finds it released and doesn't give the tickets back a second time.
ALTER TABLE reservation ADD COLUMN released_at DATETIME(6) NULL;
