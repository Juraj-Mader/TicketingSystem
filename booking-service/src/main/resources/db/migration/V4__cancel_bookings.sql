-- Two more statuses: CANCELLING (the customer asked, the tickets aren't back yet) and CANCELLED (final)
ALTER TABLE booking DROP CHECK chk_booking_status,
                    ADD CONSTRAINT chk_booking_status
                        CHECK (status IN ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLING', 'CANCELLED'));
