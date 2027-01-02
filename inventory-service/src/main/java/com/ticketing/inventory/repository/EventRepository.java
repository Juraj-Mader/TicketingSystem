package com.ticketing.inventory.repository;

import com.ticketing.inventory.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    @Modifying
    @Query("UPDATE Event e SET e.leftCapacity = e.leftCapacity - :tickets " +
            "WHERE e.id = :eventId AND e.leftCapacity >= :tickets")
    int decreaseCapacity(@Param("eventId") Long eventId, @Param("tickets") Long tickets);

    // Puts returned tickets back on sale; never above the event's total
    @Modifying
    @Query("UPDATE Event e SET e.leftCapacity = e.leftCapacity + :tickets " +
            "WHERE e.id = :eventId AND e.leftCapacity + :tickets <= e.totalCapacity")
    int increaseCapacity(@Param("eventId") Long eventId, @Param("tickets") Long tickets);

    // Moves the tickets left by the same amount as the total, in one UPDATE so a booking made at the same moment
    // isn't lost. Changes no row when more tickets than the new total are already sold.
    // (leftCapacity comes first: MySQL runs the assignments in order, and it needs the old total)
    @Modifying
    @Query("UPDATE Event e SET e.leftCapacity = e.leftCapacity + (:total - e.totalCapacity), e.totalCapacity = :total " +
            "WHERE e.id = :eventId AND e.leftCapacity + (:total - e.totalCapacity) >= 0")
    int setTotalCapacity(@Param("eventId") Long eventId, @Param("total") Long total);

    @Query("SELECT e.venue.id FROM Event e WHERE e.id = :eventId")
    Optional<Long> findVenueId(@Param("eventId") Long eventId);

    boolean existsByVenue_IdAndTotalCapacityGreaterThan(Long venueId, Long capacity);
}