package com.ticketing.inventory.repository;

import com.ticketing.inventory.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, String> {

    // A plain INSERT (JPA's save would look the row up first): a second booking with the same id
    // fails here on the primary key, which rolls its whole transaction back, decrement included
    @Modifying
    @Query(value = "INSERT INTO reservation (booking_id, event_id, tickets, created_at) " +
            "VALUES (:bookingId, :eventId, :tickets, :createdAt)", nativeQuery = true)
    void insert(@Param("bookingId") String bookingId, @Param("eventId") Long eventId,
                @Param("tickets") Long tickets, @Param("createdAt") Instant createdAt);
}
