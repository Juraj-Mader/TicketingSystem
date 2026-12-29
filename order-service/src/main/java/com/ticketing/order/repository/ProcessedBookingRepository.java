package com.ticketing.order.repository;

import com.ticketing.order.entity.ProcessedBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface ProcessedBookingRepository extends JpaRepository<ProcessedBooking, String> {

    // A plain INSERT (JPA's save could turn into an UPDATE): processing a booking twice fails on the
    // primary key and rolls back, instead of quietly overwriting the first answer
    @Modifying
    @Query(value = "INSERT INTO processed_booking (booking_id, outcome, reason, processed_at) " +
            "VALUES (:bookingId, :outcome, :reason, :processedAt)", nativeQuery = true)
    void insert(@Param("bookingId") String bookingId, @Param("outcome") String outcome,
                @Param("reason") String reason, @Param("processedAt") Instant processedAt);
}
