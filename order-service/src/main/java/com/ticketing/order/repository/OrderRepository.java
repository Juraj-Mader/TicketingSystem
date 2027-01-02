package com.ticketing.order.repository;

import com.ticketing.order.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByBookingId(String bookingId);

    // Keeps the first time when a cancellation is processed twice. Needs a transaction around it.
    @Modifying
    @Query("UPDATE Order o SET o.cancelledAt = :now WHERE o.bookingId = :bookingId AND o.cancelledAt IS NULL")
    int markCancelled(@Param("bookingId") String bookingId, @Param("now") Instant now);
}
