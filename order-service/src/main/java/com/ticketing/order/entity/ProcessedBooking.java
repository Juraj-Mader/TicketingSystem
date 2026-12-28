package com.ticketing.order.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

// The answer given for one booking. Written with ProcessedBookingRepository.insert, read through JPA.
@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "processed_booking")
public class ProcessedBooking {

    @Id
    @Column(name = "booking_id")
    private String bookingId;

    @Enumerated(EnumType.STRING)
    @Column(name = "outcome")
    private OrderOutcome outcome;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason")
    private RejectReason reason;

    @Column(name = "processed_at")
    private Instant processedAt;
}
