package com.ticketing.booking.repository;

import com.ticketing.booking.entity.Booking;
import com.ticketing.booking.entity.BookingStatus;
import com.ticketing.booking.entity.RejectReason;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, String> {

    // Only the owner finds their booking
    Optional<Booking> findByIdAndCustomerId(String id, Long customerId);

    Page<Booking> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);

    // PENDING → final, once; returns 0 for unknown or already final bookings
    @Transactional
    @Modifying
    @Query("UPDATE Booking b SET b.status = :status, b.reason = :reason, b.updatedAt = :now " +
            "WHERE b.id = :id AND b.status = com.ticketing.booking.entity.BookingStatus.PENDING")
    int finishPending(@Param("id") String id, @Param("status") BookingStatus status,
                      @Param("reason") RejectReason reason, @Param("now") Instant now);

    // CONFIRMED → CANCELLING; returns 0 when another request was faster. Clears the persistence context, so
    // the booking read afterwards is the changed one.
    @Transactional
    @Modifying(clearAutomatically = true)
    @Query("UPDATE Booking b SET b.status = com.ticketing.booking.entity.BookingStatus.CANCELLING, b.updatedAt = :now " +
            "WHERE b.id = :id AND b.status = com.ticketing.booking.entity.BookingStatus.CONFIRMED")
    int startCancelling(@Param("id") String id, @Param("now") Instant now);

    // CANCELLING → CANCELLED, once
    @Transactional
    @Modifying
    @Query("UPDATE Booking b SET b.status = com.ticketing.booking.entity.BookingStatus.CANCELLED, b.updatedAt = :now " +
            "WHERE b.id = :id AND b.status = com.ticketing.booking.entity.BookingStatus.CANCELLING")
    int finishCancelling(@Param("id") String id, @Param("now") Instant now);
}
