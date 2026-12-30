package com.ticketing.inventory.repository;

import com.ticketing.inventory.entity.Venue;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VenueRepository extends JpaRepository<Venue, Long> {

    // Capacity changes lock the venue first, so a venue can't shrink while one of its events grows
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Venue v WHERE v.id = :venueId")
    Optional<Venue> findByIdForUpdate(@Param("venueId") Long venueId);
}
